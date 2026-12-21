import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import {
  IsDate,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import type { AspectRatio, JobName, Quality } from '../job-names';
import {
  ASPECT_RATIOS,
  JOB_STATUSES,
  JOB_TYPES,
  QUALITIES,
  VIDEO_DURATIONS,
  type VideoDuration,
} from '../job-names';
import { FileDto } from './files.dto';

export class JobDto {
  @Expose()
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  id!: string;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time' })
  @Type(() => Date)
  @IsDate()
  created_at!: Date;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time' })
  @Type(() => Date)
  @IsDate()
  updated_at!: Date;

  @Expose()
  @ApiProperty({ type: String })
  @IsString()
  queue_job_id!: string;

  @Expose()
  @ApiProperty({ enum: JOB_TYPES })
  @IsIn(JOB_TYPES)
  type!: JobName;

  @Expose()
  @ApiProperty({ enum: JOB_STATUSES })
  @IsIn(JOB_STATUSES)
  status!: string;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  @ValidateIf((_, value) => value !== null)
  @Type(() => Date)
  @IsDate()
  started_at!: Date | null;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  @ValidateIf((_, value) => value !== null)
  @Type(() => Date)
  @IsDate()
  finished_at!: Date | null;

  @Expose()
  @ApiProperty({ type: Object, nullable: true })
  @ValidateIf((_, value) => value !== null)
  metadata!: unknown;

  @Expose()
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  file_id!: string | null;

  @Expose()
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  source_file_id!: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsString()
  error!: string | null;
}

export class JobWithRelationsDto extends JobDto {
  @Expose()
  @ApiPropertyOptional({ type: () => FileDto, nullable: true })
  @Type(() => FileDto)
  @IsOptional()
  file?: FileDto | null;

  @Expose()
  @ApiPropertyOptional({ type: () => FileDto, nullable: true })
  @Type(() => FileDto)
  @IsOptional()
  source_file?: FileDto | null;
}

export class CreateTextToImageJobDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  request_id?: string;

  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  regenerate_from_id?: string;

  @ApiProperty({ maxLength: 6000 })
  @IsString()
  @MaxLength(6000)
  @Matches(/\S/)
  prompt!: string;

  @ApiProperty({ enum: ASPECT_RATIOS })
  @IsIn(ASPECT_RATIOS)
  aspect_ratio!: AspectRatio;

  @ApiProperty({ enum: QUALITIES })
  @IsIn(QUALITIES)
  quality!: Quality;
}

export class CreateImageToImageJobDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  request_id?: string;

  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  regenerate_from_id?: string;

  @ApiProperty({ maxLength: 6000 })
  @IsString()
  @MaxLength(6000)
  @Matches(/\S/)
  prompt!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  source_file_id!: string;
}

export class CreateImageToVideoJobDto extends CreateImageToImageJobDto {
  @ApiPropertyOptional({ enum: VIDEO_DURATIONS, default: 5 })
  @IsIn(VIDEO_DURATIONS)
  duration_seconds: VideoDuration = 5;
}
