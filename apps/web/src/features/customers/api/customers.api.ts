import { query } from '@/shared/api/query';
import type { Customer, Promotion } from '#shared/model';
import type { Detail } from '../types/customer-detail';
import type { customer, promo } from '#shared/contracts/customers';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const customersApi = {
  save: mutation<z.input<typeof customer>, { id: string }>('customers'),
  promotion: mutation<z.input<typeof promo>>('promotions'),
};

export const customersQueries = {
  member: (id: string) => query<Detail>('customers/' + id),
  search: (q: string, offset?: number) =>
    query<Customer[]>(
      'customers?' + (offset == null ? '' : 'offset=' + offset + '&') + 'q=' + encodeURIComponent(q),
    ),
  promotions: query<Promotion[]>('promotions'),
};
