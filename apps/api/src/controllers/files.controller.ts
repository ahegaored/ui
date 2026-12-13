import { randomUUID } from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { eq } from 'drizzle-orm';
import { SerializeWith } from '../common/decorators/serialize-with.decorator';
import { FileService, schema } from '@libs/shared';
import { CreateFileUploadDto, FileUploadDto } from '@libs/types';
import { compressThumbnail } from '@libs/compression';
import { StorageService } from '@libs/storage';

@Controller('files')
export class FileController {
  constructor(
    private readonly filesService: FileService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @SerializeWith(FileUploadDto)
  async createUpload(@Body() dto: CreateFileUploadDto): Promise<FileUploadDto> {
    const id = randomUUID();
    const key = `files/${id}`;

    const upload = await this.storageService.presignUpload(
      key,
      dto.content_type,
    );

    const file = await this.filesService.create({
      id,
      url: key,
      content_type: dto.content_type,
      width: dto.width,
      height: dto.height,
    });

    return {
      id: file.id,
      url: key,
      upload_url: upload.url,
      fields: upload.fields,
      expires_at: upload.expires_at,
      width: file.width,
      height: file.height,
    };
  }

  @Get(':file_id/thumbnail')
  @Throttle({ burst: { ttl: 1000, limit: 60 } })
  @Header('Cache-Control', 'private, max-age=86400')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  async thumbnail(
    @Param('file_id', new ParseUUIDPipe()) id: string,
  ): Promise<StreamableFile> {
    const file = await this.filesService.find({
      where: eq(schema.filesTable.id, id),
    });

    if (
      !file?.url ||
      !file.content_type ||
      (!file.content_type.startsWith('image/') &&
        !file.content_type.startsWith('video/'))
    ) {
      throw new NotFoundException(`No media file found for "${id}"`);
    }

    return new StreamableFile(
      await compressThumbnail(
        await this.storageService.getObject(file.url),
        file.content_type,
      ),
      { type: 'image/webp' },
    );
  }
}
