import type { Context } from '#shared/model';
import { notify } from '@/shared/lib/notify';
import { useEffect, useRef } from 'react';
export function useServiceAlerts(data?: Context) {
  const previousCalls = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!data) return;
    const known = previousCalls.current;
    const fresh = data.requests.filter((r) => !known?.has(r.id));
    if (known && fresh.length) {
      const r = fresh[0];
      notify(
        fresh.length > 1
          ? fresh.length + ' yêu cầu mới ở Bàn & đặt chỗ'
          : r.table_name + (r.kind === 'bill' ? ' đang nhờ tính tiền.' : ' đang gọi nhân viên.'),
        'info',
      );
    }
    previousCalls.current = new Set(data.requests.map((r) => r.id));
  }, [data]);
}
