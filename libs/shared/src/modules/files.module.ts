import { Module } from '@nestjs/common';

import { DatabaseModule } from '../db/db.module';
import { FileRepository } from '../repositories/files.repository';
import { FileService } from '../services/files.service';

@Module({
  imports: [DatabaseModule],
  providers: [FileService, FileRepository],
  exports: [FileService],
})
export class FileModule {}
