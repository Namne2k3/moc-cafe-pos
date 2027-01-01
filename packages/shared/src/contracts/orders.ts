import { z } from 'zod';
import { buyer } from './checkout';
import { day, id } from './fields';

export const listQuery = z.object({
  status: z
    .enum(['all', 'active', 'pending', 'unpaid', 'paid', 'refunded', 'cancelled', 'kitchen', 'ready'])
    .default('all'),
  start: day.optional(),
  end: day.optional(),
  q: z.string().trim().max(100).default(''),
  limit: z.coerce.number().int().min(1).max(250).default(40),
  offset: z.coerce.number().int().min(0).default(0),
  table_id: id.optional(),
});
export const storeBuyerSchema = z.object({ buyer: buyer.nullable() });
export const advanceOrderSchema = z.object({ state: z.enum(['queued', 'making', 'ready', 'served']) });
export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3).max(250),
  refund: z.boolean(),
});
export const moveOrderSchema = z.object({ table_id: id });
