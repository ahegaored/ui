import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { chatMessagesTable } from './chat-messages.sql';

export const chatsTable = pgTable('chats', {
  id: uuid().primaryKey(),
  created_at: timestamp().defaultNow().notNull(),
  updated_at: timestamp()
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const chatsRelations = relations(chatsTable, ({ many }) => ({
  messages: many(chatMessagesTable),
}));
