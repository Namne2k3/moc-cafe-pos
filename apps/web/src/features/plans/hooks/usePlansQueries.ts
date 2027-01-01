import { useApi } from '@/shared/hooks/useApi';
import { plansQueries } from '../api/plans.api';

export function usePlans() {
  return useApi(plansQueries.plans);
}
