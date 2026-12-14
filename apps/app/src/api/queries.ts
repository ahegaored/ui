import { useInfiniteQuery } from '@tanstack/react-query';
import type { JobWithRelationsDto, PaginatedDto } from '@libs/types';
import { api } from './api';

export function useJobs(limit = 20, awaitingNewJobs = false) {
  return useInfiniteQuery({
    queryKey: ['jobs', { limit }],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await api.get<PaginatedDto<JobWithRelationsDto>>(
        '/jobs',
        {
          params: {
            limit,
            offset: pageParam,
            includes: ['file', 'source_file'],
          },
          signal,
        },
      );
      return data;
    },
    getNextPageParam: ({ meta }) => {
      const next = meta.offset + meta.limit;
      return next < meta.total ? next : undefined;
    },
    refetchInterval: ({ state }) =>
      awaitingNewJobs ||
      state.data?.pages.some((page) =>
        page.data.some((job) => job.status === 'queued'),
      )
        ? 3000
        : false,
  });
}
