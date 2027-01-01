import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Role, User } from '#shared/model';
import { type StaffRequest } from './command.decorator';

export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const Me = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): User => ctx.switchToHttp().getRequest<StaffRequest>().user,
);
