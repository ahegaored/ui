import { useEffect, useState } from 'react';
import { cn } from 'cn';
import {
  CheckIcon,
  ClapperboardIcon,
  CopyIcon,
  PencilIcon,
  RotateCwIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';

import { api } from '@/api/api';
import {
  ASPECT_RATIOS,
  QUALITIES,
  VIDEO_DURATIONS,
  type VideoDuration,
} from '@libs/types/job-names';
import type {
  CreateTextToImageJobDto,
  CreateImageToImageJobDto,
  JobWithRelationsDto,
} from '@libs/types';
import { MediaViewer } from '@/components/media-viewer.component';
import { GenerationStatus } from '@/components/generation-status.component';
import { Button } from '@/components/ui/button';
import type { GenerationSource } from '@/components/generation-prompt.component';

export type GenerationInput =
  | ({ type: 'TEXT_TO_IMAGE' } & CreateTextToImageJobDto)
  | ({
      type: 'IMAGE_TO_IMAGE' | 'IMAGE_TO_VIDEO';
      duration_seconds?: VideoDuration;
      sourceDimensions?: Pick<GenerationSource, 'width' | 'height'>;
    } & CreateImageToImageJobDto);

function savedInput(job: JobWithRelationsDto): GenerationInput | undefined {
  const metadata = job.metadata as {
    original_prompt?: string;
    aspect_ratio?: string;
    quality?: string;
    duration_seconds?: number;
  } | null;
  const prompt = metadata?.original_prompt;
  if (typeof prompt !== 'string' || !prompt.trim()) return;
  if (job.type === 'TEXT_TO_IMAGE') {
    const aspect_ratio = ASPECT_RATIOS.find(
      (value) => value === metadata?.aspect_ratio,
    );
    const quality = QUALITIES.find((value) => value === metadata?.quality);
    if (aspect_ratio && quality)
      return {
        type: job.type,
        prompt,
        aspect_ratio,
        quality,
        regenerate_from_id: job.id,
      };
  } else if (job.source_file_id) {
    return {
      type: job.type,
      prompt,
      source_file_id: job.source_file_id,
      duration_seconds: VIDEO_DURATIONS.find(
        (value) => value === metadata?.duration_seconds,
      ),
      regenerate_from_id: job.id,
      sourceDimensions: job.source_file ?? undefined,
    };
  }
}

export function GenerationTile({
  job,
  onSelectSource,
  onRemove,
  onRegenerate,
  sourceDimensions,
}: {
  job: JobWithRelationsDto;
  sourceDimensions?: Pick<GenerationSource, 'width' | 'height'>;
  onSelectSource: (source: GenerationSource) => void;
  onRemove: () => void;
  onRegenerate: (input: GenerationInput) => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => {
    if (!copyStatus) return;
    const timeout = window.setTimeout(() => setCopyStatus(''), 1600);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  const input = savedInput(job);
  const { file, source_file } = job;
  const hasMedia = job.status === 'successful' && Boolean(file?.url);
  const metadata = job.metadata as {
    aspect_ratio?: string;
    prompt?: string;
  } | null;
  const prompt = metadata?.prompt ?? '';
  const dimensions = file ?? source_file ?? sourceDimensions;
  const requestedRatio =
    job.type === 'TEXT_TO_IMAGE' && job.status !== 'successful'
      ? metadata?.aspect_ratio?.split(' ')[0]?.replace(':', '/')
      : undefined;
  const aspectRatio =
    dimensions?.width && dimensions.height
      ? `${dimensions.width} / ${dimensions.height}`
      : (requestedRatio ?? '1 / 1');
  const previewSrc = file
    ? api.getUri({ url: `/files/${file.id}/thumbnail` })
    : '';
  const image =
    job.type !== 'IMAGE_TO_VIDEO' && file?.url
      ? { id: file.id, previewSrc, width: file.width, height: file.height }
      : undefined;
  const onMedia = hasMedia || job.status === 'failed';
  const overlayClassName =
    'opacity-0 group-hover:opacity-100 group-has-focus-visible:opacity-100 [@media(hover:none)]:opacity-100 motion-safe:transition-opacity';
  const footerClassName = cn(
    overlayClassName,
    'pointer-events-none absolute inset-x-0 bottom-0 flex justify-end p-[0.45rem]',
    hasMedia
      ? 'bg-linear-to-b from-transparent to-black/80 pt-6 text-white'
      : job.status === 'failed' && 'text-white',
  );
  const actionClassName = cn(
    'cursor-pointer rounded-full',
    onMedia &&
      'text-white hover:bg-white/20 hover:text-white focus-visible:bg-white/20 focus-visible:text-white',
  );

  return (
    <article
      aria-label={prompt || 'Generation'}
      className="@container group relative w-full overflow-hidden rounded-[8px] bg-muted"
      style={{ aspectRatio }}
    >
      {job.status === 'successful' && file?.url ? (
        <MediaViewer
          kind={job.type === 'IMAGE_TO_VIDEO' ? 'video' : 'image'}
          src={file.url}
          previewSrc={previewSrc}
          alt={prompt || 'Generated media'}
          loading="eager"
          width={file.width ?? undefined}
          height={file.height ?? undefined}
          triggerClassName="block size-full rounded-none"
          className="size-full object-contain"
        />
      ) : job.status === 'queued' || job.status === 'failed' ? (
        <GenerationStatus
          job={job}
          status={
            job.status === 'queued' && job.started_at ? 'running' : job.status
          }
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-muted-foreground">
          <TriangleAlertIcon size={20} aria-hidden="true" />
          <p role="alert" className="max-w-full break-words">
            File unavailable.
          </p>
        </div>
      )}
      {job.status === 'successful' && (
        <GenerationStatus status="successful" job={job} />
      )}
      {input && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Regenerate"
          title="Regenerate"
          className={cn(
            overlayClassName,
            'absolute top-2 right-2 cursor-pointer rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70 hover:text-white',
          )}
          onClick={() => onRegenerate(input)}
        >
          <RotateCwIcon />
        </Button>
      )}
      <div className={footerClassName}>
        <div className="pointer-events-auto flex gap-0.5">
          {hasMedia && image && (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Edit image"
                title="Edit image"
                className={actionClassName}
                onClick={() =>
                  onSelectSource({ ...image, mode: 'image-to-image' })
                }
              >
                <PencilIcon />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Animate image"
                title="Animate image"
                className={actionClassName}
                onClick={() =>
                  onSelectSource({ ...image, mode: 'image-to-video' })
                }
              >
                <ClapperboardIcon />
              </Button>
            </>
          )}
          {hasMedia && prompt && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={copyStatus || 'Copy prompt'}
                title={copyStatus || 'Copy prompt'}
                className={actionClassName}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(prompt);
                    setCopyStatus('Prompt copied');
                  } catch {
                    setCopyStatus('Couldn’t copy prompt');
                  }
                }}
              >
                {copyStatus === 'Prompt copied' ? (
                  <CheckIcon className="text-emerald-400" />
                ) : (
                  <CopyIcon />
                )}
              </Button>
              <span role="status" className="sr-only">
                {copyStatus}
              </span>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Delete generation"
            title="Delete generation"
            className={actionClassName}
            onClick={() => {
              if (window.confirm('Delete this generation?')) onRemove();
            }}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
    </article>
  );
}
