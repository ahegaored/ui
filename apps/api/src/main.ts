import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { APP_PORT_KEY } from './config.constants';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.useBodyParser('json', { limit: '10mb' });

  app.enableShutdownHooks();
  app.enableCors();
  app.use(helmet());

  for (const signal of ['unhandledRejection', 'uncaughtException'] as const) {
    process.once(signal, async (error: unknown) => {
      console.error(`${signal}:`, error);
      setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
      await app.close().catch(() => undefined);
      process.exit(1);
    });
  }

  const port = app.get<number>(APP_PORT_KEY);

  await app.listen(port, '0.0.0.0');

  console.log(`API running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
