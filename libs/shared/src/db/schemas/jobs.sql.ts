import { relations } from 'drizzle-orm';
import {
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import type { JobName } from '../../constants/job-name.constants';
import { filesTable } from './files.sql';

export const jobStatus = pgEnum('job_status', [
  'queued',
  'successful',
  'failed',
]);

export const jobsTable = pgTable('jobs', {
  id: uuid().primaryKey().defaultRandom(),
  created_at: timestamp().defaultNow().notNull(),
  updated_at: timestamp()
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),

  file_id: uuid().references(() => filesTable.id),
  source_file_id: uuid().references(() => filesTable.id, {
    onDelete: 'set null',
  }),

  queue_job_id: text().notNull().unique(),
  type: text().$type<JobName>().notNull(),
  status: jobStatus().notNull().default('queued'),
  metadata: jsonb(),
  error: text(),
  started_at: timestamp(),
  finished_at: timestamp(),
});

export const jobsRelations = relations(jobsTable, ({ one }) => ({
  source_file: one(filesTable, {
    fields: [jobsTable.source_file_id],
    references: [filesTable.id],
    relationName: 'job_source_file',
  }),
  file: one(filesTable, {
    fields: [jobsTable.file_id],
    references: [filesTable.id],
    relationName: 'job_file',
  }),
}));
