import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';

import { schema } from '../db/db.inference';
import type { JobWithRelations } from './jobs.types';

export type File = InferSelectModel<typeof schema.filesTable>;
export type CreateFile = InferInsertModel<typeof schema.filesTable>;
export type UpdateFile = Partial<CreateFile>;

export type FileWithRelations = File & {
  jobs: JobWithRelations[];
  source_jobs: JobWithRelations[];
};
