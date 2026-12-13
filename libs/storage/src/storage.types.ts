export type PresignedUpload = {
  url: string;
  fields: Record<string, string>;
  expires_at: Date;
};

export type StorageObjectInfo = {
  content_type: string;
  size: number;
};
