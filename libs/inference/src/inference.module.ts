import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ComfyApi } from '@saintno/comfyui-sdk';

import { COMFYUI_CLIENT_KEY } from './inference.constants';
import { InferenceService } from './inference.service';

@Module({
  providers: [
    {
      provide: COMFYUI_CLIENT_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.getOrThrow<string>('WORKER_COMFYUI_URL');
        // The SDK appends paths with a leading slash.
        return new ComfyApi(url.replace(/\/+$/, ''));
      },
    },
    InferenceService,
  ],
  exports: [InferenceService],
})
export class InferenceModule {}
