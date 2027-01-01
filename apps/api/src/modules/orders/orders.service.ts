import { requireRule, span } from '#shared/domain';
import { managerRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { cfg } from '../../config/environment';
import { thermalPDF } from '../../infrastructure/printing/thermal-printer';
import { makeTicket } from '../../infrastructure/receipts/ticket';
import {
  type AdvanceOrderDto,
  type CancelOrderDto,
  type CreateOrderDto,
  type ListOrdersDto,
  type MoveOrderDto,
  type SettleOrderDto,
  type StoreBuyerDto,
} from './dto/orders.dto';
import { advance, cancel, createOrder, getLocked, settle } from './order-workflow';
import { OrdersRepository } from './orders.repository';

const manualTransferCheck = (user: User, parts: { method: string }[], note = '') => {
  if (cfg.sepay && parts.some((p) => p.method === 'transfer')) {
    requireRule(
      managerRoles.includes(user.role) && note.trim().length >= 5,
      'Đang tự đối soát. Chỉ quản lý được xác nhận thủ công kèm lý do.',
    );
  }
};
@Injectable()
export class OrdersService {
  constructor(
    @Inject(OrdersRepository) private readonly repository: OrdersRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async list(user: User, q: ListOrdersDto) {
    if (q.start && q.end) requireRule(span(q.start, q.end) > 0, 'Ngày kết thúc cần từ ngày bắt đầu.');
    return this.repository.list(user, q);
  }
  async detail(user: User, pk: string) {
    return this.repository.detail(user, pk);
  }
  async receipt(pk: string, user: User) {
    const [order, shop] = await Promise.all([this.detail(user, pk), this.repository.shop()]);
    const pdf = await thermalPDF(makeTicket(shop, order, false), false, cfg.paper);
    return { pdf, number: order.number };
  }
  async storeBuyer(pk: string, command: StaffCommand, input: StoreBuyerDto) {
    return this.commands.run(command, async (db, user) => {
      const o = await getLocked(db, pk);
      requireRule(
        o.payment === 'unpaid' && o.state !== 'cancelled',
        'Đơn đã thu tiền hoặc hủy. Kiểm tra chứng từ.',
      );
      await this.repository.updateBuyer(db, pk, input.buyer);
      await db.audit(user, 'Lưu thông tin xuất hóa đơn', o.number, {
        company: input.buyer?.type === 'company',
      });
      return { ok: true };
    });
  }
  async create(command: StaffCommand, input: CreateOrderDto) {
    manualTransferCheck(command.user, input.checkout || []);
    return this.commands.run(command, async (db, user) => {
      const result = await createOrder(db, user, input);
      return { id: result.id, number: result.number };
    });
  }
  async pay(command: StaffCommand, input: SettleOrderDto) {
    manualTransferCheck(command.user, input.parts, input.note);
    return this.commands.run(command, async (db, user) => {
      requireRule(
        input.ids.length === 1 || !input.buyer,
        'Thông tin người mua cần lưu trên từng đơn trước khi gộp.',
      );
      await settle(
        db,
        user,
        input.ids,
        input.parts,
        undefined,
        input.ids.length === 1 ? input.buyer : undefined,
        input.note,
      );
      return { ok: true };
    });
  }
  async advance(pk: string, command: StaffCommand, body: AdvanceOrderDto) {
    const { state } = body;
    return this.commands.run(command, async (db, user) => {
      await advance(db, user, pk, state);
      return { ok: true };
    });
  }
  async cancel(pk: string, command: StaffCommand, input: CancelOrderDto) {
    return this.commands.run(command, async (db, user) => {
      await cancel(db, user, pk, input.refund, input.reason);
      return { ok: true };
    });
  }
  async move(pk: string, command: StaffCommand, body: MoveOrderDto) {
    const { table_id } = body;
    return this.commands.run(command, async (db, user) => {
      const order = await getLocked(db, pk);
      requireRule(
        order.state !== 'cancelled' && (order.state !== 'served' || order.payment === 'unpaid'),
        'Đơn đã kết thúc.',
      );
      const t = await this.repository.activeTable(db, table_id);
      await this.repository.move(db, pk, t);
      await db.audit(user, 'Chuyển bàn', order.number, { from: order.table_name, to: t.name });
      return { ok: true };
    });
  }
}
