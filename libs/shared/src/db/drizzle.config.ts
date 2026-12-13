import { resolve } from 'node:path';
import { config as loadEnvironment } from 'dotenv';
import type { Config } from 'drizzle-kit';
import { defineConfig } from 'drizzle-kit';

loadEnvironment({ path: resolve(__dirname, '../../../../.env') });

if (!process.env.API_DATABASE_URL) {
  throw new Error('API_DATABASE_URL is not set');
}

const config: Config = defineConfig({
  dialect: 'postgresql',
  schema: [
    './src/db/schemas/chat-messages.sql.ts',
    './src/db/schemas/chats.sql.ts',
    './src/db/schemas/files.sql.ts',
    './src/db/schemas/jobs.sql.ts',
  ],
  out: './src/db/migrations',
  dbCredentials: {
    url: process.env.API_DATABASE_URL,
  },
  verbose: true,
  strict: true,
});

export default config;
