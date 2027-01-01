import type { Customer, Order } from '#shared/model';

export type Detail = {
  customer: Customer;
  history: Order[];
  points: { created_at: string; delta: number; reason: string; number: number }[];
};
