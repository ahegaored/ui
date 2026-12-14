import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';

import { schema } from '../db/db.inference';
import type { FileWithRelations } from './files.types';

export type Job = InferSelectModel<typeof schema.jobsTable>;
export type CreateJob = InferInsertModel<typeof schema.jobsTable>;
export type UpdateJob = Partial<CreateJob>;

export type JobWithRelations = Job & {
  file: FileWithRelations | null;
  source_file: FileWithRelations | null;
};
