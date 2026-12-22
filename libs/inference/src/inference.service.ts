import { setTimeout as sleep } from 'node:timers/promises';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { type AxiosRequestConfig, isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';

import type { JobMetadata } from '@libs/queue';
import {
  GENERATION_POLL_INTERVAL_MS,
  GENERATION_TIMEOUT_MS,
  EXTENSION_CONTENT_TYPES,
  PROMPT_FIELDS,
  PROMPT_NODES,
  QUALITY_MEGAPIXELS,
  RESOLUTION_NODE,
  SEED_FIELDS,
  SEED_NODES,
  SOURCE_NODE,
  VIDEO_DURATION_NODE,
  VIDEO_FIRST_PASS_NODE,
  VIDEO_STEPS,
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

export class ComfyUnavailableError extends Error {}
export class PromptLostError extends Error {}

@Injectable()
export class InferenceService {
  private readonly logger = new Logger(InferenceService.name);

  constructor(private readonly http: HttpService) {}

  async checkReady(): Promise<void> {
    const { data } = await this.request<{ system: unknown }>('/system_stats');
    if (!data?.system)
      throw new ComfyUnavailableError('Invalid ComfyUI health response');
  }

  async submitGeneration(input: {
    promptId: string;
    type: GenerationJobType;
    metadata: JobMetadata;
    source?: GenerationSource;
  }): Promise<string> {
    if (await this.hasPrompt(input.promptId)) return input.promptId;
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
      input.promptId,
      sourceFilename,
    );

    return this.submit(workflow, input.promptId);
  }

  async waitForGeneration(
    promptId: string,
    type: GenerationJobType,
    deadline: number,
  ): Promise<GeneratedFile[]> {
    const outputs = await this.awaitCompletion(promptId, type, deadline);

    const files = await this.collectOutputs(outputs);
    this.logger.log(`Generation ${promptId} produced ${files.length} file(s)`);

    return files;
  }

  private buildWorkflow(
    type: GenerationJobType,
    metadata: JobMetadata,
    promptId: string,
    sourceFilename?: string,
  ): ComfyUIWorkflow {
    const workflow = structuredClone(WORKFLOW_TEMPLATES[type]);

    workflow[PROMPT_NODES[type]].inputs[PROMPT_FIELDS[type]] = metadata.prompt;
    workflow[SEED_NODES[type]].inputs[SEED_FIELDS[type]] = Number.parseInt(
      promptId.replaceAll('-', '').slice(-13),
      16,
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

    if (
      type === 'IMAGE_TO_VIDEO' &&
      'duration_seconds' in metadata &&
      metadata.duration_seconds !== undefined
    ) {
      workflow[VIDEO_DURATION_NODE].inputs.value = metadata.duration_seconds;
      workflow[VIDEO_FIRST_PASS_NODE].inputs.steps =
        VIDEO_STEPS[metadata.duration_seconds];
    }

    if (sourceFilename) {
      workflow[SOURCE_NODE].inputs.image = sourceFilename;
    } else if (type !== 'TEXT_TO_IMAGE') {
      throw new Error(`${type} generation requires a source image`);
    }

    return workflow;
  }

  private async request<T>(route: string, options: AxiosRequestConfig = {}) {
    try {
      return await firstValueFrom(
        this.http.request<T>({ url: route, ...options }),
      );
    } catch (error) {
      if (!isAxiosError(error)) throw error;
      const status = error.response?.status;
      if (!status || status < 300)
        throw new ComfyUnavailableError('ComfyUI connection interrupted', {
          cause: error,
        });
      if ([502, 503, 504, 429, 408].includes(status))
        throw new ComfyUnavailableError(
          `ComfyUI ${route} returned HTTP ${status}`,
        );
      throw new Error(`ComfyUI ${route} failed (HTTP ${status})`);
    }
  }

  private async hasPrompt(promptId: string): Promise<boolean> {
    const { data, status } = await this.request<{
      id?: string;
      error?: string;
    }>(`/api/jobs/${encodeURIComponent(promptId)}`, {
      validateStatus: (code) => code === 200 || code === 404,
    });
    if (status === 404 && data?.error === 'Job not found') return false;
    if (data?.id !== promptId)
      throw new Error('Unexpected ComfyUI job response');
    return true;
  }

  private async submit(
    workflow: ComfyUIWorkflow,
    promptId: string,
  ): Promise<string> {
    const { data } = await this.request<{ prompt_id: string }>('/prompt', {
      method: 'POST',
      data: { prompt: workflow, prompt_id: promptId },
    });
    if (data?.prompt_id !== promptId)
      throw new Error('ComfyUI returned an unexpected prompt ID');
    this.logger.log(`Submitted prompt ${promptId}`);
    return promptId;
  }

  private async history(promptId: string): Promise<ComfyUIHistoryEntry | null> {
    const { data } = await this.request<Record<string, ComfyUIHistoryEntry>>(
      `/history/${encodeURIComponent(promptId)}`,
    );
    return data[promptId] ?? null;
  }

  private async uploadImage(
    buffer: Buffer,
    filename: string,
    contentType: string,
  ): Promise<string> {
    const form = new FormData();
    form.append(
      'image',
      new Blob([new Uint8Array(buffer)], { type: contentType }),
      filename,
    );
    const { data: upload } = await this.request<{
      name: string;
      subfolder?: string;
    }>('/upload/image', { method: 'POST', data: form });
    if (!upload?.name) throw new Error('ComfyUI returned no image name');
    return upload.subfolder
      ? `${upload.subfolder}/${upload.name}`
      : upload.name;
  }

  private async view(file: ComfyUIOutputFile): Promise<Buffer> {
    const { data } = await this.request<Buffer>('/view', {
      params: {
        filename: file.filename,
        subfolder: file.subfolder ?? '',
        type: file.type,
      },
      responseType: 'arraybuffer',
    });
    return data;
  }

  private async awaitCompletion(
    promptId: string,
    type: GenerationJobType,
    deadline: number,
  ): Promise<Record<string, unknown>> {
    let nextCheck = Date.now() + 15_000;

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

      if (!entry && Date.now() >= nextCheck) {
        if (!(await this.hasPrompt(promptId))) {
          throw new PromptLostError(`ComfyUI lost prompt ${promptId}`);
        }
        nextCheck = Date.now() + 15_000;
      }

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
