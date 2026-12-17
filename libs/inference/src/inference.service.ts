import { setTimeout as sleep } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ComfyApi } from '@saintno/comfyui-sdk';

import type { JobMetadata } from '@libs/queue';
import {
  COMFYUI_CLIENT_KEY,
  GENERATION_POLL_INTERVAL_MS,
  GENERATION_TIMEOUT_MS,
  EXTENSION_CONTENT_TYPES,
  IMAGE_UPLOAD_ATTEMPTS,
  IMAGE_UPLOAD_RETRY_DELAY_MS,
  PROMPT_FIELDS,
  PROMPT_NODES,
  QUALITY_MEGAPIXELS,
  RESOLUTION_NODE,
  SEED_FIELDS,
  SEED_NODES,
  SOURCE_NODE,
  WORKFLOW_TEMPLATES,
} from './inference.constants';
import type {
  ComfyUIHistoryEntry,
  ComfyUIOutputFile,
  ComfyUIWorkflow,
  GeneratedFile,
  GenerationJobType,
  GenerationSource,
} from './inference.types';

@Injectable()
export class InferenceService {
  private readonly logger = new Logger(InferenceService.name);

  constructor(@Inject(COMFYUI_CLIENT_KEY) private readonly client: ComfyApi) {}

  async submitGeneration(input: {
    type: GenerationJobType;
    metadata: JobMetadata;
    source?: GenerationSource;
  }): Promise<string> {
    const sourceFilename = input.source
      ? await this.uploadImage(
          input.source.buffer,
          input.source.filename,
          input.source.content_type,
        )
      : undefined;

    const workflow = this.buildWorkflow(
      input.type,
      input.metadata,
      sourceFilename,
    );

    return this.submit(workflow);
  }

  async waitForGeneration(
    promptId: string,
    type: GenerationJobType,
  ): Promise<GeneratedFile[]> {
    const outputs = await this.awaitCompletion(promptId, type);

    const files = await this.collectOutputs(outputs);
    this.logger.log(`Generation ${promptId} produced ${files.length} file(s)`);

    return files;
  }

  private buildWorkflow(
    type: GenerationJobType,
    metadata: JobMetadata,
    sourceFilename?: string,
  ): ComfyUIWorkflow {
    const workflow = structuredClone(WORKFLOW_TEMPLATES[type]);

    workflow[PROMPT_NODES[type]].inputs[PROMPT_FIELDS[type]] = metadata.prompt;
    workflow[SEED_NODES[type]].inputs[SEED_FIELDS[type]] = Math.floor(
      Math.random() * Number.MAX_SAFE_INTEGER,
    );

    if (
      type === 'TEXT_TO_IMAGE' &&
      'aspect_ratio' in metadata &&
      metadata.aspect_ratio
    ) {
      workflow[RESOLUTION_NODE].inputs.aspect_ratio = metadata.aspect_ratio;
    }

    if (type === 'TEXT_TO_IMAGE' && 'quality' in metadata && metadata.quality) {
      workflow[RESOLUTION_NODE].inputs.megapixels =
        QUALITY_MEGAPIXELS[metadata.quality];
    }

    if (sourceFilename) {
      workflow[SOURCE_NODE].inputs.image = sourceFilename;
    } else if (type !== 'TEXT_TO_IMAGE') {
      throw new Error(`${type} generation requires a source image`);
    }

    return workflow;
  }

  private async submit(workflow: ComfyUIWorkflow): Promise<string> {
    const result = await this.client
      .queuePrompt(null, workflow)
      .catch(async (error: unknown) => {
        if (error instanceof Response) {
          throw new Error(
            `ComfyUI rejected the prompt (HTTP ${error.status}): ${await error.text()}`,
          );
        }
        throw new Error('ComfyUI prompt submission failed', { cause: error });
      });
    if (!result.prompt_id) throw new Error('ComfyUI returned no prompt ID');

    this.logger.log(`Submitted prompt ${result.prompt_id}`);
    return result.prompt_id;
  }

  private async history(promptId: string): Promise<ComfyUIHistoryEntry | null> {
    const response = await this.client.fetchApi(
      `/history/${encodeURIComponent(promptId)}`,
    );
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(
        `ComfyUI history request failed (HTTP ${response.status})`,
      );
    }

    const entries = (await response.json()) as Record<
      string,
      ComfyUIHistoryEntry
    >;
    return entries[promptId] ?? null;
  }

  private async uploadImage(
    buffer: Buffer,
    filename: string,
    contentType: string,
  ): Promise<string> {
    const blob = new Blob([new Uint8Array(buffer)], { type: contentType });
    for (let attempt = 1; ; attempt++) {
      const upload = await this.client.uploadImage(blob, filename);
      if (upload) {
        const { info } = upload;
        return info.subfolder
          ? `${info.subfolder}/${info.filename}`
          : info.filename;
      }

      if (attempt >= IMAGE_UPLOAD_ATTEMPTS) {
        throw new Error(`ComfyUI image upload failed for ${filename}`);
      }
      this.logger.warn(
        `ComfyUI image upload attempt ${attempt} failed for ${filename}; retrying`,
      );
      await sleep(IMAGE_UPLOAD_RETRY_DELAY_MS * attempt);
    }
  }

  private async view(file: ComfyUIOutputFile): Promise<Buffer> {
    const query = new URLSearchParams({
      filename: file.filename,
      subfolder: file.subfolder ?? '',
      type: file.type,
    });
    const response = await this.client.fetchApi(`/view?${query}`);
    if (!response.ok) {
      throw new Error(
        `ComfyUI view request failed for ${file.filename} (HTTP ${response.status})`,
      );
    }
    return Buffer.from(await response.arrayBuffer());
  }

  private async awaitCompletion(
    promptId: string,
    type: GenerationJobType,
  ): Promise<Record<string, unknown>> {
    const deadline = Date.now() + GENERATION_TIMEOUT_MS;

    while (true) {
      const entry = await this.history(promptId);

      if (entry?.status.status_str === 'error') {
        throw new Error(
          `ComfyUI execution failed for ${type} prompt ${promptId}: ${JSON.stringify(
            entry.status.messages,
          )}`,
        );
      }
      if (entry?.status.completed) return entry.outputs;

      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await sleep(Math.min(remaining, GENERATION_POLL_INTERVAL_MS));
    }

    throw new Error(
      `${type} generation ${promptId} timed out after ${GENERATION_TIMEOUT_MS / 1000}s`,
    );
  }

  private async collectOutputs(
    outputs: Record<string, unknown>,
  ): Promise<GeneratedFile[]> {
    const files: ComfyUIOutputFile[] = Object.values(outputs)
      .filter((node): node is Record<string, unknown> => node !== null)
      .flatMap((node) => Object.values(node))
      .flatMap((entries) => (Array.isArray(entries) ? entries : []))
      .filter(
        (entry): entry is ComfyUIOutputFile =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as ComfyUIOutputFile).filename === 'string',
      );

    return Promise.all(
      files.map(async (file) => ({
        filename: file.filename,
        buffer: await this.view(file),
        content_type:
          EXTENSION_CONTENT_TYPES[
            file.filename.slice(file.filename.lastIndexOf('.'))
          ] ?? 'application/octet-stream',
      })),
    );
  }
}
