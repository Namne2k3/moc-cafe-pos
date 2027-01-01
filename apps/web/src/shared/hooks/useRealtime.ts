import { refresh } from '@/shared/api/query-client';
import { useEffect, useState } from 'react';

export function useRealtime() {
  const [lost, setLost] = useState(!navigator.onLine);
  useEffect(() => {
    const stream = new EventSource('/api/updates');
    let timer: number | undefined;
    const reconnect = () => {
      setLost(false);
      void refresh();
    };
    const offline = () => setLost(true);
    stream.onopen = reconnect;
    stream.onmessage = (e) => {
      if (e.data === 'refresh') {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void refresh(), 180);
      }
    };
    stream.onerror = offline;
    window.addEventListener('offline', offline);
    window.addEventListener('online', reconnect);
    return () => {
      stream.close();
      window.clearTimeout(timer);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', reconnect);
    };
  }, []);
  return lost;
}
