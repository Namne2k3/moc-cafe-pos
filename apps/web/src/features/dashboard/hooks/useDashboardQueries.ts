import { useApi } from '@/shared/hooks/useApi';
import type { Range } from '@/shared/lib/format';
import { dashboardQueries } from '../api/dashboard.api';

export function useReport(range: Range) {
  return useApi(dashboardQueries.report(range));
}
