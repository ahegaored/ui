import { z } from 'zod';

export const env = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  API_PORT: z.preprocess(Number, z.number().int()),
  API_DATABASE_URL: z.url(),
  QUEUE_REDIS_URL: z.url(),
  API_S3_ENDPOINT: z.url(),
  API_S3_ACCESS_KEY: z.string(),
  API_S3_SECRET_KEY: z.string(),
  API_S3_PUBLIC_BUCKET: z.string(),
  API_S3_PUBLIC_URL: z.url(),
  API_OPENROUTER_KEY: z.string(),
  API_OPENROUTER_MODEL: z.string(),
});
