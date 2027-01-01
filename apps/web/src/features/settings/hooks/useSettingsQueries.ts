import { useApi } from '@/shared/hooks/useApi';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { settingsQueries } from '../api/settings.api';

export function useBanks(enabled: boolean) {
  return useApi(settingsQueries.banks, { enabled });
}

export function useJobs(offset: number, errors: boolean) {
  return useApi(settingsQueries.jobs(offset, errors), { interval: 12000 });
}

export function useAudit(q: string, before?: number) {
  return useApi(settingsQueries.audit(useDebounce(q), before));
}
