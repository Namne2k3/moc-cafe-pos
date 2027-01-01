import { ApiError, messageFor } from '@/shared/api/error';
import type { Mutation } from '@/shared/api/mutation';
import { refresh } from '@/shared/api/query-client';
import { notify } from '@/shared/lib/notify';
import { uuid } from '@/shared/lib/uuid';
import { useCallback, useRef, useState } from 'react';

export function useAction() {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const last = useRef<{ fingerprint: string; key: string } | null>(null);
  const run = useCallback(
    async <Input, T>(
      mutation: Mutation<Input, T>,
      input: NoInfer<Input>,
      success?: string,
      key?: string,
    ): Promise<T | undefined> => {
      const { path } = mutation;
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      const fingerprint = path + JSON.stringify(input);
      if (!last.current || last.current.fingerprint !== fingerprint)
        last.current = { fingerprint, key: key || uuid() };
      try {
        let result: T;
        try {
          result = await mutation.send(input, last.current.key);
        } catch (error) {
          if (error instanceof ApiError || path.startsWith('auth/') || input instanceof FormData)
            throw error;
          result = await mutation.send(input, last.current.key);
        }
        last.current = null;
        if (!path.startsWith('auth/') && !path.startsWith('guest/')) await refresh();
        if (success) notify(success);
        return result;
      } catch (error) {
        if (error instanceof ApiError && error.status < 500) last.current = null;
        notify(messageFor(error), 'error');
        return undefined;
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [],
  );
  return { busy, run };
}
