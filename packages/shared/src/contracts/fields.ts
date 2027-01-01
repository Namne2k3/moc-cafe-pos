import { z } from 'zod';

export const id = z.uuid();
export const name = z.string().trim().min(1).max(100);
export const note = z.string().trim().max(500).default('');
export const amount = z.int().min(0).max(1000000000);
export const quantity = z
  .number()
  .positive()
  .max(10000000)
  .refine((v) => Math.abs(v * 1000 - Math.round(v * 1000)) < 0.00001, 'Nhập tối đa 3 số lẻ.');
export const phone = z
  .string()
  .trim()
  .regex(/^0\d{8,10}$/, 'Số điện thoại không hợp lệ.');
export const method = z.enum(['cash', 'transfer', 'card']);
export const day = z.iso.date();
export const instant = z.iso.datetime({ offset: true });
