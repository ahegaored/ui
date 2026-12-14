export type GenerationJobType =
  | 'TEXT_TO_IMAGE'
  | 'IMAGE_TO_IMAGE'
  | 'IMAGE_TO_VIDEO';

export type GenerationSource = {
  buffer: Buffer;
  filename: string;
  content_type: string;
};

export type GeneratedFile = {
  filename: string;
  buffer: Buffer;
  content_type: string;
};

export type ComfyUIWorkflowNode = {
  inputs: Record<string, unknown>;
};

export type ComfyUIWorkflow = Record<string, ComfyUIWorkflowNode>;

export type ComfyUIOutputFile = {
  filename: string;
  subfolder: string;
  type: string;
};

export type ComfyUIHistoryEntry = {
  status: {
    completed: boolean;
    status_str: 'success' | 'error';
    messages: unknown[];
  };
  outputs: Record<string, Record<string, ComfyUIOutputFile[]>>;
};
