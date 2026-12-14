import { Controller, Get } from '@nestjs/common';
import type { HealthDto } from '@libs/types';

@Controller('health')
export class HealthController {
  @Get()
  health(): HealthDto {
    return { status: 'ok' };
  }
}
