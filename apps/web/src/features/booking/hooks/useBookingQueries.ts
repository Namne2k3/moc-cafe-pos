import { useApi } from '@/shared/hooks/useApi';
import { bookingQueries } from '../api/booking.api';

export function useBookingSlots(day: string, guests: number) {
  return useApi(bookingQueries.slots(day, guests), { interval: 30000, retainPrevious: true });
}

export function useGuestReservation(token: string) {
  return useApi(bookingQueries.reservation(token), { interval: 30000 });
}
