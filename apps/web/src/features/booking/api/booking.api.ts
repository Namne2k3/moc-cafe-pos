import { query } from '@/shared/api/query';
import type { BookingSlots, GuestReservation } from '#shared/model';
import type { request } from '#shared/contracts/booking';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const bookingApi = {
  create: mutation<z.input<typeof request>, { token: string }>('booking'),
  cancel: (id: string) => mutation<Record<string, never>>('booking/' + id + '/cancel'),
};

export const bookingQueries = {
  slots: (day: string, guests: number) =>
    query<BookingSlots>('booking?day=' + day + '&guests=' + guests),
  reservation: (token: string) => query<GuestReservation>('booking/' + token),
};
