import { z } from 'zod';
import { name, id } from './fields';
import { email, password, username } from './credentials';

const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const loginSchema = z.strictObject({
  username: z.union([username, email]),
  password: z.string().min(1).max(128),
  remember: z.boolean().optional(),
});
export const emailSchema = z.discriminatedUnion('purpose', [
  z.strictObject({ purpose: z.literal('activate'), invite: token, email, username, name }),
  z.strictObject({ purpose: z.literal('reset'), email }),
]);
export const bindEmailSchema = z.strictObject({ email, current: z.string().min(1).max(128) });
export const invitationSchema = z.strictObject({ invite: token });
export const inviteStaffSchema = z.strictObject({ id });
export const activateSchema = z.strictObject({
  challenge: token,
  code: z.string().regex(/^\d{6}$/),
  password,
});
export const changePasswordSchema = z.strictObject({ current: z.string().max(128), password });
