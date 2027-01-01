import type { Status } from '#shared/model';
import { uuid } from '@/shared/lib/uuid';
import { cache, resetPrivateData, sessionPath, refreshSession } from './query-client';
import { ApiError } from './error';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch('/api/' + path, {
    credentials: 'same-origin',
    signal: AbortSignal.timeout(20000),
    ...options,
  });
  const data = await res.json().catch(() => ({ message: 'Máy chủ không phản hồi đúng định dạng.' }));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('auth/')) void refreshSession();
    throw new ApiError(data.message || 'Có lỗi khi xử lý yêu cầu.', res.status);
  }
  if (path === sessionPath) {
    const previous = cache.getQueryData<Status>([sessionPath])?.user;
    const current = (data as Status).user;
    const notice = res.headers.get('x-moc-maintenance-at');
    if (current && notice && Number.isFinite(Date.parse(notice)))
      (data as Status).maintenanceAt = notice;
    if (
      previous &&
      (previous.id !== current?.id || previous.role !== current?.role || current.must_change)
    )
      resetPrivateData();
  }
  return data as T;
}

export function api<T>(path: string) {
  return request<T>(path);
}

export function post<T = unknown>(path: string, input: unknown = {}, key: string = uuid()) {
  const file = input instanceof FormData;
  return request<T>(path, {
    method: 'POST',
    headers: {
      'X-Moc-App': '1',
      'Idempotency-Key': key,
      ...(file ? {} : { 'Content-Type': 'application/json' }),
    },
    body: file ? input : JSON.stringify(input),
  });
}
