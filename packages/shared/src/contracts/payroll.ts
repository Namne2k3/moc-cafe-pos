import { z } from 'zod';
import { amount, id, note } from './fields';
import { period } from './period';

export const payRequest = z.object({
  staff_id: id,
  range: period,
  attendance_ids: z.array(id).min(1).max(1200),
  wages: amount,
  adjustment: z.int().min(-1000000000).max(1000000000),
  note,
  method: z.enum(['cash', 'transfer']),
  confirmed: z.literal(true),
});
