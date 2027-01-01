import { roundQty } from '#shared/domain';
import type { PurchaseLine, User } from '#shared/model';
import { type Sql } from '../../database/sql';
import * as repository from './restock.repository';
import { inventory } from './stock';

// Called inside the shift-close transaction. These are internal estimates.
// They add neither stock nor a supplier debt until a manager records delivery.
export async function draftRestock(db: Sql, user: User, shiftId: string) {
  const { auto_restock } = await repository.settings(db);
  if (!auto_restock) return 0;
  const stock = await inventory(db);
  const suppliers = new Set((await repository.suppliers(db)).map((s) => s.id));
  const groups = new Map<string | null, PurchaseLine[]>();
  for (const item of stock) {
    if (!item.active || item.recommend <= 0) continue;
    const key = item.supplier_id && suppliers.has(item.supplier_id) ? item.supplier_id : null;
    const lines = groups.get(key) ?? [];
    const quantity = roundQty(Math.min(10000000, item.recommend));
    const cost = Math.round((item.unit_cost || item.last_cost || 0) * quantity);
    if (cost > 1000000000) {
      await db.audit(null, 'Cần tách phiếu mua vượt hạn mức', item.name, { quantity, unit: item.unit });
      continue;
    }
    lines.push({
      ingredient_id: item.id,
      quantity,
      cost,
      name: item.name,
      unit: item.unit,
      expires_on: null,
    });
    groups.set(key, lines);
  }
  let drafts = 0;
  for (const [supplier_id, all] of groups) {
    let lines: PurchaseLine[] = [],
      total = 0;
    async function save() {
      if (!lines.length) return;
      const id = await repository.insertDraft(db, { supplier_id, lines, user, total, shiftId });
      await db.audit(null, 'Tự tạo phiếu mua nháp', id, { shift: shiftId, lines: lines.length, total });
      drafts++;
      lines = [];
      total = 0;
    }
    for (const line of all) {
      if (lines.length >= 100 || total + line.cost > 1000000000) await save();
      lines.push(line);
      total += line.cost;
    }
    await save();
  }
  return drafts;
}
