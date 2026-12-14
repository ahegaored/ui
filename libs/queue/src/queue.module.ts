import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { JobModule } from '@libs/shared';
import { QUEUE } from './queue.constants';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [
    JobModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          url: configService.getOrThrow<string>('QUEUE_REDIS_URL'),
        },
      }),
    }),
    BullModule.registerQueue({
      name: QUEUE,
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: true,
        attempts: 1,
      },
    }),
  ],
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
