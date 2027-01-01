import { requireRule } from '#shared/domain';
import type { Entry, Method } from '#shared/model';
import { type Actor, type Sql } from '../../database/sql';
import * as repository from './drawer.repository';

export async function currentShift(db: Sql) {
  return (await repository.currentShift(db))?.id;
}

export async function openShift(db: Sql) {
  const shift = await currentShift(db);
  requireRule(shift, 'Chưa mở ca bán hàng. Vui lòng mở ca trước.');
  return shift;
}

export async function recordEntry(
  db: Sql,
  user: Actor,
  entry: Pick<Entry, 'kind' | 'category' | 'note' | 'method' | 'amount'> & {
    purchase_id?: string;
    bill_id?: string;
  },
) {
  requireRule(user, 'Thiếu nhân viên lập phiếu.');
  const shift_id = entry.method === 'cash' ? await openShift(db) : await currentShift(db);
  requireRule(entry.amount > 0, 'Số tiền phải lớn hơn 0.');
  const id = await repository.insertEntry(db, entry, user.id, shift_id);
  await db.audit(user, 'Ghi sổ quỹ', entry.category, {
    id,
    amount: entry.amount,
    method: entry.method,
    kind: entry.kind,
  });
  return id;
}

export async function payPurchase(db: Sql, user: Actor, id: string, method: Method) {
  const p = await repository.markPurchasePaid(db, id);
  if (p.total > 0)
    await recordEntry(db, user, {
      kind: 'purchase',
      category: 'Nhập kho',
      method,
      amount: p.total,
      note: 'Phiếu nhập #' + p.number,
      purchase_id: id,
    });
}
