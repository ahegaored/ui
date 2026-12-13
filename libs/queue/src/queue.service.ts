import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Job, JobsOptions, Queue } from 'bullmq';

import { JobService } from '@libs/shared';
import { type JobName, QUEUE } from './queue.constants';
import { type JobMetadata, QueueName } from './queue.types';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue(QUEUE) private readonly queue: Queue,
    private readonly jobsService: JobService,
  ) {}

  async addJob<T extends JobMetadata = never>(
    queueName: QueueName,
    name: JobName,
    data: NoInfer<T>,
    opts?: JobsOptions,
  ): Promise<Job> {
    if (opts?.repeat || opts?.deduplication || opts?.debounce) {
      throw new BadRequestException(
        'Repeat and deduplication options are unsupported for tracked jobs',
      );
    }

    const queueJobId = opts?.jobId ?? randomUUID();

    const record = await this.jobsService.create({
      queue_job_id: queueJobId,
      type: name,
      source_file_id:
        'source_file_id' in data ? data.source_file_id : undefined,
      metadata: data,
    });

    let job: Job;

    try {
      job = await this.queue.add(name, data, { ...opts, jobId: queueJobId });
    } catch (error) {
      await this.jobsService.update(record.id, {
        status: 'failed',
        finished_at: new Date(),
      });
      throw error;
    }

    this.logger.log(`Added job "${name}" to ${queueName}.`);

    return job;
  }

  async remove(jobId: string): Promise<void> {
    await this.queue.remove(jobId);
  }
}
