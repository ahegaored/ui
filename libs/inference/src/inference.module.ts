import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { InferenceService } from './inference.service';

@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseURL: config.getOrThrow<string>('WORKER_COMFYUI_URL'),
        timeout: 60_000,
        responseType: 'json' as const,
        transitional: { silentJSONParsing: false },
      }),
    }),
  ],
  providers: [InferenceService],
  exports: [InferenceService],
})
export class InferenceModule {}
