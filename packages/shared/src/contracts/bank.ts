import { z } from 'zod';
import { id } from './fields';

export const event = z.object({
  id: z.union([z.int().positive().transform(String), z.string().regex(/^[1-9]\d{0,29}$/)]),
  accountNumber: z.string().trim().min(1).max(60),
  transferType: z.enum(['in', 'out']),
  transferAmount: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  content: z.string().max(2000).nullish(),
  code: z.string().max(100).nullish(),
});
export const matchTransferSchema = z.object({
  order_id: id.optional(),
  note: z.string().trim().min(5).max(240),
});
