import type { payRequest } from '#shared/contracts/payroll';
import { requireRule } from '#shared/domain';
import type { User } from '#shared/model';
import { z } from 'zod';
import { type Sql } from '../../database/sql';
import { recordEntry } from '../finance/drawer';
import * as repository from './payroll.repository';

// The client must present the same shifts and sum the owner just reviewed.
// Linking each time record once handles overlapping reporting periods.
export async function payStaff(db: Sql, user: User, a: z.infer<typeof payRequest>) {
  const staff = await repository.staff(db, a.staff_id);
  const records = await repository.unpaidAttendance(db, a);
  requireRule(records.length, 'Không còn lượt công nào chưa trả trong kỳ.');
  requireRule(
    records.every((r) => r.clock_out),
    'Còn lượt công chưa chấm ra. Kiểm tra trước khi ghi trả lương.',
  );
  const expected = new Set(a.attendance_ids);
  const wages = records.reduce((s, r) => s + r.wages, 0);
  const minutes = records.reduce((s, r) => s + r.minutes, 0);
  requireRule(
    records.length === expected.size &&
      expected.size === a.attendance_ids.length &&
      records.every((r) => expected.has(r.id)) &&
      a.wages === wages,
    'Bảng công vừa thay đổi. Tải lại để kiểm tra số tiền.',
  );
  requireRule(a.adjustment === 0 || a.note.length >= 3, 'Ghi lý do nếu số thực trả khác tiền công.');
  const total = wages + a.adjustment;
  requireRule(total > 0 && total <= 1000000000, 'Tổng trả phải từ 1 ₫ đến 1 tỷ đồng.');
  const entry_id = await recordEntry(db, user, {
    kind: 'expense',
    category: 'Lương nhân viên',
    method: a.method,
    amount: total,
    note: 'Thanh toán công · ' + a.range.start + ' – ' + a.range.end,
  });
  const payout = await repository.insertPayout(db, { a, staff, minutes, wages, total, entry_id, user });
  const count = await repository.markPaid(db, a.attendance_ids, payout);
  requireRule(count === expected.size, 'Lượt công đã được thanh toán. Vui lòng kiểm tra lại.');
  await db.audit(user, 'Ghi trả lương', staff.name, {
    id: payout,
    total,
    wages,
    minutes,
    adjustment: a.adjustment,
    entry_id,
  });
  return { id: payout };
}
