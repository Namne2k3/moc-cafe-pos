import type { Role } from '#shared/model';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type StaffRequest } from '../../../common/decorators/command.decorator';
import { sessionCookie } from '../../../config/environment';
import { SessionService } from '../session.service';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<StaffRequest>();
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets)) return true;
    const user = await this.sessions.current(req.cookies?.[sessionCookie(req).name]);
    if (!user) throw new UnauthorizedException('Phiên đã hết hạn. Vui lòng đăng nhập lại.');
    req.user = user;
    if (
      user.must_change &&
      !['/api/auth/password', '/api/auth/email/bind', '/api/auth/logout'].includes(req.path)
    )
      throw new ForbiddenException('Vui lòng đổi mật khẩu lần đầu.');
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    if (roles && !roles.includes(user.role))
      throw new ForbiddenException('Bạn chưa có quyền thực hiện thao tác này.');
    return true;
  }
}
