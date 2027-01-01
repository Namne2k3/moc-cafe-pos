import { event } from '#shared/contracts/bank';
import { requireRule } from '#shared/domain';
import { ForbiddenException, Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { cfg } from '../../config/environment';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { currentShift } from '../finance/drawer';
import { settle } from '../orders/order-workflow';
import { BankRepository } from './bank.repository';
import { type MatchTransferDto } from './dto/bank.dto';
import { referenceFrom, verifyWebhook } from './sepay';

export type SePayRequest = { timestamp: string; signature: string; rawBody: Buffer | undefined };

@Injectable()
export class BankService {
  constructor(
    @Inject(BankRepository) private readonly repository: BankRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  async incoming(request: SePayRequest, body: unknown) {
    if (!cfg.sepay) throw new ServiceUnavailableException('Chưa kết nối SePay.');
    if (
      !request.rawBody ||
      !verifyWebhook(cfg.sepay, request.timestamp, request.signature, request.rawBody)
    )
      throw new ForbiddenException('Không xác minh được giao dịch.');
    const e = event.parse(body);
    if (e.transferType !== 'in') return { success: true };
    const reference = referenceFrom(e.code, e.content);
    await this.db.tx(
      async (db) => {
        if (await this.repository.hasEvent(db, e.id)) return;
        const shop = await this.repository.bankAccount(db);
        const o = reference ? await this.repository.lockOrder(db, reference) : undefined;
        const shift = await currentShift(db);
        const reason =
          !shop.bank_account || shop.bank_account !== e.accountNumber
            ? 'Khác tài khoản nhận'
            : !o
              ? 'Không nhận diện được duy nhất một mã đơn'
              : o.payment !== 'unpaid'
                ? 'Đơn đã thanh toán hoặc hoàn tiền'
                : !shift || o.shift_id !== shift || o.state === 'cancelled' || o.state === 'pending'
                  ? 'Đơn chưa thể thu tiền'
                  : o.total !== e.transferAmount
                    ? 'Sai số tiền'
                    : '';
        if (!reason && o)
          await settle(db, null, [o.id], [{ method: 'transfer', amount: e.transferAmount }], e.id);
        await this.repository.recordEvent(db, e, reference, o?.id, reason);
        if (reason) await db.audit(null, 'Chuyển khoản chưa khớp', e.id, { reason });
      },
      { lock: true },
    );
    this.bus.changed();
    return { success: true };
  }
  async resolve(pk: string, a: MatchTransferDto, command: StaffCommand) {
    return this.commands.run(command, async (db, user) => {
      const ev = await this.repository.lockUnmatched(db, pk);
      if (a.order_id) {
        requireRule(ev.note !== 'Khác tài khoản nhận', 'Không được gán giao dịch của tài khoản khác.');
        await settle(db, user, [a.order_id], [{ method: 'transfer', amount: ev.amount }], pk);
      }
      await this.repository.resolve(db, pk, a);
      await db.audit(user, 'Xử lý chuyển khoản', pk, { order_id: a.order_id, note: a.note });
      return { ok: true };
    });
  }
}
