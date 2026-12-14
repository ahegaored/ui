import { TriangleAlertIcon, LoaderCircleIcon } from 'lucide-react';

export function GenerationStatus({ status }: { status: 'queued' | 'failed' }) {
  const failed = status === 'failed';
  const Icon = failed ? TriangleAlertIcon : LoaderCircleIcon;
  return (
    <>
      <div
        className={
          failed
            ? 'absolute inset-0 bg-red-700 dark:bg-red-900'
            : 'absolute inset-0 bg-foreground/5 motion-safe:animate-pulse'
        }
        aria-hidden="true"
      />
      <div
        role={failed ? 'alert' : 'status'}
        className="absolute left-2 bottom-2 flex h-8 items-center gap-2 rounded-full bg-black/50 pr-3 pl-2.5 text-white backdrop-blur-md"
      >
        <Icon
          className={failed ? 'size-4' : 'size-4 motion-safe:animate-spin'}
          aria-hidden="true"
        />
        <span className="text-[11px] font-semibold">
          {failed ? 'Failed' : 'Queued'}
        </span>
      </div>
    </>
  );
}
