import { useEffect, useState } from 'react';
import { cn } from 'cn';
import {
  CheckIcon,
  ClapperboardIcon,
  CopyIcon,
  PencilIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';

import { api } from '@/api/api';
import type { JobWithRelationsDto } from '@libs/types';
import { MediaViewer } from '@/components/media-viewer.component';
import { GenerationStatus } from '@/components/generation-status.component';
import { Button } from '@/components/ui/button';
import type { GenerationSource } from '@/components/generation-prompt.component';

export function GenerationTile({
  job,
  onSelectSource,
  onRemove,
  sourceDimensions,
}: {
  job: JobWithRelationsDto;
  sourceDimensions?: Pick<GenerationSource, 'width' | 'height'>;
  onSelectSource: (source: GenerationSource) => void;
  onRemove: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => {
    if (!copyStatus) return;
    const timeout = window.setTimeout(() => setCopyStatus(''), 1600);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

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
  const footerClassName = cn(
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
      className="group relative w-full overflow-hidden rounded-[8px] bg-muted"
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
        <GenerationStatus status={job.status} />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-muted-foreground">
          <TriangleAlertIcon size={20} aria-hidden="true" />
          <p role="alert" className="max-w-full break-words">
            File unavailable.
          </p>
        </div>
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
