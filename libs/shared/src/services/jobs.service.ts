import { Injectable } from '@nestjs/common';

import { JobRepository } from '../repositories/jobs.repository';
import type {
  Job,
  CreateJob,
  UpdateJob,
  JobWithRelations,
} from '../types/jobs.types';
import { BaseService } from './base.service';

@Injectable()
export class JobService extends BaseService<
  Job,
  CreateJob,
  UpdateJob,
  JobWithRelations,
  'jobsTable'
> {
  constructor(protected readonly jobsRepository: JobRepository) {
    super(jobsRepository);
  }
}
