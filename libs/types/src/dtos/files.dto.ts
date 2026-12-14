import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  Expose,
  Transform,
  Type,
  type TransformFnParams,
} from 'class-transformer';
import {
  IsDate,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  Max,
  Min,
  IsString,
  IsUrl,
  IsUUID,
  ValidateIf,
} from 'class-validator';

const composeFileUrl = ({ value }: TransformFnParams) =>
  value ? `${process.env.API_S3_PUBLIC_URL}/${value}` : value;

export class FileDto {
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
  @ApiProperty({ type: String, format: 'uri', nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsUrl()
  @Transform(composeFileUrl)
  url!: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsString()
  content_type!: string | null;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  width!: number | null;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  height!: number | null;
}

export class CreateFileDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({ type: String, format: 'uri', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  url?: string | null;
}

export class UpdateFileDto extends PartialType(CreateFileDto) {}

export const FILE_CONTENT_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'video/mp4',
  'video/quicktime',
  'video/webm',
];

export class CreateFileUploadDto {
  @ApiProperty({ enum: FILE_CONTENT_TYPES })
  @IsIn(FILE_CONTENT_TYPES)
  content_type!: string;

  @ApiProperty({ type: Number, minimum: 1, maximum: 2_147_483_647 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  width!: number;

  @ApiProperty({ type: Number, minimum: 1, maximum: 2_147_483_647 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  height!: number;
}

export class FileUploadDto {
  @Expose()
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  id!: string;

  @Expose()
  @ApiProperty({ type: String, format: 'uri' })
  @IsUrl()
  @Transform(composeFileUrl)
  url!: string;

  @Expose()
  @ApiProperty({ type: String, format: 'uri' })
  @IsUrl()
  upload_url!: string;

  @Expose()
  @ApiProperty({ type: Object })
  @IsObject()
  fields!: Record<string, string>;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time' })
  @Type(() => Date)
  @IsDate()
  expires_at!: Date;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  width!: number | null;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  height!: number | null;
}

export class FileAccessDto {
  @Expose()
  @ApiProperty({ type: String, format: 'uri' })
  @IsUrl()
  @Transform(composeFileUrl)
  url!: string;
}
