import type { Ingredient, Lot, Need, PurchaseLine } from '#shared/model';
import { type Actor, type Sql } from '../../database/sql';

export function lowStockSettings(db: Sql) {
  return db.one<{ low_days: number }>('SELECT low_days FROM shop');
}
export function stockSummary(db: Sql) {
  return db.all<Ingredient>(`SELECT i.*,coalesce(p.on_order,0) on_order,coalesce(l.last_cost,0) last_cost FROM stock_summary i
 LEFT JOIN (SELECT x->>'ingredient_id' item,sum((x->>'quantity')::numeric) on_order
   FROM purchases, jsonb_array_elements(lines) x WHERE state='draft'
   AND ((x->>'expires_on') IS NULL OR (x->>'expires_on')::date>=current_date) GROUP BY 1) p ON p.item=i.id::text
 LEFT JOIN LATERAL (SELECT initial_cost/initial_qty last_cost FROM lots WHERE ingredient_id=i.id
   ORDER BY received_at DESC,id LIMIT 1) l ON TRUE ORDER BY active DESC,name`);
}
export function insertLot(db: Sql, line: PurchaseLine, purchaseId: string | undefined) {
  return db.one<{ id: string }>(
    'INSERT INTO lots(ingredient_id,purchase_id,expires_on,initial_qty,qty,initial_cost,cost) VALUES($1,$2,$3,$4,$4,$5,$5) RETURNING id',
    [line.ingredient_id, purchaseId, line.expires_on, line.quantity, line.cost],
  );
}
export function recordAddition(
  db: Sql,
  {
    line,
    lot,
    user,
    kind,
    note,
  }: {
    line: PurchaseLine;
    lot: { id: string };
    user: Actor;
    kind: 'purchase' | 'count' | 'opening';
    note: string;
  },
) {
  return db.run(
    'INSERT INTO stock_moves(ingredient_id,lot_id,actor_id,kind,qty,cost,note) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [line.ingredient_id, lot.id, user?.id, kind, line.quantity, line.cost, note],
  );
}
export function activeIngredient(db: Sql, ingredient_id: string) {
  return db.one<Ingredient>('SELECT name,unit,active FROM ingredients WHERE id=$1', [ingredient_id]);
}
export function lockLots(
  db: Sql,
  ingredient_id: string,
  kind: 'count' | 'sale' | 'waste',
  lotId: string | undefined,
) {
  return db.all<Lot>(
    `SELECT id,qty,cost FROM lots WHERE ingredient_id=$1 AND qty>0
   AND ($2::boolean OR expires_on IS NULL OR expires_on>=current_date)
   AND ($3::uuid IS NULL OR id=$3)
   ORDER BY expires_on NULLS LAST,received_at,id FOR UPDATE`,
    [ingredient_id, kind !== 'sale', lotId],
  );
}
export function consumeLot(db: Sql, lotId: string, take: number, cost: number) {
  return db.run('UPDATE lots SET qty=qty-$2,cost=cost-$3 WHERE id=$1', [lotId, take, cost]);
}
export function recordConsumption(
  db: Sql,
  {
    need,
    lot,
    orderId,
    user,
    kind,
    take,
    cost,
    note,
  }: {
    need: Need;
    lot: Lot;
    orderId: string | undefined;
    user: Actor;
    kind: 'count' | 'sale' | 'waste';
    take: number;
    cost: number;
    note: string;
  },
) {
  return db.run(
    'INSERT INTO stock_moves(ingredient_id,lot_id,order_id,actor_id,kind,qty,cost,note) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [need.ingredient_id, lot.id, orderId, user?.id, kind, -take, -cost, note],
  );
}
export function salesMovements(db: Sql, orderId: string | undefined) {
  return db.all<{ lot_id: string; ingredient_id: string; qty: number; cost: number }>(
    "SELECT * FROM stock_moves WHERE order_id=$1 AND kind='sale' ORDER BY lot_id",
    [orderId],
  );
}
export function restoreLot(
  db: Sql,
  m: { lot_id: string; ingredient_id: string; qty: number; cost: number },
) {
  return db.run('UPDATE lots SET qty=qty-$2,cost=cost-$3 WHERE id=$1', [m.lot_id, m.qty, m.cost]);
}
export function recordReturn(
  db: Sql,
  m: { lot_id: string; ingredient_id: string; qty: number; cost: number },
  orderId: string | undefined,
  userId: string | undefined,
  reason: string,
) {
  return db.run(
    "INSERT INTO stock_moves(ingredient_id,lot_id,order_id,actor_id,kind,qty,cost,note) VALUES ($1,$2,$3,$4,'return',$5,$6,$7)",
    [m.ingredient_id, m.lot_id, orderId, userId, -m.qty, -m.cost, reason],
  );
}
