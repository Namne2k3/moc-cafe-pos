import { dateVN } from '#shared/domain';
import type { PurchaseLine, User } from '#shared/model';
import { type Sql } from '../../database/sql';

export function settings(db: Sql) {
  return db.one<{ auto_restock: boolean }>('SELECT auto_restock FROM shop');
}
export function suppliers(db: Sql) {
  return db.all<{ id: string }>('SELECT id FROM suppliers WHERE active');
}
export function insertDraft(
  db: Sql,
  {
    supplier_id,
    lines,
    user,
    total,
    shiftId,
  }: { supplier_id: string | null; lines: PurchaseLine[]; user: User; total: number; shiftId: string },
) {
  return db.save('purchases', undefined, {
    supplier_id,
    lines: JSON.stringify(lines),
    created_by: user.id,
    note: 'Dự trù khi chốt ca ngày ' + dateVN(),
    total,
    state: 'draft',
    estimated: true,
    suggested_by_shift: shiftId,
  });
}
