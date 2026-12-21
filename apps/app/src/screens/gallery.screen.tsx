import { useQueryClient } from '@tanstack/react-query';
import { LoaderCircleIcon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useJobs } from '@/api/queries';
import {
  useCreateImageToImageMutation,
  useCreateImageToVideoMutation,
  useCreateTextToImageMutation,
  useRemoveGenerationMutation,
} from '@/api/mutations';
import {
  GenerationPrompt,
  type GenerationPromptHandle,
  type GenerationSource,
} from '@/components/generation-prompt.component';
import {
  GenerationTile,
  type GenerationInput,
} from '@/components/generation-tile.component';
import { MasonryItem } from '@/components/masonry-item.component';
import { GenerationStatus } from '@/components/generation-status.component';
import type { JobDto } from '@libs/types';

type Submission = {
  id: string;
  aspectRatio?: string;
  sourceDimensions?: Pick<GenerationSource, 'width' | 'height'>;
  job?: JobDto;
  failed?: boolean;
};

export function GalleryScreen() {
  const [source, setSource] = useState<GenerationSource>();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const fileDragDepth = useRef(0);
  const composerRef = useRef<GenerationPromptHandle>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const jobs = useJobs(
    30,
    submissions.some(({ job }) => job?.status === 'queued'),
  );
  const { items, isListed } = useMemo(() => {
    const items = jobs.data?.pages.flatMap((page) => page.data) ?? [];
    const listedIds = new Set(items.map(({ id }) => id));
    const listedRequests = new Set(
      items.map(
        ({ metadata }) =>
          (metadata as { request_id?: string } | null)?.request_id,
      ),
    );
    return {
      items,
      isListed: ({ id, job }: Submission) =>
        listedRequests.has(id) || (job !== undefined && listedIds.has(job.id)),
    };
  }, [jobs.data]);
  const localTiles = submissions.filter((submission) => !isListed(submission));
  const hasTiles = localTiles.length > 0 || items.length > 0;

  useEffect(() => {
    if (localTiles.length !== submissions.length) {
      setSubmissions((current) => current.filter((entry) => !isListed(entry)));
    }
  }, [isListed, localTiles.length, submissions.length]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (!jobs.hasNextPage || jobs.isFetching || jobs.isFetchNextPageError) {
          return;
        }
        void jobs.fetchNextPage();
      },
      { rootMargin: '800px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    jobs.hasNextPage,
    jobs.isFetching,
    jobs.isFetchNextPageError,
    jobs.fetchNextPage,
  ]);

  const createTextToImage = useCreateTextToImageMutation();
  const createImageToImage = useCreateImageToImageMutation();
  const createImageToVideo = useCreateImageToVideoMutation();
  const remove = useRemoveGenerationMutation({
    onSuccess: (_, id) => {
      setSubmissions((current) => current.filter(({ job }) => job?.id !== id));
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['jobs'] }),
  });

  async function generate(input: GenerationInput) {
    const submission: Submission = {
      id: crypto.randomUUID(),
      aspectRatio:
        input.type === 'TEXT_TO_IMAGE'
          ? input.aspect_ratio.split(' ')[0]?.replace(':', '/')
          : undefined,
      sourceDimensions:
        input.type === 'TEXT_TO_IMAGE' ? undefined : input.sourceDimensions,
    };
    setSubmissions((current) => [submission, ...current]);
    window.scrollTo({ top: 0, behavior: 'instant' });

    const request = {
      prompt: input.prompt,
      request_id: submission.id,
      regenerate_from_id: input.regenerate_from_id,
    };
    try {
      let job: JobDto;
      if (input.type === 'TEXT_TO_IMAGE') {
        job = await createTextToImage.mutateAsync({
          ...request,
          aspect_ratio: input.aspect_ratio,
          quality: input.quality,
        });
      } else {
        const mutation =
          input.type === 'IMAGE_TO_VIDEO'
            ? createImageToVideo
            : createImageToImage;
        job = await mutation.mutateAsync({
          ...request,
          source_file_id: input.source_file_id,
          ...(input.type === 'IMAGE_TO_VIDEO' && {
            duration_seconds: input.duration_seconds,
          }),
        });
      }
      setSubmissions((current) =>
        current.map((entry) =>
          entry.id === submission.id ? { ...entry, job } : entry,
        ),
      );
    } catch {
      setSubmissions((current) =>
        current.map((entry) =>
          entry.id === submission.id ? { ...entry, failed: true } : entry,
        ),
      );
    } finally {
      void queryClient.invalidateQueries({ queryKey: ['jobs'] });
    }
  }

  function clearFileDrag() {
    fileDragDepth.current = 0;
    setIsDraggingImage(false);
  }

  return (
    <main
      className="relative flex min-h-dvh w-full min-w-0 flex-col bg-background text-foreground"
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        fileDragDepth.current += 1;
        setIsDraggingImage(true);
      }}
      onDragLeave={() => {
        if (fileDragDepth.current === 0) return;
        fileDragDepth.current -= 1;
        if (fileDragDepth.current === 0) clearFileDrag();
      }}
      onDragEnd={clearFileDrag}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        clearFileDrag();
        composerRef.current?.upload(event.dataTransfer.files[0]);
      }}
    >
      <section aria-label="Generated images" className="relative">
        {!hasTiles && jobs.isPending ? (
          <div
            role="status"
            aria-label="Loading generations"
            className="flex min-h-[70svh] items-center justify-center"
          >
            <LoaderCircleIcon
              className="size-8 motion-safe:animate-spin"
              aria-hidden="true"
            />
          </div>
        ) : !hasTiles && jobs.isError && !jobs.data ? (
          <div className="flex min-h-[70svh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
            <p role="alert">Couldn’t load the gallery.</p>
            <button
              type="button"
              className="underline"
              onClick={() => void jobs.refetch()}
            >
              Try again
            </button>
          </div>
        ) : hasTiles ? (
          <div className="grid auto-rows-[1px] grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(min(100%,160px),1fr))] items-start gap-x-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:grid-cols-[repeat(auto-fill,minmax(max(290px,calc((100%_-_1.5rem)/4)),1fr))]">
            {localTiles.map(
              ({ id, aspectRatio, sourceDimensions, job, failed }) => (
                <MasonryItem key={id}>
                  {job ? (
                    <GenerationTile
                      job={job}
                      onSelectSource={setSource}
                      onRegenerate={generate}
                      onRemove={() => remove.mutate(job.id)}
                      sourceDimensions={sourceDimensions}
                    />
                  ) : (
                    <article
                      className="relative flex min-h-32 flex-col items-center justify-center gap-2 overflow-hidden rounded-[8px] bg-muted p-4 text-center text-xs text-muted-foreground"
                      style={{
                        aspectRatio:
                          sourceDimensions?.width && sourceDimensions.height
                            ? `${sourceDimensions.width} / ${sourceDimensions.height}`
                            : (aspectRatio ?? '1 / 1'),
                      }}
                    >
                      <GenerationStatus status={failed ? 'failed' : 'queued'} />
                      {failed && (
                        <button
                          type="button"
                          aria-label="Dismiss failed submission"
                          className="absolute right-2 bottom-2 grid size-8 cursor-pointer place-items-center rounded-full text-white hover:bg-white/20"
                          onClick={() =>
                            setSubmissions((current) =>
                              current.filter((entry) => entry.id !== id),
                            )
                          }
                        >
                          <XIcon className="size-4" />
                        </button>
                      )}
                    </article>
                  )}
                </MasonryItem>
              ),
            )}
            {items.map((job) => (
              <MasonryItem key={job.id}>
                <GenerationTile
                  job={job}
                  onSelectSource={setSource}
                  onRegenerate={generate}
                  onRemove={() => remove.mutate(job.id)}
                />
              </MasonryItem>
            ))}
          </div>
        ) : null}
        {jobs.isFetchingNextPage && (
          <div
            role="status"
            aria-label="Loading more images"
            className="flex justify-center py-4"
          >
            <LoaderCircleIcon
              className="size-5 motion-safe:animate-spin"
              aria-hidden="true"
            />
          </div>
        )}
        {jobs.isFetchNextPageError && (
          <div className="flex flex-col items-center gap-2 py-4 text-sm text-muted-foreground">
            <p role="alert">Couldn’t load older generations.</p>
            <button
              type="button"
              className="underline"
              onClick={() => void jobs.fetchNextPage()}
            >
              Try again
            </button>
          </div>
        )}
        {hasTiles && (
          <div
            aria-hidden="true"
            className={
              source
                ? 'h-[calc(8rem+env(safe-area-inset-bottom))]'
                : 'h-[calc(7rem+env(safe-area-inset-bottom))]'
            }
          />
        )}
        <div ref={sentinelRef} aria-hidden="true" />
      </section>
      <GenerationPrompt
        ref={composerRef}
        isDraggingImage={isDraggingImage}
        source={source}
        onClearSource={() => setSource(undefined)}
        onAttachSource={setSource}
        onGenerate={(prompt, aspect_ratio, quality, mode, duration) =>
          generate(
            source
              ? {
                  type:
                    mode === 'image-to-video'
                      ? 'IMAGE_TO_VIDEO'
                      : 'IMAGE_TO_IMAGE',
                  prompt,
                  duration_seconds:
                    mode === 'image-to-video' ? duration : undefined,
                  source_file_id: source.id,
                  sourceDimensions: source,
                }
              : { type: 'TEXT_TO_IMAGE', prompt, aspect_ratio, quality },
          )
        }
      />
    </main>
  );
}
