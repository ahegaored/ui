import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class HealthDto {
  @ApiProperty({ enum: ['ok'] })
  @IsIn(['ok'])
  status!: 'ok';
}
