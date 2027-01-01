import { z } from 'zod';
import { normalizePhone } from '../domain';
import { amount, day, id, name, note, phone } from './fields';

export const customer = z.object({
  id: id.optional(),
  name,
  phone: z.string().transform(normalizePhone).pipe(phone),
  birthday: day.nullable(),
  note,
});
export const promo = z.object({
  id: id.optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,24}$/),
  kind: z.enum(['amount', 'percent']),
  value: amount.min(1),
  min_total: amount,
  max_discount: amount,
  starts_on: day,
  ends_on: day,
  quota: z.int().min(0).max(1000000),
  active: z.boolean(),
});
export const listCustomersSchema = z.object({
  q: z.string().trim().max(100).default(''),
  offset: z.coerce.number().int().min(0).default(0),
});
