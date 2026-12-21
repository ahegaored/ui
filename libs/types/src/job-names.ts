export type JobName = 'TEXT_TO_IMAGE' | 'IMAGE_TO_IMAGE' | 'IMAGE_TO_VIDEO';

export const GENERATION_JOB_TYPES: readonly JobName[] = [
  'TEXT_TO_IMAGE',
  'IMAGE_TO_IMAGE',
  'IMAGE_TO_VIDEO',
];

export const JOB_TYPES: readonly JobName[] = [...GENERATION_JOB_TYPES];

export const JOB_STATUSES: readonly string[] = [
  'queued',
  'successful',
  'failed',
];

export const ASPECT_RATIOS = [
  '1:1 (Square)',
  '2:3 (Portrait Photo)',
  '3:2 (Photo)',
  '3:4 (Portrait Standard)',
  '4:3 (Standard)',
  '9:16 (Portrait Widescreen)',
  '16:9 (Widescreen)',
  '21:9 (Ultrawide)',
] as const;

export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const QUALITIES = ['low', 'high'] as const;

export type Quality = (typeof QUALITIES)[number];

export const VIDEO_DURATIONS = [5, 10, 15] as const;
export type VideoDuration = (typeof VIDEO_DURATIONS)[number];
