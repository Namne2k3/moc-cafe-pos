import { useApi } from '@/shared/hooks/useApi';
import { useDebounce } from '@/shared/hooks/useDebounce';
import type { Range } from '@/shared/lib/format';
import { ordersQueries, type OrderFilter } from '../api/orders.api';

export function useOrderQuery(range: Range | null, status: string, search: string): OrderFilter {
  return { range, status, term: useDebounce(search) };
}

export function useOrder(id: string) {
  return useApi(ordersQueries.detail(id), { interval: 6000 });
}

export function useLatestOrders() {
  return useApi(ordersQueries.latest);
}

export function useActiveOrders(interval?: number) {
  return useApi(ordersQueries.active, { interval });
}

export function useKitchenOrders() {
  return useApi(ordersQueries.kitchen, { interval: 9000 });
}

export function useUnpaidOrders() {
  return useApi(ordersQueries.unpaid);
}

export function useOrders(filter: OrderFilter, offset: number) {
  return useApi(ordersQueries.list(filter, offset), { interval: 18000 });
}
