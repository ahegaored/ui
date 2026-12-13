import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { env } from './env';
import { WorkerModule } from './worker/worker.module';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      validate: (values: Record<string, unknown>) => {
        try {
          return env.parse(values);
        } catch (error) {
          console.error('Invalid/missing environment variables');
          throw error;
        }
      },
      isGlobal: true,
    }),

    // Worker
    WorkerModule,
  ],
})
export class AppModule {}
