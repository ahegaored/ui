import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  app.enableShutdownHooks();

  for (const signal of ['unhandledRejection', 'uncaughtException'] as const) {
    process.once(signal, async (err: unknown) => {
      console.error(`💥 ${signal}:`, err);
      setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
      await app.close().catch(() => undefined);
      process.exit(1);
    });
  }
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start worker:', error);
  process.exit(1);
});
