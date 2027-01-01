import { changePasswordSchema, loginSchema } from '#shared/contracts/auth';
import { requireRule } from '#shared/domain';
import type { User } from '#shared/model';
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { digest } from '../../common/lib/digest';
import { cfg, mailEnabled } from '../../config/environment';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { binding } from '../../operations/runtime';
import { localAlias, localBase } from '../../operations/local-domain';
import { identity } from '../../operations/identity';
import { AuthRepository } from './auth.repository';
import { hashPassword, verifyPassword } from './password';
import { SessionService } from './session.service';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AuthRepository) private readonly repository: AuthRepository,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(Db) private readonly db: Db,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  async session(cookie?: string, host?: string) {
    const [shop, user, placement] = await Promise.all([
      this.repository.shop(),
      this.sessions.current(cookie),
      identity && localBase(cfg.publicUrl) ? binding(this.db) : null,
    ]);
    const url =
      cfg.tunnelUrl && 'https://' + host === cfg.tunnelUrl
        ? cfg.tunnelUrl
        : ((placement && localAlias(cfg.publicUrl, placement.local_domain)) ?? cfg.tunnelUrl);
    return { user, mailEnabled, name: shop.name, mode: cfg.mode, public_url: url ?? cfg.publicUrl };
  }
  // Tính cả yêu cầu sai định dạng vào hạn mức trước khi kiểm tra nội dung.
  async login(body: unknown, ip: string | undefined, cookie?: string) {
    await this.bus.throttle('auth:' + ip, 18, 60);
    const input = loginSchema.parse(body);
    await this.bus.throttle('user:' + digest(input.username) + ':' + ip, 10, 60);
    const row = await this.repository.findStaff(input.username);
    if (!(await verifyPassword(input.password, row?.password_hash)) || !row)
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu chưa đúng.');
    return { ...(await this.sessions.open(row, cookie, row.password_hash)), remember: !!input.remember };
  }
  async demo(remoteAddress: string | undefined, ip: string | undefined, cookie?: string) {
    if (!cfg.demo || !['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(remoteAddress || ''))
      throw new ForbiddenException('Chế độ mẫu đã tắt.');
    await this.bus.throttle('demo:' + ip, 30);
    const row = await this.repository.findOwner();
    return this.sessions.open(row, cookie);
  }
  async changePassword(body: unknown, user: User) {
    await this.bus.throttle('password:' + user.id, 8);
    const input = changePasswordSchema.parse(body);
    requireRule(
      !user.must_change || !!user.email || cfg.demo,
      'Hãy xác minh email để đặt mật khẩu lần đầu.',
    );
    const row = await this.repository.credentials(user.id);
    requireRule(await verifyPassword(input.current, row.password_hash), 'Mật khẩu hiện tại chưa đúng.');
    requireRule(input.current !== input.password, 'Hãy chọn mật khẩu mới khác mật khẩu cũ.');
    const hash = await hashPassword(input.password);
    await this.db.tx(
      async (db) => {
        requireRule(
          await this.repository.changePassword(db, user.id, hash, row.password_hash),
          'Mật khẩu vừa được thay đổi.',
        );
        await this.repository.revokeAll(db, user.id);
        await db.audit(user, 'Đổi mật khẩu', user.username);
      },
      { lock: true },
    );
    return this.sessions.open({ ...user, must_change: false }, undefined, hash);
  }
  logout(cookie: string) {
    return this.sessions.close(cookie);
  }
}
