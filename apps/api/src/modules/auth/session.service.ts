import type { User } from '#shared/model';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { digest } from '../../common/lib/digest';
import { Db } from '../../database/database.service';
import { AuthRepository } from './auth.repository';
import { token } from './password';

export type Session = { token: string; user: User };
@Injectable()
export class SessionService {
  constructor(
    @Inject(Db) private readonly db: Db,
    @Inject(AuthRepository) private readonly repository: AuthRepository,
  ) {}
  async current(cookie: unknown) {
    if (typeof cookie !== 'string' || cookie.length !== 43) return null;
    return (await this.repository.current(digest(cookie))) ?? null;
  }
  async open(user: User, old?: string, verifiedHash?: string): Promise<Session> {
    const value = token();
    await this.db.tx(
      async (db) => {
        const allowed = await this.repository.lockStaff(db, user, verifiedHash);
        if (!allowed) throw new UnauthorizedException('Tài khoản vừa thay đổi. Vui lòng đăng nhập lại.');
        if (old && typeof old === 'string') await this.repository.revokeSession(digest(old), db);
        await this.repository.createSession(db, digest(value), user.id);
        await db.audit(user, 'Đăng nhập', user.username);
      },
      { lock: true },
    );
    return {
      token: value,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        email: user.email,
        must_change: user.must_change,
      },
    };
  }
  async close(cookie: string) {
    await this.repository.revokeSession(digest(cookie));
    return { ok: true };
  }
}
