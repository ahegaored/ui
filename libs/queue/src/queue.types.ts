import type { VideoDuration } from '@libs/types';
import { QUEUE } from './queue.constants';

export type QueueName = typeof QUEUE;

export type TextToImageMetadata = {
  prompt: string;
  original_prompt: string;
  request_id?: string;
  aspect_ratio: string;
  quality: string;
};

export type ImageToImageMetadata = {
  prompt: string;
  original_prompt: string;
  request_id?: string;
  source_file_id: string;
};

export type ImageToVideoMetadata = {
  duration_seconds: VideoDuration;
  prompt: string;
  original_prompt: string;
  request_id?: string;
  source_file_id: string;
};

export type JobMetadata =
  | TextToImageMetadata
  | ImageToImageMetadata
  | ImageToVideoMetadata;
