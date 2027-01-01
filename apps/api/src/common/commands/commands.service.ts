import { hasCurrentSession, previousResult, recordResult } from './commands.repository';
import { HttpException, Injectable, Inject } from '@nestjs/common';
import type { User } from '#shared/model';
import { Bus } from '../../infrastructure/redis/redis.service';
import { Db } from '../../database/database.service';
import { digest } from '../lib/digest';
import { type Sql } from '../../database/sql';
import { cfg } from '../../config/environment';
import { createHmac } from 'node:crypto';
import { requireRule } from '#shared/domain';
import type { CommandContext, StaffCommand } from './command-context';

@Injectable()
export class Commands {
  constructor(
    @Inject(Db) private readonly db: Db,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  async run<T>(command: StaffCommand, fn: (db: Sql, user: User) => Promise<T>) {
    const result = await this.execute(command, command.user.id, async (db) => {
      const valid = await hasCurrentSession(db, command);
      if (!valid) throw new HttpException('Quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.', 401);
      return fn(db, command.user);
    });
    this.bus.changed();
    return result;
  }
  async execute<T>(context: CommandContext, actor: string, fn: (db: Sql) => Promise<T>): Promise<T> {
    const { key, payload, hasPassword } = context;
    requireRule(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key),
      'Thiếu mã thao tác hợp lệ.',
    );

    // Command records involving staff credentials must not be fast offline
    // password verifiers in database exports.
    const fingerprint = hasPassword
      ? createHmac('sha256', cfg.databaseUrl).update(payload).digest('hex')
      : digest(payload);
    return this.db.tx(
      async (db) => {
        const old = await previousResult<T>(db, actor, key);
        if (old) {
          requireRule(old.fingerprint === fingerprint, 'Mã thao tác đã được dùng cho yêu cầu khác.');
          return old.result;
        }
        const result = await fn(db);
        await recordResult(db, actor, key, fingerprint, result);
        return result;
      },
      { lock: true },
    );
  }
}
