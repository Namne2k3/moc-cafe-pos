import type { ApiQuery } from '@/shared/api/query';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

type Options = {
  enabled?: boolean;
  interval?: number;
  retainPrevious?: boolean;
};

export function useApi<T>(
  request: ApiQuery<T>,
  { enabled = true, interval, retainPrevious = false }: Options = {},
) {
  return useQuery<T, Error>({
    ...request,
    enabled,
    placeholderData: retainPrevious ? keepPreviousData : undefined,
    ...(interval ? { refetchInterval: interval } : {}),
  });
}
