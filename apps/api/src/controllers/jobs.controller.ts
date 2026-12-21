import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { asc, desc, eq, like } from 'drizzle-orm';
import { PromptService } from '@libs/ai';
import {
  FileService,
  JobService,
  schema,
  type Job,
  type QueryConfig,
} from '@libs/shared';
import {
  CreateImageToImageJobDto,
  CreateImageToVideoJobDto,
  CreateTextToImageJobDto,
  JobDto,
  JobWithRelationsDto,
  PaginationDto,
  type PaginatedDto,
} from '@libs/types';
import { JobName, QUEUE, QueueService, type QueueName } from '@libs/queue';
import type {
  ImageToImageMetadata,
  ImageToVideoMetadata,
  TextToImageMetadata,
} from '@libs/queue';
import { IncludesPipe } from '../common/pipes/includes.pipe';
import { SerializeWith } from '../common/decorators/serialize-with.decorator';
import { StorageService } from '@libs/storage';

@Controller('jobs')
export class JobsController {
  private readonly logger = new Logger(JobsController.name);

  constructor(
    private readonly jobsService: JobService,
    private readonly filesService: FileService,
    private readonly queueService: QueueService,
    private readonly promptService: PromptService,
    private readonly storageService: StorageService,
  ) {}

  @Post('text-to-image')
  @SerializeWith(JobDto)
  async createTextToImage(@Body() dto: CreateTextToImageJobDto): Promise<Job> {
    const prompt =
      (await this.queueService.savedPrompt(JobName.TEXT_TO_IMAGE, dto)) ??
      (await this.promptService.writeImagePrompt(dto.prompt));
    const queued = await this.queueService.addJob<TextToImageMetadata>(
      QUEUE as QueueName,
      JobName.TEXT_TO_IMAGE,
      {
        prompt,
        original_prompt: dto.prompt,
        request_id: dto.request_id,
        aspect_ratio: dto.aspect_ratio,
        quality: dto.quality,
      },
    );

    const job = await this.jobsService.find({
      where: eq(schema.jobsTable.queue_job_id, queued.id as string),
    });

    if (!job) {
      throw new NotFoundException(
        `No job row for queue job "${queued.id as string}"`,
      );
    }

    return job;
  }

  @Post('image-to-image')
  @SerializeWith(JobDto)
  async createImageToImage(
    @Body() dto: CreateImageToImageJobDto,
  ): Promise<Job> {
    const sourceExists = await this.filesService.exists(
      eq(schema.filesTable.id, dto.source_file_id),
    );

    if (!sourceExists) {
      throw new NotFoundException(
        `Source file "${dto.source_file_id}" does not exist`,
      );
    }

    const sourceJob = await this.jobsService.find({
      where: eq(schema.jobsTable.file_id, dto.source_file_id),
    });

    const sourceMetadata = sourceJob?.metadata as
      | { prompt?: string }
      | null
      | undefined;

    const prompt =
      (await this.queueService.savedPrompt(JobName.IMAGE_TO_IMAGE, dto)) ??
      (await this.promptService.writeImageEditPrompt(
        dto.prompt,
        sourceMetadata?.prompt,
      ));

    const queued = await this.queueService.addJob<ImageToImageMetadata>(
      QUEUE as QueueName,
      JobName.IMAGE_TO_IMAGE,
      {
        prompt,
        original_prompt: dto.prompt,
        request_id: dto.request_id,
        source_file_id: dto.source_file_id,
      },
    );

    const job = await this.jobsService.find({
      where: eq(schema.jobsTable.queue_job_id, queued.id as string),
    });

    if (!job) {
      throw new NotFoundException(
        `No job row for queue job "${queued.id as string}"`,
      );
    }

    return job;
  }

  @Post('image-to-video')
  @SerializeWith(JobDto)
  async createImageToVideo(
    @Body() dto: CreateImageToVideoJobDto,
  ): Promise<Job> {
    const sourceExists = await this.filesService.exists(
      eq(schema.filesTable.id, dto.source_file_id),
    );

    if (!sourceExists) {
      throw new NotFoundException(
        `Source file "${dto.source_file_id}" does not exist`,
      );
    }

    const prompt =
      (await this.queueService.savedPrompt(JobName.IMAGE_TO_VIDEO, dto)) ??
      (await this.promptService.writeVideoPrompt(dto.prompt));
    const queued = await this.queueService.addJob<ImageToVideoMetadata>(
      QUEUE as QueueName,
      JobName.IMAGE_TO_VIDEO,
      {
        duration_seconds: dto.duration_seconds,
        prompt,
        original_prompt: dto.prompt,
        request_id: dto.request_id,
        source_file_id: dto.source_file_id,
      },
    );

    const job = await this.jobsService.find({
      where: eq(schema.jobsTable.queue_job_id, queued.id as string),
    });

    if (!job) {
      throw new NotFoundException(
        `No job row for queue job "${queued.id as string}"`,
      );
    }

    return job;
  }

  @Delete(':job_id')
  async remove(
    @Param('job_id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    const job = await this.jobsService.find({
      where: eq(schema.jobsTable.id, id),
    });

    if (!job) {
      throw new NotFoundException(`Job "${id}" does not exist`);
    }

    await this.queueService.remove(job.queue_job_id).catch(() => undefined);

    const prefix = `generations/${job.id}/`;
    const files = await this.filesService.findMany({
      where: like(schema.filesTable.url, `${prefix}%`),
    });
    const keys = files.flatMap((file) => (file.url ? [file.url] : []));
    const failedKeys: string[] = [];
    await Promise.all(
      keys.map(async (key) => {
        try {
          await this.storageService.deleteObject(key);
        } catch {
          failedKeys.push(key);
        }
      }),
    );
    if (failedKeys.length > 0) {
      this.logger.warn(
        `Couldn't remove ${failedKeys.length} stored object(s); they may need a retry`,
      );
    }

    await this.jobsService.delete(job.id);
    await this.filesService.deleteMany(
      like(schema.filesTable.url, `${prefix}%`),
    );
  }

  @Get()
  @SerializeWith(JobWithRelationsDto, { paginated: true })
  async list(
    @Query() { limit, offset }: PaginationDto,
    @Query('includes', new IncludesPipe({ allowed: ['file', 'source_file'] }))
    includes?: QueryConfig<'jobsTable'>['with'],
  ): Promise<PaginatedDto<JobWithRelationsDto>> {
    const [data, total] = await Promise.all([
      this.jobsService.findMany({
        limit,
        offset,
        orderBy: [desc(schema.jobsTable.created_at), asc(schema.jobsTable.id)],
        with: includes,
      }),
      this.jobsService.count(),
    ]);

    return { data, meta: { total, limit, offset } };
  }

  @Get(':job_id')
  @SerializeWith(JobWithRelationsDto)
  async status(
    @Param('job_id', new ParseUUIDPipe()) id: string,
    @Query('includes', new IncludesPipe({ allowed: ['file', 'source_file'] }))
    includes?: QueryConfig<'jobsTable'>['with'],
  ): Promise<JobWithRelationsDto> {
    const job = await this.jobsService.find({
      where: eq(schema.jobsTable.id, id),
      with: includes,
    });

    if (!job) {
      throw new NotFoundException(`Job "${id}" does not exist`);
    }

    return job;
  }
}
