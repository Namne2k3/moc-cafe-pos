import { z } from 'zod';
import { amount, id, method, note } from './fields';

export const buyer = z
  .object({
    type: z.enum(['personal', 'company']).default('personal'),
    name: z.string().trim().min(1).max(200),
    address: z.string().trim().max(300),
    tax_code: z.string().trim().max(30),
    email: z.union([z.email().max(150), z.literal('')]),
  })
  .refine(
    (b) => b.type !== 'company' || (b.tax_code && b.address),
    'Cần mã số thuế và địa chỉ doanh nghiệp.',
  );
const cart = z
  .array(
    z.object({
      product_id: id,
      extras: z.array(z.string().trim().min(1).max(45)).max(12).default([]),
      variant: z.string().trim().max(24).default(''),
      qty: z.int().min(1).max(100),
      note: z.string().trim().max(180).default(''),
    }),
  )
  .min(1)
  .max(70);
export const guestOrder = z.object({
  items: cart,
  guest: z.string().trim().max(64).default(''),
  note,
  expected_total: amount,
});
export const parts = z
  .array(z.object({ method, amount, tendered: amount.nullable().optional() }))
  .min(1)
  .max(3);
export const posOrder = guestOrder.extend({
  service: z.enum(['table', 'takeaway', 'delivery']),
  table_id: id.nullable().default(null),
  customer_id: id.nullable().default(null),
  promo_code: z.string().trim().toUpperCase().max(24).default(''),
  points_used: z.int().min(0).max(1000000).default(0),
  buyer: buyer.nullable().default(null),
  checkout: parts.optional(),
});
export const settlement = z.object({
  ids: z.array(id).min(1).max(40),
  parts,
  buyer: buyer.nullable().optional(),
  note,
});
