import { api } from './http';

export type ApiQuery<Result> = Readonly<{
  queryKey: readonly [string];
  queryFn: () => Promise<Result>;
}>;

export function query<Result>(path: string): ApiQuery<Result> {
  return { queryKey: [path], queryFn: () => api<Result>(path) };
}
