import { z } from 'zod';
import { amount, day, id, method, name, note } from './fields';

export const entry = z.object({
  kind: z.enum(['expense', 'income', 'deposit', 'withdraw']),
  category: name,
  amount: amount.min(1),
  method,
  note: z.string().trim().min(1).max(300),
});
export const rule = z.object({
  id: id.optional(),
  label: name,
  category: name,
  amount: amount.min(1),
  due_day: z.int().min(1).max(31),
  active: z.boolean(),
  starts_on: day,
});
export const listShiftsSchema = z.object({ offset: z.coerce.number().int().min(0).default(0) });
export const openShiftSchema = z.object({ opening_cash: amount });
export const closeShiftSchema = z.object({ shift_id: id, counted_cash: amount, note });
export const payBillSchema = z.object({ method });
export const saveRoutineSchema = z.object({
  id: id.optional(),
  name,
  period: z.enum(['open', 'mid', 'close']),
  active: z.boolean(),
});
export const checkRoutineSchema = z.object({ shift_id: id, checked: z.boolean() });
