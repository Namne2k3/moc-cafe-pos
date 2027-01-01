import { dateVN, lotCost, requireRule, roundQty, stockAdvice } from '#shared/domain';
import type { Need, PurchaseLine } from '#shared/model';
import { type Actor, type Sql } from '../../database/sql';
import * as repository from './stock.repository';

export async function inventory(db: Sql) {
  const { low_days } = await repository.lowStockSettings(db);
  const rows = await repository.stockSummary(db);
  return rows.map((r) => {
    const advice = stockAdvice(r.available, r.minimum, r.target, r.daily, low_days);
    return { ...r, ...advice, recommend: Math.max(0, roundQty(advice.recommend - (r.on_order || 0))) };
  });
}

export async function addLot(
  db: Sql,
  user: Actor,
  line: PurchaseLine,
  kind: 'purchase' | 'count' | 'opening',
  note: string,
  purchaseId?: string,
) {
  requireRule(line.quantity > 0 && line.cost >= 0, 'Số lượng hoặc giá nhập không hợp lệ.');
  requireRule(!line.expires_on || line.expires_on >= dateVN(), 'Không thể nhập lô đã hết hạn.');
  const lot = await repository.insertLot(db, line, purchaseId);
  await repository.recordAddition(db, { line, lot, user, kind, note });
  return lot.id;
}

// Không dùng số tồn hiển thị để quyết định xuất. Đọc và khóa từng lô có thể dùng khi ghi sổ.
export async function useStock(
  db: Sql,
  user: Actor,
  needs: Need[],
  kind: 'sale' | 'count' | 'waste',
  note: string,
  orderId?: string,
  lotId?: string,
) {
  let total = 0;
  for (const need of needs) {
    let left = need.quantity;
    const item = await repository.activeIngredient(db, need.ingredient_id);
    requireRule(kind !== 'sale' || item.active, item.name + ' đã ngừng sử dụng.');
    const lots = await repository.lockLots(db, need.ingredient_id, kind, lotId);
    for (const lot of lots) {
      if (left <= 0) break;
      const take = Math.min(lot.qty, left);
      const cost = lotCost(lot.qty, lot.cost, take);
      await repository.consumeLot(db, lot.id, take, cost);
      await repository.recordConsumption(db, { need, lot, orderId, user, kind, take, cost, note });
      left = roundQty(left - take);
      total += cost;
    }
    requireRule(
      left === 0,
      'Thiếu ' +
        left.toLocaleString('vi-VN') +
        ' ' +
        item.unit +
        ' ' +
        item.name +
        '. Hãy kiểm tra kho.',
    );
  }
  return total;
}

export async function undoSale(db: Sql, user: Actor, orderId: string, reason: string) {
  const moves = await repository.salesMovements(db, orderId);
  for (const m of moves) {
    await repository.restoreLot(db, m);
    await repository.recordReturn(db, m, orderId, user?.id, reason);
  }
}
