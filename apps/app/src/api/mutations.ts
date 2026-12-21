import { type UseMutationOptions, useMutation } from '@tanstack/react-query';
import { api } from './api';
import type {
  CreateFileUploadDto,
  CreateImageToImageJobDto,
  CreateImageToVideoJobDto,
  CreateTextToImageJobDto,
  FileUploadDto,
  JobDto,
} from '@libs/types';

export function useCreateTextToImageMutation(
  options?: UseMutationOptions<JobDto, Error, CreateTextToImageJobDto>,
) {
  return useMutation<JobDto, Error, CreateTextToImageJobDto>({
    mutationFn: async (input) => {
      const { data } = await api.post<JobDto>('/jobs/text-to-image', input);
      return data;
    },
    ...options,
  });
}

export function useCreateImageToImageMutation(
  options?: UseMutationOptions<JobDto, Error, CreateImageToImageJobDto>,
) {
  return useMutation<JobDto, Error, CreateImageToImageJobDto>({
    mutationFn: async (input) => {
      const { data } = await api.post<JobDto>('/jobs/image-to-image', input);
      return data;
    },
    ...options,
  });
}

type ImageToVideoRequest = Omit<CreateImageToVideoJobDto, 'duration_seconds'> &
  Partial<Pick<CreateImageToVideoJobDto, 'duration_seconds'>>;

export function useCreateImageToVideoMutation(
  options?: UseMutationOptions<JobDto, Error, ImageToVideoRequest>,
) {
  return useMutation<JobDto, Error, ImageToVideoRequest>({
    mutationFn: async (input) => {
      const { data } = await api.post<JobDto>('/jobs/image-to-video', input);
      return data;
    },
    ...options,
  });
}

export function useRemoveGenerationMutation(
  options?: UseMutationOptions<void, Error, string>,
) {
  return useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      await api.delete(`/jobs/${id}`);
    },
    ...options,
  });
}

export function useUploadFileMutation(
  options?: UseMutationOptions<
    FileUploadDto,
    Error,
    CreateFileUploadDto & { file: File }
  >,
) {
  return useMutation<
    FileUploadDto,
    Error,
    CreateFileUploadDto & { file: File }
  >({
    mutationFn: async ({ file, ...dto }) => {
      const { data } = await api.post<FileUploadDto>('/files', dto);
      const form = new FormData();
      for (const [field, value] of Object.entries(data.fields))
        form.append(field, value);
      form.append('Content-Type', dto.content_type);
      form.append(
        'file',
        new Blob([file], { type: dto.content_type }),
        file.name,
      );
      const uploaded = await fetch(data.upload_url, {
        method: 'POST',
        body: form,
      });
      if (!uploaded.ok) throw new Error('Upload failed');
      return data;
    },
    ...options,
  });
}
