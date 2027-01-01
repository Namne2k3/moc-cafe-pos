import { useApi } from '@/shared/hooks/useApi';
import { guestQueries } from '../api/guest.api';

export function useGuestMenu(token: string) {
  return useApi(guestQueries.menu(token), { interval: 30000 });
}

export function useGuestTicket(tracking: string) {
  return useApi(guestQueries.ticket(tracking), { interval: 6500 });
}
