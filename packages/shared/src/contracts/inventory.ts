import { z } from 'zod';
import { normalizePhone } from '../domain';
import { amount, day, id, method, name, note, phone, quantity } from './fields';

export const supplier = z.object({
  id: id.optional(),
  name,
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(phone.or(z.literal(''))),
  note,
  active: z.boolean(),
});
export const ingredient = z.object({
  id: id.optional(),
  name,
  unit: z.string().trim().min(1).max(20),
  minimum: quantity.or(z.literal(0)),
  target: quantity.or(z.literal(0)),
  supplier_id: id.nullable(),
  active: z.boolean(),
});
export const adjustment = z.object({
  ingredient_id: id,
  kind: z.enum(['count', 'waste']),
  quantity: quantity.or(z.literal(0)),
  note: z.string().trim().min(2).max(250),
  cost: amount.optional(),
  expires_on: day.nullable().optional(),
  lot_id: id.optional(),
  expected: quantity.or(z.literal(0)).optional(),
});
const source = z.object({
  label: z.string().trim().min(1).max(250),
  unit: z.string().trim().min(1).max(30),
  factor: quantity,
});
const document = z.object({
  tax: z.string().regex(/^\d{10,13}$/),
  series: z.string().regex(/^[A-Z0-9/-]{2,30}$/),
  number: z.string().regex(/^\d{1,20}$/),
  day,
  total: amount,
});
const line = z.object({
  ingredient_id: id,
  quantity,
  cost: amount,
  expires_on: day.nullable(),
  source: source.optional(),
});
export const purchase = z.object({
  id: id.optional(),
  document: document.optional(),
  supplier_id: id.nullable(),
  lines: z.array(line).min(1).max(100),
  due_on: day.nullable(),
  note,
  receive: z.boolean(),
  method: method.nullable(),
});
export const stockMovementsSchema = z.object({
  ingredient_id: id.optional(),
  before: z.coerce.number().int().positive().optional(),
  kind: z.enum(['purchase', 'sale', 'count', 'waste', 'return', 'opening']).optional(),
});
export const processPurchaseSchema = z.object({
  action: z.enum(['cancel', 'pay', 'receive']),
  method: method.nullable(),
});
