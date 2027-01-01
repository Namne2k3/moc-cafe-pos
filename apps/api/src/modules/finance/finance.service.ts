import { requireRule } from '#shared/domain';
import { managerRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { identity } from '../../operations/identity';
import { draftRestock } from '../inventory/restock';
import { generateBills } from './bills.repository';
import { currentShift, openShift, recordEntry } from './drawer';
import {
  type CheckRoutineDto,
  type CloseShiftDto,
  type LedgerDto,
  type LedgerEntryDto,
  type ListShiftsDto,
  type OpenShiftDto,
  type PayBillDto,
  type SaveExpenseRuleDto,
  type SaveRoutineDto,
} from './dto/finance.dto';
import { FinanceRepository } from './finance.repository';

@Injectable()
export class FinanceService {
  constructor(
    @Inject(FinanceRepository) private readonly repository: FinanceRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async shifts(query: ListShiftsDto) {
    const { offset } = query;
    return this.repository.shifts(offset);
  }
  async open(command: StaffCommand, body: OpenShiftDto) {
    const { opening_cash } = body;
    return this.commands.run(command, async (db, user) => {
      requireRule(!(await currentShift(db)), 'Đang có một ca bán hàng.');
      if (identity)
        requireRule(
          await this.repository.hasValidBinding(db),
          'Gói dịch vụ đã hết thời gian gia hạn. Liên hệ Mộc để mở ca mới.',
        );
      const pk = await this.repository.openShift(db, user.id, opening_cash);
      await db.audit(user, 'Mở ca', pk, { opening_cash });
      return { id: pk };
    });
  }
  async close(command: StaffCommand, a: CloseShiftDto) {
    return this.commands.run(command, async (db, user) => {
      const shift = await this.repository.openShiftSummary(db, a.shift_id);
      requireRule(
        !shift.open_orders,
        'Còn ' + shift.open_orders + ' đơn chưa phục vụ, chưa thu tiền hoặc đang chờ duyệt.',
      );
      const difference = a.counted_cash - shift.expected_cash;
      requireRule(!difference || a.note.length >= 3, 'Ghi rõ lý do chênh lệch trước khi chốt.');
      await this.repository.closeShift(db, shift, user.id, a);
      await db.audit(user, 'Chốt ca', shift.id, {
        expected: shift.expected_cash,
        counted: a.counted_cash,
        difference,
        note: a.note,
      });
      const drafts = await draftRestock(db, user, shift.id);
      return { difference, drafts };
    });
  }
  async ledger(user: User, q: LedgerDto) {
    return this.repository.ledger(q, managerRoles.includes(user.role));
  }
  async entry(command: StaffCommand, input: LedgerEntryDto) {
    if (input.kind === 'deposit' || input.kind === 'withdraw')
      requireRule(input.method === 'cash', 'Nộp hoặc rút quỹ chỉ dùng tiền mặt.');
    if (command.user.role === 'cashier')
      requireRule(
        input.method === 'cash' && input.kind !== 'withdraw',
        'Cần quyền quản lý cho giao dịch này.',
      );
    return this.commands.run(command, async (db, user) => ({ id: await recordEntry(db, user, input) }));
  }
  async saveRule(command: StaffCommand, body: SaveExpenseRuleDto) {
    const { id: pk, ...input } = body;
    requireRule(input.starts_on >= '2020-01-01', 'Ngày bắt đầu quá xa.');
    return this.commands.run(command, async (db, user) => {
      const saved = await this.repository.saveExpenseRule(db, pk, input);
      await generateBills(db);
      await db.audit(user, 'Lưu khoản định kỳ', input.label, { id: saved, active: input.active });
      return { id: saved };
    });
  }
  async pay(pk: string, command: StaffCommand, input: PayBillDto) {
    return this.commands.run(command, async (db, user) => {
      const b = await this.repository.payBill(db, pk);
      await recordEntry(db, user, {
        kind: 'expense',
        amount: b.amount,
        category: b.category,
        note: b.label + ' · ' + b.due_on,
        method: input.method,
        bill_id: b.id,
      });
      return { ok: true };
    });
  }
  async tasks() {
    return this.repository.routines();
  }
  async routine(command: StaffCommand, body: SaveRoutineDto) {
    const { id: pk, ...input } = body;
    return this.commands.run(command, async (db, user) => {
      const saved = await this.repository.saveRoutine(db, pk, input);
      await db.audit(user, 'Lưu việc trong ca', input.name, { active: input.active });
      return { id: saved };
    });
  }
  async check(pk: string, command: StaffCommand, a: CheckRoutineDto) {
    return this.commands.run(command, async (db, user) => {
      requireRule(a.shift_id === (await openShift(db)), 'Ca đã thay đổi. Vui lòng tải lại.');
      const r = await this.repository.routine(db, pk);
      if (a.checked) await this.repository.markDone(db, pk, a.shift_id, user.id);
      else await this.repository.unmark(db, pk, a.shift_id);
      await db.audit(user, a.checked ? 'Hoàn thành công việc' : 'Mở lại công việc', r.name);
      return { ok: true };
    });
  }
}
