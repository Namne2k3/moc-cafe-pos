import { useApi } from '@/shared/hooks/useApi';
import { tablesQueries } from '../api/tables.api';

export function useReservations() {
  return useApi(tablesQueries.reservations, { interval: 30000 });
}
