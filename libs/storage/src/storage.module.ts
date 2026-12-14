import { S3Client } from '@aws-sdk/client-s3';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3_CLIENT_KEY,
  S3_PUBLIC_BUCKET_KEY,
  S3_PUBLIC_URL_KEY,
} from './storage.constants';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [
    StorageService,
    {
      provide: S3_CLIENT_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new S3Client({
          endpoint: config.getOrThrow('API_S3_ENDPOINT'),
          forcePathStyle: true,
          credentials: {
            accessKeyId: config.getOrThrow('API_S3_ACCESS_KEY'),
            secretAccessKey: config.getOrThrow('API_S3_SECRET_KEY'),
          },
          region: 'auto',
        }),
    },
    {
      provide: S3_PUBLIC_BUCKET_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): string =>
        config.getOrThrow('API_S3_PUBLIC_BUCKET'),
    },
    {
      provide: S3_PUBLIC_URL_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): string =>
        config.getOrThrow('API_S3_PUBLIC_URL'),
    },
  ],
  exports: [StorageService, S3_PUBLIC_URL_KEY],
})
export class StorageModule {}
