import { useApi } from '@/shared/hooks/useApi';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { customersQueries } from '../api/customers.api';

export function useMember(id: string) {
  return useApi(customersQueries.member(id));
}

export function useCustomerSearch(q: string, offset?: number) {
  return useApi(customersQueries.search(useDebounce(q), offset));
}

export function usePromotions(enabled = true) {
  return useApi(customersQueries.promotions, { enabled });
}
