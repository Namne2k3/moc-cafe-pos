import { query } from '@/shared/api/query';
import type { Order, TicketPage } from '#shared/model';
import { pageSize, periodQuery, type Range } from '@/shared/lib/format';
import type { posOrder, settlement } from '#shared/contracts/checkout';
import type {
  advanceOrderSchema,
  cancelOrderSchema,
  moveOrderSchema,
  storeBuyerSchema,
} from '#shared/contracts/orders';

import { api } from '@/shared/api/http';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const ordersApi = {
  create: mutation<z.input<typeof posOrder>, { id: string; number: number }>('orders'),
  advance: (id: string) => mutation<z.input<typeof advanceOrderSchema>>('orders/' + id + '/state'),
  cancel: (id: string) => mutation<z.input<typeof cancelOrderSchema>>('orders/' + id + '/cancel'),
  move: (id: string) => mutation<z.input<typeof moveOrderSchema>>('orders/' + id + '/move'),
  pay: mutation<z.input<typeof settlement>>('orders/pay'),
  buyer: (id: string) => mutation<z.input<typeof storeBuyerSchema>>('orders/' + id + '/buyer'),
};
export type OrderFilter = { range: Range | null; status: string; term: string };
function orderListPath({ range, status, term }: OrderFilter) {
  return (
    'orders' +
    (range ? periodQuery(range) + '&' : '?') +
    'status=' +
    encodeURIComponent(status) +
    '&q=' +
    encodeURIComponent(term)
  );
}
export function downloadOrderPage(filter: OrderFilter, offset: number) {
  return api<TicketPage>(orderListPath(filter) + '&limit=250&offset=' + offset);
}
export function receiptUrl(id: string) {
  return '/api/orders/' + id + '/receipt.pdf';
}

export const ordersQueries = {
  detail: (id: string) => query<Order>('orders/' + id),
  latest: query<TicketPage>('orders?limit=6'),
  active: query<TicketPage>('orders?status=active&limit=250'),
  kitchen: query<TicketPage>('orders?status=kitchen&limit=250'),
  unpaid: query<TicketPage>('orders?status=unpaid&limit=250'),
  list: (filter: OrderFilter, offset: number) =>
    query<TicketPage>(orderListPath(filter) + '&limit=' + pageSize + '&offset=' + offset),
};
