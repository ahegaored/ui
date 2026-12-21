import type { VideoDuration } from '@libs/types';
import type { ComfyUIWorkflow, GenerationJobType } from './inference.types';
import imageToImageWorkflow from './workflows/image-to-image.api.json';
import imageToVideoWorkflow from './workflows/image-to-video.api.json';
import textToImageWorkflow from './workflows/text-to-image.api.json';

export const COMFYUI_CLIENT_KEY = Symbol('COMFYUI_CLIENT');
export const GENERATION_TIMEOUT_MS = 60 * 60_000;
export const GENERATION_POLL_INTERVAL_MS = 2_000;

export const PROMPT_NODES: Record<GenerationJobType, string> = {
  TEXT_TO_IMAGE: '8543ede5:8',
  IMAGE_TO_IMAGE: 'd7f81c2e:8',
  IMAGE_TO_VIDEO: '7f3a9c21:13',
};

export const PROMPT_FIELDS: Record<GenerationJobType, string> = {
  TEXT_TO_IMAGE: 'text',
  IMAGE_TO_IMAGE: 'prompt',
  IMAGE_TO_VIDEO: 'prompt',
};

export const SEED_NODES: Record<GenerationJobType, string> = {
  TEXT_TO_IMAGE: '8543ede5:11',
  IMAGE_TO_IMAGE: 'd7f81c2e:11',
  IMAGE_TO_VIDEO: '7f3a9c21:17',
};

export const SEED_FIELDS: Record<GenerationJobType, string> = {
  TEXT_TO_IMAGE: 'seed',
  IMAGE_TO_IMAGE: 'seed',
  IMAGE_TO_VIDEO: 'noise_seed',
};

export const VIDEO_FIRST_PASS_NODE = '7f3a9c21:16';
export const VIDEO_STEPS: Record<VideoDuration, number> = {
  5: 8,
  10: 10,
  15: 12,
};
export const VIDEO_DURATION_NODE = '7f3a9c21:25';
export const SOURCE_NODE = '107';

export const RESOLUTION_NODE = '8543ede5:103';

export const QUALITY_MEGAPIXELS: Record<string, number> = {
  low: 2,
  high: 3.5,
};

export const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

export const WORKFLOW_TEMPLATES: Record<GenerationJobType, ComfyUIWorkflow> = {
  TEXT_TO_IMAGE: textToImageWorkflow as unknown as ComfyUIWorkflow,
  IMAGE_TO_IMAGE: imageToImageWorkflow as unknown as ComfyUIWorkflow,
  IMAGE_TO_VIDEO: imageToVideoWorkflow as unknown as ComfyUIWorkflow,
};
