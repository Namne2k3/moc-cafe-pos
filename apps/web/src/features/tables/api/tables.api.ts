import { query } from '@/shared/api/query';
import type { Reservation } from '#shared/model';
import type { reservation, reservationStatusSchema, table } from '#shared/contracts/tables';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const tablesApi = {
  save: mutation<z.input<typeof table>>('tables'),
  rotate: (id: string) => mutation<Record<string, never>>('tables/' + id + '/rotate'),
  reserve: mutation<z.input<typeof reservation>>('tables/reservations'),
  changeStatus: (id: string) =>
    mutation<z.input<typeof reservationStatusSchema>>('tables/reservations/' + id),
  resolve: (id: string) => mutation<Record<string, never>>('tables/requests/' + id + '/resolve'),
};

export const tablesQueries = {
  reservations: query<Reservation[]>('tables/reservations'),
};
