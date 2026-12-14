import type {
  DBQueryConfig,
  ExtractTablesWithRelations,
  InferInsertModel,
  InferSelectModel,
  Table,
} from 'drizzle-orm';
import * as files from './schemas/files.sql';

import * as jobs from './schemas/jobs.sql';

export const schema = {
  ...files,
  ...jobs,
};

export type TSchema = typeof schema;

export type { InferSelectModel };

export type TableName = keyof ExtractTablesWithRelations<TSchema>;

export type QueryConfig<TTableName extends TableName> = DBQueryConfig<
  'many',
  true,
  ExtractTablesWithRelations<TSchema>,
  ExtractTablesWithRelations<TSchema>[TTableName]
>;

export type InferCreateModel<T extends Table> = InferInsertModel<T>;
export type InferUpdateModel<T extends Table> = Partial<InferInsertModel<T>>;
