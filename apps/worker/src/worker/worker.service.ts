import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { Job, RateLimitError } from 'bullmq';
import { eq } from 'drizzle-orm';

import {
  ComfyUnavailableError,
  PromptLostError,
  GENERATION_TIMEOUT_MS,
  InferenceService,
  type GenerationSource,
} from '@libs/inference';
import { type JobMetadata, JobName, QUEUE } from '@libs/queue';
import { FileService, JobService, schema } from '@libs/shared';
import {
  getImageDimensions,
  getVideoDimensions,
  StorageService,
} from '@libs/storage';

@Processor(QUEUE, { limiter: { max: 1, duration: 1_000 } })
export class WorkerService extends WorkerHost {
  private readonly logger = new Logger(WorkerService.name);

  constructor(
    private readonly jobsService: JobService,
    private readonly filesService: FileService,
    private readonly storageService: StorageService,
    private readonly inferenceService: InferenceService,
  ) {
    super();
  }

  async process(
    job: Job<
      JobMetadata & {
        comfyPromptId?: string;
        deadline?: number;
        replayed?: boolean;
      }
    >,
  ): Promise<void> {
    this.logger.verbose(`${job.name}: processing job`);

    try {
      switch (job.name) {
        case JobName.TEXT_TO_IMAGE:
        case JobName.IMAGE_TO_IMAGE:
        case JobName.IMAGE_TO_VIDEO: {
          const type = job.name;
          const queueJobId = job.id;

          if (!queueJobId) {
            throw new InternalServerErrorException('Queue job has no id');
          }

          const { prompt } = job.data;

          if (!prompt) {
            throw new InternalServerErrorException(
              `${type} queue job "${queueJobId}" is missing its generation prompt`,
            );
          }

          const record = await this.jobsService.find({
            where: eq(schema.jobsTable.queue_job_id, queueJobId),
          });

          if (!record) {
            throw new InternalServerErrorException(
              `No job row for queue job "${queueJobId}"`,
            );
          }

          try {
            if (record.file_id) return;
            const deadline =
              job.data.deadline ?? Date.now() + GENERATION_TIMEOUT_MS;
            if (!job.data.deadline)
              await job.updateData({ ...job.data, deadline });
            if (Date.now() >= deadline)
              throw new Error('ComfyUI generation deadline exceeded');
            await this.inferenceService.checkReady();
            let promptId = job.data.comfyPromptId;
            if (!promptId) {
              let source: GenerationSource | undefined;
              if (type !== JobName.TEXT_TO_IMAGE) {
                const sourceFileId = record.source_file_id;
                if (!sourceFileId) {
                  throw new InternalServerErrorException(
                    `${type} generation requires a source image`,
                  );
                }

                const file = await this.filesService.find({
                  where: eq(schema.filesTable.id, sourceFileId),
                });

                if (!file?.url) {
                  throw new InternalServerErrorException(
                    `Source file "${sourceFileId}" does not exist`,
                  );
                }

                const extensions: Record<string, string> = {
                  'image/png': 'png',
                  'image/jpeg': 'jpg',
                  'image/webp': 'webp',
                  'image/gif': 'gif',
                  'image/heic': 'heic',
                };

                if (
                  !file.content_type ||
                  !Object.hasOwn(extensions, file.content_type)
                ) {
                  throw new InternalServerErrorException(
                    `Source file "${sourceFileId}" has invalid content type`,
                  );
                }

                source = {
                  buffer: await this.storageService.getObject(file.url),
                  filename: `${file.id}.${extensions[file.content_type]}`,
                  content_type: file.content_type,
                };
              }

              promptId = await this.inferenceService.submitGeneration({
                type,
                promptId: queueJobId,
                metadata: job.data,
                source,
              });

              await job.updateData({ ...job.data, comfyPromptId: promptId });
            }
            const generated = await this.inferenceService.waitForGeneration(
              promptId,
              type,
              deadline,
            );
            if (generated.length === 0) {
              throw new InternalServerErrorException(
                `Generation for job "${record.id}" produced no output files`,
              );
            }

            const artifacts = await Promise.all(
              generated.map(async (file) => ({
                ...file,
                dimensions: file.content_type.startsWith('video/')
                  ? await getVideoDimensions(file.buffer)
                  : getImageDimensions(file.buffer),
              })),
            );
            let firstFileId: string | undefined;
            for (const [index, file] of artifacts.entries()) {
              const key = `generations/${record.id}/${index}-${file.filename}`;
              await this.storageService.putObject(
                key,
                file.buffer,
                file.content_type,
              );
              const storedFile = await this.filesService.create({
                ...file.dimensions,
                url: key,
                content_type: file.content_type,
              });
              firstFileId ??= storedFile.id;
            }

            await this.jobsService.update(record.id, {
              file_id: firstFileId,
              error: null,
            });
            this.logger.log(
              `${type}: job "${record.id}" generated ${generated.length} file(s)`,
            );
          } catch (error) {
            if (
              error instanceof ComfyUnavailableError ||
              (error instanceof PromptLostError && !job.data.replayed)
            ) {
              if (error instanceof PromptLostError) {
                await job.updateData({
                  ...job.data,
                  comfyPromptId: undefined,
                  replayed: true,
                });
              }
              this.logger.warn(
                `${error.message}. Holding queue for job ${queueJobId}`,
              );
              await this.worker.rateLimit(10_000);
              throw new RateLimitError();
            }
            await this.jobsService.update(record.id, {
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
          break;
        }
        default:
          this.logger.error(`${job.name}: unhandled job type`);
          throw new InternalServerErrorException(
            `Unknown job type: ${job.name}`,
          );
      }
    } catch (error) {
      if (error instanceof RateLimitError) throw error;
      this.logger.error(`${job.name}: job failed`, error);
      throw error;
    }
  }
}
