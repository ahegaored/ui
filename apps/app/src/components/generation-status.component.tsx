import { CheckIcon, LoaderCircleIcon, TriangleAlertIcon } from 'lucide-react';
import type { JobDto } from '@libs/types';
import { GenerationTime } from '@/components/generation-time.component';

export function GenerationStatus({
  status,
  job,
}: {
  status: 'queued' | 'running' | 'failed' | 'successful';
  job?: JobDto;
}) {
  const failed = status === 'failed';
  const complete = status === 'successful';
  const Icon = complete
    ? CheckIcon
    : failed
      ? TriangleAlertIcon
      : LoaderCircleIcon;
  const label = complete
    ? 'Completed'
    : failed
      ? 'Failed'
      : status === 'running'
        ? 'Running'
        : 'Queued';
  if (complete && !job?.started_at) return null;

  return (
    <>
      {!complete && (
        <div
          className={
            failed
              ? 'absolute inset-0 bg-red-700 dark:bg-red-900'
              : 'absolute inset-0 bg-foreground/5 motion-safe:animate-pulse'
          }
          aria-hidden="true"
        />
      )}
      <div
        className={`pointer-events-none absolute left-2 z-[1] flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/55 px-2.5 text-[11px] font-semibold text-white backdrop-blur-md ${complete ? 'bottom-12 @[17rem]:bottom-2' : 'bottom-2'}`}
      >
        <Icon
          className={
            failed || complete ? 'size-4' : 'size-4 motion-safe:animate-spin'
          }
          aria-hidden="true"
        />
        <span
          role={failed ? 'alert' : 'status'}
          className={
            complete
              ? 'sr-only'
              : job?.started_at
                ? '@max-[14rem]:sr-only'
                : undefined
          }
        >
          {label}
        </span>
        {job && <GenerationTime job={job} />}
      </div>
    </>
  );
}
