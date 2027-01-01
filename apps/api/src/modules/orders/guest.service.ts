import { guestOrder, posOrder } from '#shared/contracts/checkout';
import { id } from '#shared/contracts/fields';
import { requestServiceSchema } from '#shared/contracts/guest';
import { requireRule } from '#shared/domain';
import { Inject, Injectable } from '@nestjs/common';
import { type CommandContext } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { cfg } from '../../config/environment';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { menu } from '../catalog/menu.repository';
import { currentShift } from '../finance/drawer';
import { GuestRepository } from './guest.repository';
import { createOrder } from './order-workflow';

@Injectable()
export class GuestService {
  constructor(
    @Inject(GuestRepository) private readonly repository: GuestRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  async menu(token: string, ip: string | undefined) {
    await this.bus.throttle('menu:' + ip, 600);
    const table = await this.repository.tableByToken(id.parse(token));
    const shop = await this.repository.publicShop();
    const list = await menu(this.db);
    return {
      name: shop.name,
      address: shop.address,
      mode: shop.qr_mode,
      demo: cfg.demo,
      table_name: table.name,
      open: !!(await currentShift(this.db)) && shop.qr_mode !== 'off',
      products: list.map((p) => ({ ...p, available: p.available === 0 ? 0 : null })),
    };
  }
  async create(token: string, command: CommandContext, body: unknown) {
    await this.bus.throttle('send:' + command.ip, 45);
    id.parse(token);
    await this.bus.throttle('send-table:' + token, 10);
    const input = posOrder.parse({ ...guestOrder.parse(body), service: 'table' });
    const result = await this.commands.execute(command, 'qr:' + token, async (db) => {
      const { tracking, number } = await createOrder(db, null, input, token);
      return { tracking, number };
    });
    this.bus.changed();
    return result;
  }
  async requestService(token: string, command: CommandContext, body: unknown) {
    await this.bus.throttle('service-ip:' + command.ip, 120);
    id.parse(token);
    await this.bus.throttle('service-ticket:' + token, 8);
    const { kind } = requestServiceSchema.parse(body);
    const result = await this.commands.execute(command, 'service:' + token, async (db) => {
      const order = await this.repository.activeOrder(db, token);
      requireRule(kind !== 'bill' || order.payment === 'unpaid', 'Đơn đã thanh toán.');
      const recent = await this.repository.recentRequest(db, order.id, kind);
      if (recent?.open) return { ok: true };
      requireRule(!recent, 'Yêu cầu vừa được xử lý. Vui lòng chờ 30 giây trước khi gọi lại.');
      await this.repository.createRequest(db, order.id, kind);
      await db.audit(
        null,
        kind === 'bill' ? 'Khách nhờ tính tiền' : 'Khách gọi nhân viên',
        order.number,
      );
      return { ok: true };
    });
    this.bus.changed();
    return result;
  }
  async status(token: string, ip: string | undefined) {
    await this.bus.throttle('track:' + ip, 2400);
    const o = await this.repository.ticket(id.parse(token));
    const { name, bank_bin, bank_account, bank_owner } = await this.repository.paymentInfo();
    const qr =
      o.state !== 'pending' &&
      o.state !== 'cancelled' &&
      o.payment === 'unpaid' &&
      o.total > 0 &&
      bank_bin &&
      bank_account;
    return {
      ...o,
      shop: name,
      auto_payment: !!cfg.sepay,
      bank: qr ? { bank_bin, bank_account, bank_owner } : undefined,
    };
  }
}
