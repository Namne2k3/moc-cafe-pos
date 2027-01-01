import { z } from 'zod';
import { normalizePhone } from '../domain';
import { day, name, note, phone } from './fields';

const guests = z.coerce.number().int().min(1).max(12);
export const selection = z.object({ day, guests });
export const request = selection.extend({
  name,
  phone: z.string().transform(normalizePhone).pipe(phone),
  note,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
