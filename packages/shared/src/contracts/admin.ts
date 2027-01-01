import { z } from 'zod';
import { name } from './fields';

export const settings = z.object({
  name,
  address: z.string().trim().max(250),
  phone: z.string().trim().max(25),
  tax_code: z.string().trim().max(30),
  footer: z.string().trim().max(250),
  earn_every: z.int().min(1000).max(100000000),
  point_value: z.int().min(0).max(1000000),
  qr_mode: z.enum(['off', 'review', 'auto']),
  low_days: z.int().min(1).max(30),
  bank_bin: z.string().regex(/^(?:|\d{6})$/),
  bank_account: z
    .string()
    .trim()
    .regex(/^(?:|\d{4,30})$/, 'Kiểm tra lại số tài khoản.'),
  booking_enabled: z.boolean().default(false),
  booking_open: z.int().min(0).max(1410).default(420),
  booking_close: z.int().min(30).max(1440).default(1320),
  booking_duration: z.int().min(30).max(240).default(90),
  bank_owner: z.string().trim().max(90),
  invoice_enabled: z.boolean(),
  auto_restock: z.boolean().default(true),
  print_kitchen: z.boolean(),
  print_receipt: z.boolean(),
});
export const listJobsSchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  error: z.enum(['yes', 'no']).optional(),
});
export const auditLogSchema = z.object({
  before: z.coerce.number().int().positive().optional(),
  q: z.string().max(100).default(''),
});
