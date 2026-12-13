import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createOpenRouter,
  type OpenRouterProvider,
} from '@openrouter/ai-sdk-provider';
import { OPENROUTER_MODEL_KEY, OPENROUTER_PROVIDER_KEY } from './ai.constants';
import { PromptService } from './prompt.service';

@Module({
  providers: [
    PromptService,
    {
      provide: OPENROUTER_PROVIDER_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): OpenRouterProvider =>
        createOpenRouter({
          apiKey: config.getOrThrow<string>('API_OPENROUTER_KEY'),
        }),
    },
    {
      provide: OPENROUTER_MODEL_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): string =>
        config.getOrThrow<string>('API_OPENROUTER_MODEL'),
    },
  ],
  exports: [PromptService],
})
export class AiModule {}
