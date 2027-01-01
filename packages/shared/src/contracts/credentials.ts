import { z } from 'zod';

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Địa chỉ email không hợp lệ.'));
export const password = z
  .string()
  .min(10, 'Mật khẩu cần ít nhất 10 ký tự.')
  .max(128)
  .refine((s) => s.trim().length >= 10, 'Mật khẩu quá ngắn.');

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9._-]{3,40}$/,
    'Tên đăng nhập cần 3–40 ký tự a–z, số, chấm, gạch dưới hoặc gạch ngang.',
  );
