import { useApi } from '@/shared/hooks/useApi';
import { authQueries } from '../api/auth.api';

export function useSession() {
  return useApi(authQueries.session, { interval: 60000 });
}

export function useShopContext() {
  return useApi(authQueries.shopContext, { interval: 25000 });
}
