import { openDemoSession } from '@/features/auth/api/auth.api';
import { useSession } from '@/features/auth/hooks/useAuthQueries';
import { messageFor } from '@/shared/api/error';
import { refreshSession } from '@/shared/api/query-client';
import { notify } from '@/shared/lib/notify';
import { useEffect, useRef } from 'react';

export function useStaffSession() {
  const { data: session, error } = useSession();
  const login = useRef(false);
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (e.key === 'moc-auth') void refreshSession();
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  const demo = session?.mode === 'demo' && !session.user && !sessionStorage.getItem('moc-logout');
  useEffect(() => {
    if (session?.user) login.current = false;
    if (!demo || login.current) return;
    login.current = true;
    void openDemoSession()
      .catch((e) => {
        notify(messageFor(e), 'error');
        sessionStorage.setItem('moc-logout', '1');
      })
      .finally(() => refreshSession());
  }, [demo, session?.user]);
  return { session, demo, error };
}
