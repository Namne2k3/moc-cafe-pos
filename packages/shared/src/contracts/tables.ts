import { z } from 'zod';
import { normalizePhone } from '../domain';
import { day, id, instant, name, note, phone } from './fields';

export const table = z.object({
  id: id.optional(),
  name,
  area: name,
  seats: z.int().min(1).max(100),
  active: z.boolean(),
});
export const reservation = z.object({
  id: id.optional(),
  table_id: id,
  name,
  phone: z.string().transform(normalizePhone).pipe(phone),
  guests: z.int().min(1).max(100),
  starts_at: instant,
  ends_at: instant,
  note,
});
export const listTablesSchema = z.object({ start: day.optional(), end: day.optional() });
export const reservationStatusSchema = z.object({
  state: z.enum(['arrived', 'done', 'missed', 'cancelled']),
});
