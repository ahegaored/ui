import { relations } from 'drizzle-orm';
import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { jobsTable } from './jobs.sql';

export const filesTable = pgTable('files', {
  id: uuid().primaryKey().defaultRandom(),
  created_at: timestamp().defaultNow().notNull(),
  updated_at: timestamp()
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),

  url: text(),
  content_type: text(),
  width: integer(),
  height: integer(),
});

export const filesRelations = relations(filesTable, ({ many }) => ({
  jobs: many(jobsTable, { relationName: 'job_file' }),
  source_jobs: many(jobsTable, { relationName: 'job_source_file' }),
}));
