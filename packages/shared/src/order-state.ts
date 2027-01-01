import type { Order } from './model';

export const nextOrderState = {
  pending: 'queued',
  queued: 'making',
  making: 'ready',
  ready: 'served',
  served: null,
  cancelled: null,
} as const satisfies Record<Order['state'], Order['state'] | null>;
