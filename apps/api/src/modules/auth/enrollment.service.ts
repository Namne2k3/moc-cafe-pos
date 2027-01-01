import {
  activateSchema,
  bindEmailSchema,
  emailSchema,
  invitationSchema,
  inviteStaffSchema,
} from '#shared/contracts/auth';
import { requireRule } from '#shared/domain';
import type { User } from '#shared/model';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { identity } from '../../operations/identity';
import { digest } from '../../common/lib/digest';
import { mail, mailEnabled } from '../../config/environment';
import { Db } from '../../database/database.service';
import { mailUnavailable, makeCode, sendCode } from '../../infrastructure/mail/otp-mail';
import { Bus } from '../../infrastructure/redis/redis.service';
import { AuthRepository } from './auth.repository';
import { active, identify, issue, matches, opaque, recentlySent } from './email-code';
import { EnrollmentRepository } from './enrollment.repository';
import { hashPassword, verifyPassword } from './password';
import { SessionService } from './session.service';

const invalid = () => new ForbiddenException('Lời mời không hợp lệ, đã hết hạn hoặc đã được dùng.');
const taken = 'Tên đăng nhập hoặc email này đã được sử dụng.';

@Injectable()
export class EnrollmentService {
  constructor(
    @Inject(EnrollmentRepository) private readonly store: EnrollmentRepository,
    @Inject(AuthRepository) private readonly auth: AuthRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Bus) private readonly bus: Bus,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}
  async inviteStaff(body: unknown, actor: User) {
    if (!mailEnabled) throw mailUnavailable();
    await this.bus.throttle('staff-invite:' + actor.id, 20, 60);
    const { id } = inviteStaffSchema.parse(body);
    const invite = opaque();
    await this.db.tx(
      async (tx) => {
        const row = await this.store.pending(tx, id);
        requireRule(row, 'Tài khoản không còn chờ kích hoạt.');
        await this.store.setInvite(tx, id, digest(invite));
        await tx.audit(actor, 'Tạo lời mời nhân viên', row.username);
      },
      { lock: true },
    );
    return { invite };
  }
  async preview(body: unknown, ip?: string) {
    await this.bus.throttle('invite-check:' + ip, 20, 60);
    const { invite } = invitationSchema.parse(body);
    return this.db.tx(async (tx) => {
      const row = await this.store.invited(tx, digest(invite));
      if (!row) throw invalid();
      return { name: row.name, username: row.username, owner: row.role === 'owner' };
    });
  }
  async start(body: unknown, ip?: string, user?: User) {
    await this.bus.throttle('email-send:' + ip, 6, 60);
    if (!mailEnabled) throw mailUnavailable();
    const input = user
      ? { purpose: 'bind' as const, id: user.id, ...bindEmailSchema.parse(body) }
      : emailSchema.parse(body);
    const { purpose, email } = input;
    await this.bus.throttle('email-limit:' + digest(email), 8, 3600);
    const challenge = opaque(),
      code = makeCode();
    const state = issue(challenge, code, email, purpose);
    const ready = await this.db.tx(
      async (tx) => {
        if (input.purpose === 'reset') {
          const row = await this.store.byEmail(tx, email);
          if (!row?.email_verified_at || row.invitation || recentlySent(row.state)) return false;
          await this.store.save(tx, row.id, state);
          return true;
        }
        const row =
          input.purpose === 'activate'
            ? await this.store.invited(tx, digest(input.invite))
            : await this.store.byId(tx, input.id);
        if (!row || row.email_verified_at) throw invalid();
        if (input.purpose === 'bind') {
          requireRule(
            !row.email && !row.invitation && (await verifyPassword(input.current, row.password_hash)),
            'Kiểm tra lại mật khẩu hiện tại.',
          );
          requireRule(!(await this.store.taken(tx, row.id, row.username, email)), taken);
        } else {
          if (row.email && row.email !== email)
            throw new BadRequestException('Hãy nhập đúng email được chủ quán mời.');
          requireRule(!(await this.store.taken(tx, row.id, input.username, email)), taken);
          state.invite = digest(input.invite);
          state.username = input.username;
          state.name = input.name;
        }
        if (recentlySent(row.state))
          throw new HttpException('Vui lòng chờ 60 giây trước khi gửi lại mã.', 429);
        await this.store.save(tx, row.id, state);
        return true;
      },
      { lock: true },
    );
    if (ready) {
      const deliver = sendCode(mail, email, purpose, code, 'POS').catch(async () => {
        await this.store.clearFailed(state.id);
        throw mailUnavailable();
      });
      if (purpose === 'reset')
        void deliver.catch(() => Logger.warn('Gửi thư khôi phục thất bại.', 'Email'));
      else await deliver;
    }
    return { challenge };
  }
  async complete(body: unknown, ip?: string, cookie?: string) {
    await this.bus.throttle('email-verify:' + ip, 14, 60);
    const input = activateSchema.parse(body);
    const result = await this.db.tx(
      async (tx) => {
        const row = await this.store.byToken(
          tx,
          identify(input.challenge),
          cookie ? digest(cookie) : undefined,
        );
        if (!row?.state || !active(row.state)) return;
        const s = row.state;
        if (!matches(s, input.challenge, input.code)) {
          await this.store.save(tx, row.id, { ...s, attempts: s.attempts - 1 });
          return;
        }
        if (s.purpose === 'activate') {
          if (!s.invite) throw invalid();
          const claimed =
            row.role === 'owner' && identity
              ? (await this.auth.claimInvite(tx, s.invite))?.owner_id
              : (await this.store.invited(tx, s.invite))?.id;
          if (claimed !== row.id) throw invalid();
        }
        requireRule(!(await this.store.taken(tx, row.id, s.username ?? row.username, s.email)), taken);
        const hash = await hashPassword(input.password);
        const user = await this.store.complete(tx, row.id, hash, s);
        await this.auth.revokeAll(tx, row.id);
        await tx.audit(
          user,
          { activate: 'Kích hoạt tài khoản', reset: 'Đặt lại mật khẩu', bind: 'Xác minh email' }[
            s.purpose
          ],
          user.username,
        );
        return { hash, user };
      },
      { lock: true },
    );
    if (!result)
      throw new BadRequestException('Mã không đúng, đã hết hạn hoặc đã dùng. Hãy kiểm tra mã mới nhất.');
    return this.sessions.open(result.user, cookie, result.hash);
  }
}
