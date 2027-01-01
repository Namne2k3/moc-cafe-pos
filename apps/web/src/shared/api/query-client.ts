import { QueryClient } from '@tanstack/react-query';

export const sessionPath = 'auth/session';

export const cache = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 12000, refetchInterval: 45000, refetchOnWindowFocus: true },
  },
});

export function resetPrivateData() {
  cache.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionPath });
  for (const key of Object.keys(sessionStorage))
    if (key.startsWith('moc-cart:')) sessionStorage.removeItem(key);
}

export function refresh() {
  return cache.invalidateQueries({ predicate: (q) => q.queryKey[0] !== sessionPath });
}

export function refreshSession() {
  return cache.invalidateQueries({ queryKey: [sessionPath] });
}
