import { Module } from '@nestjs/common';

import { DatabaseModule } from '../db/db.module';
import { JobRepository } from '../repositories/jobs.repository';
import { JobService } from '../services/jobs.service';

@Module({
  imports: [DatabaseModule],
  providers: [JobService, JobRepository],
  exports: [JobService],
})
export class JobModule {}
