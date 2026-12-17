import {
  OnQueueEvent,
  QueueEventsHost,
  QueueEventsListener,
} from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { and, eq, gt, isNull, or } from 'drizzle-orm';

import { QUEUE } from '@libs/queue';
import { JobService, schema } from '@libs/shared';

@QueueEventsListener(QUEUE, { lastEventId: '0-0' })
export class JobOutcomeListener extends QueueEventsHost {
  private readonly logger = new Logger(JobOutcomeListener.name);

  constructor(private readonly jobsService: JobService) {
    super();
  }

  @OnQueueEvent('active')
  async active({ jobId }: { jobId: string }, eventId: string): Promise<void> {
    const startedAt = new Date(Number(eventId.split('-')[0]));
    const jobs = schema.jobsTable;
    try {
      await this.jobsService.updateMany(
        { started_at: startedAt },
        and(
          eq(jobs.queue_job_id, jobId),
          or(isNull(jobs.started_at), gt(jobs.started_at, startedAt)),
        ),
      );
    } catch (error) {
      this.logger.error(`Could not record start for job "${jobId}"`, error);
    }
  }

  @OnQueueEvent('completed')
  async completed(
    { jobId }: { jobId: string },
    eventId: string,
  ): Promise<void> {
    try {
      await this.jobsService.updateMany(
        {
          status: 'successful',
          finished_at: new Date(Number(eventId.split('-')[0])),
        },
        eq(schema.jobsTable.queue_job_id, jobId),
      );
    } catch (error) {
      this.logger.error(`Could not record outcome for job "${jobId}"`, error);
    }
  }

  @OnQueueEvent('failed')
  async failed({ jobId }: { jobId: string }, eventId: string): Promise<void> {
    try {
      await this.jobsService.updateMany(
        {
          status: 'failed',
          finished_at: new Date(Number(eventId.split('-')[0])),
        },
        eq(schema.jobsTable.queue_job_id, jobId),
      );
    } catch (error) {
      this.logger.error(`Could not record outcome for job "${jobId}"`, error);
    }
  }
}
