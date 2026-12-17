import { useEffect, useState } from 'react';

import type { JobDto } from '@libs/types';

export function GenerationTime({ job }: { job: JobDto }) {
  if (!job.started_at) return null;

  return (
    <RunTime
      start={new Date(job.started_at).getTime()}
      end={job.finished_at ? new Date(job.finished_at).getTime() : null}
    />
  );
}

function RunTime({ start, end }: { start: number; end: number | null }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (end !== null) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [end]);

  const ms = (end ?? now) - start;
  if (!Number.isFinite(ms)) return null;
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const duration = [
    hours && `${hours}h`,
    (hours || minutes) && `${minutes}m`,
    `${seconds % 60}s`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <time dateTime={`PT${seconds}S`} className="font-medium tabular-nums">
      {duration}
    </time>
  );
}
