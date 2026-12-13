import {
  BadGatewayException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { OpenRouterProvider } from '@openrouter/ai-sdk-provider';
import { generateText } from 'ai';

import { OPENROUTER_MODEL_KEY, OPENROUTER_PROVIDER_KEY } from './ai.constants';
import {
  IMAGE_EDIT_PROMPT_INSTRUCTIONS,
  IMAGE_PROMPT_INSTRUCTIONS,
  VIDEO_PROMPT_INSTRUCTIONS,
} from './ai.prompts';

@Injectable()
export class PromptService {
  constructor(
    @Inject(OPENROUTER_PROVIDER_KEY)
    private readonly openrouter: OpenRouterProvider,
    @Inject(OPENROUTER_MODEL_KEY)
    private readonly model: string,
  ) {}

  writeImagePrompt(description: string): Promise<string> {
    return this.writePrompt(description, IMAGE_PROMPT_INSTRUCTIONS);
  }

  writeImageEditPrompt(
    description: string,
    sourcePrompt?: string,
  ): Promise<string> {
    return this.writePrompt(
      JSON.stringify({
        source_rendered_prompt: sourcePrompt,
        edit_request: description,
      }),
      IMAGE_EDIT_PROMPT_INSTRUCTIONS,
    );
  }

  writeVideoPrompt(description: string): Promise<string> {
    return this.writePrompt(description, VIDEO_PROMPT_INSTRUCTIONS);
  }

  private async writePrompt(
    description: string,
    instructions: string,
  ): Promise<string> {
    const result = await generateText({
      model: this.openrouter.chat(this.model),
      instructions,
      prompt: description,
      maxRetries: 0,
      timeout: 30_000,
    }).catch(() => {
      throw new BadGatewayException('Couldn’t rewrite the prompt. Try again.');
    });

    if (result.finishReason === 'length') {
      throw new UnprocessableEntityException(
        'The model reached its output limit while rewriting this prompt. Shorten the description and try again.',
      );
    }

    const rewritten = result.text.trim();

    if (rewritten === 'REQUEST_DECLINED') {
      throw new UnprocessableEntityException(
        'This prompt can’t be used for generation.',
      );
    }

    if (!rewritten) {
      throw new BadGatewayException(
        'The prompt rewrite returned no text. Try again.',
      );
    }

    return rewritten;
  }
}
