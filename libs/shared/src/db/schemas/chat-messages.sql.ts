import { relations } from 'drizzle-orm';
import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { chatsTable } from './chats.sql';

export const chatMessagesTable = pgTable('chat_messages', {
  id: uuid().primaryKey().defaultRandom(),
  created_at: timestamp().defaultNow().notNull(),
  updated_at: timestamp()
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),

  chat_id: uuid()
    .references(() => chatsTable.id, { onDelete: 'cascade' })
    .notNull(),

  role: text().notNull(),
  message: jsonb().notNull(),
});

export const chatMessagesRelations = relations(
  chatMessagesTable,
  ({ one }) => ({
    chat: one(chatsTable, {
      fields: [chatMessagesTable.chat_id],
      references: [chatsTable.id],
    }),
  }),
);
