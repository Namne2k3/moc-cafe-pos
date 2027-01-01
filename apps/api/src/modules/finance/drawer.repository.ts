import type { Entry } from '#shared/model';
import { type Sql } from '../../database/sql';

export function currentShift(db: Sql) {
  return db.first<{ id: string }>('SELECT id FROM shifts WHERE closed_at IS NULL');
}
export function insertEntry(
  db: Sql,
  entry: Pick<Entry, 'kind' | 'category' | 'note' | 'method' | 'amount'> & {
    purchase_id?: string;
    bill_id?: string;
  },
  userId: string,
  shift_id: string | undefined,
) {
  return db.save('entries', undefined, { ...entry, actor_id: userId, shift_id });
}
export function markPurchasePaid(db: Sql, id: string) {
  return db.one<{ number: number; total: number }>(
    `UPDATE purchases SET paid_at=now() WHERE id=$1 AND state='received' AND paid_at IS NULL RETURNING total,number`,
    [id],
    'Phiếu chưa nhập hàng hoặc đã trả.',
  );
}
