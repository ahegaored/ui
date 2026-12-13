import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { DatabaseModule, FileModule, JobModule } from '@libs/shared';
import { AiModule } from '@libs/ai';
import { StorageModule } from '@libs/storage';
import { QueueModule } from '@libs/queue';
import { HealthController } from './controllers/health.controller';
import { JobsController } from './controllers/jobs.controller';
import { env } from './env';
import { FileController } from './controllers/files.controller';
import { APP_PORT_KEY } from './config.constants';
import { RequestValidationPipe } from './common/pipes/request-validation.pipe';
import { SerializationInterceptor } from './common/interceptors/serialization.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (values: Record<string, unknown>) => {
        try {
          return env.parse(values);
        } catch (error) {
          console.error('Invalid or missing environment variables');
          throw error;
        }
      },
    }),
    ThrottlerModule.forRoot([
      { ttl: 60_000, limit: 120 },
      { name: 'burst', ttl: 1_000, limit: 15 },
    ]),
    QueueModule,
    DatabaseModule,
    FileModule,
    JobModule,
    StorageModule,
    AiModule,
  ],
  controllers: [HealthController, FileController, JobsController],
  providers: [
    {
      provide: APP_PORT_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): number =>
        config.getOrThrow<number>('API_PORT'),
    },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: SerializationInterceptor },
    {
      provide: APP_PIPE,
      useClass: RequestValidationPipe,
    },
  ],
})
export class AppModule {}
