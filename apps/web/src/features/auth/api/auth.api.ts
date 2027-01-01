import { query } from '@/shared/api/query';
import type { Context, Status } from '#shared/model';
import { sessionPath } from '@/shared/api/query-client';
import type {
  emailSchema,
  bindEmailSchema,
  inviteStaffSchema,
  activateSchema,
  changePasswordSchema,
  loginSchema,
} from '#shared/contracts/auth';
import { post } from '@/shared/api/http';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const authApi = {
  invite: mutation<z.input<typeof inviteStaffSchema>, { invite: string }>('auth/invite'),
  email: mutation<z.input<typeof emailSchema>, { challenge: string }>('auth/email'),
  bind: mutation<z.input<typeof bindEmailSchema>, { challenge: string }>('auth/email/bind'),
  password: mutation<z.input<typeof changePasswordSchema>>('auth/password'),
  activate: mutation<z.input<typeof activateSchema>>('auth/activate'),
  login: mutation<z.input<typeof loginSchema>>('auth/login'),
  demo: mutation<Record<string, never>>('auth/demo'),
};
export function invitation(invite: string) {
  return post<{ username: string; name: string; owner: boolean }>('auth/invitation', { invite });
}
export function openDemoSession() {
  return post(authApi.demo.path);
}

export const authQueries = {
  session: query<Status>(sessionPath),
  shopContext: query<Context>('context'),
};
