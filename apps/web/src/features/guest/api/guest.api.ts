import { query } from '@/shared/api/query';
import type { GuestTicket, PublicMenu } from '#shared/model';
import type { guestOrder } from '#shared/contracts/checkout';
import type { requestServiceSchema } from '#shared/contracts/guest';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const guestApi = {
  order: (id: string) => mutation<z.input<typeof guestOrder>, { tracking: string }>('guest/menu/' + id),
  request: (id: string) =>
    mutation<z.input<typeof requestServiceSchema>>('guest/status/' + id + '/request'),
};

export const guestQueries = {
  menu: (token: string) => query<PublicMenu>('guest/menu/' + token),
  ticket: (tracking: string) => query<GuestTicket>('guest/status/' + tracking),
};
