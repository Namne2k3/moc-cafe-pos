import type { User } from '#shared/model';
import type { Request } from 'express';
import { sessionCookie } from '../../config/environment';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { digest } from '../lib/digest';
import type { CommandContext, StaffCommand } from '../commands/command-context';

export type StaffRequest = Request & { user: User };
export function commandContext(req: Request): CommandContext {
  return {
    key: req.get('Idempotency-Key') || '',
    payload: JSON.stringify([req.method, req.originalUrl, req.body]),
    hasPassword: Boolean(req.body?.password),
    ip: req.ip,
  };
}
export const GuestAction = createParamDecorator((_: unknown, ctx: ExecutionContext): CommandContext =>
  commandContext(ctx.switchToHttp().getRequest<Request>()),
);
export const StaffAction = createParamDecorator((_: unknown, ctx: ExecutionContext): StaffCommand => {
  const req = ctx.switchToHttp().getRequest<StaffRequest>();
  return {
    ...commandContext(req),
    user: req.user,
    sessionDigest: digest(req.cookies[sessionCookie(req).name]),
  };
});
