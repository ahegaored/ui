import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { Inject, Injectable } from '@nestjs/common';
import { FILE_CONTENT_TYPES } from '@libs/types';
import {
  S3_CLIENT_KEY,
  S3_PUBLIC_BUCKET_KEY,
  S3_PUBLIC_URL_KEY,
  S3_UPLOAD_TTL_SECONDS,
} from './storage.constants';
import type { PresignedUpload, StorageObjectInfo } from './storage.types';

@Injectable()
export class StorageService {
  private readonly MAX_BYTES = 100 * 1_024 * 1_024;

  constructor(
    @Inject(S3_CLIENT_KEY) private readonly client: S3Client,
    @Inject(S3_PUBLIC_BUCKET_KEY) private readonly bucket: string,
    @Inject(S3_PUBLIC_URL_KEY) private readonly publicUrl: string,
  ) {}

  async inspectFile(key: string): Promise<StorageObjectInfo | null> {
    const object = await this.client.send(
      new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    const size = object.ContentLength ?? 0;
    const contentType = object.ContentType;

    if (
      !contentType ||
      size <= 0 ||
      size > this.MAX_BYTES ||
      !FILE_CONTENT_TYPES.includes(contentType)
    ) {
      return null;
    }

    return { content_type: contentType, size };
  }

  async getObject(key: string): Promise<Buffer> {
    const object = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );

    if ((object.ContentLength ?? 0) > this.MAX_BYTES) {
      throw new Error(
        `Object "${key}" exceeds the ${this.MAX_BYTES} byte limit`,
      );
    }

    const body = object.Body;

    if (!body) {
      throw new Error(`Object "${key}" returned no body`);
    }

    return Buffer.from(await body.transformToByteArray());
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ContentLength: body.length,
      }),
    );
  }

  async presignUpload(
    key: string,
    contentType: string,
  ): Promise<PresignedUpload> {
    const { url, fields } = await createPresignedPost(this.client, {
      Bucket: this.bucket,
      Key: key,
      Expires: S3_UPLOAD_TTL_SECONDS,
      Conditions: [
        ['content-length-range', 1, this.MAX_BYTES],
        ['eq', '$Content-Type', contentType],
      ],
    });

    const endpoint = new URL(url);
    const uploadUrl =
      new URL(this.publicUrl).origin + endpoint.pathname + endpoint.search;

    return {
      url: uploadUrl,
      fields,
      expires_at: new Date(Date.now() + S3_UPLOAD_TTL_SECONDS * 1_000),
    };
  }
}
