import { Injectable } from '@nestjs/common';

import { FileRepository } from '../repositories/files.repository';
import type { File, CreateFile, UpdateFile } from '../types/files.types';
import { BaseService } from './base.service';

@Injectable()
export class FileService extends BaseService<
  File,
  CreateFile,
  UpdateFile,
  File,
  'filesTable'
> {
  constructor(protected readonly filesRepository: FileRepository) {
    super(filesRepository);
  }
}
