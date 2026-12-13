import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { QUEUE, QueueModule } from '@libs/queue';
import { InferenceModule } from '@libs/inference';
import { FileModule, JobModule } from '@libs/shared';
import { StorageModule } from '@libs/storage';

import { JobOutcomeListener } from './job-outcome.listener';
import { WorkerService } from './worker.service';

@Module({
  imports: [
    JobModule,
    FileModule,
    QueueModule,
    StorageModule,
    InferenceModule,
    BullModule.registerQueue({ name: QUEUE }),
  ],
  providers: [WorkerService, JobOutcomeListener],
})
export class WorkerModule {}
