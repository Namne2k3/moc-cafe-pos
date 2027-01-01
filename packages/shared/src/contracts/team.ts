import { z } from 'zod';
import { email, password, username } from './credentials';
import { id, instant, name, note } from './fields';

export const person = z.object({
  id: id.optional(),
  username,
  name,
  role: z.enum(['manager', 'barista', 'cashier', 'server', 'owner']),
  password: password.optional(),
  email: email.optional(),
  hourly_rate: z.int().min(0).max(10000000),
  active: z.boolean(),
});
export const slot = z.object({
  id: id.optional(),
  staff_id: id,
  starts_at: instant,
  ends_at: instant,
  note,
  cancelled: z.boolean().default(false),
});
export const correction = z.object({
  staff_id: id,
  id: id.optional(),
  clock_in: instant,
  clock_out: instant,
  note: z.string().trim().min(3).max(300),
});
export const clockSchema = z.object({ action: z.enum(['in', 'out']) });
