import {
  type Line,
  type Need,
  type Order,
  type Product,
  type Promotion,
  type Shop,
  type Table,
  type User,
} from '#shared/model';

import { type Actor, type Sql } from '../../database/sql';
import { activeCondition } from './active-orders.repository';
import type { CreateOrderDto as Input } from './dto/orders.dto';
export type Stored = Order & { needs: Need[]; promo_id: string | null; tracking: string };
export function lockOrder(db: Sql, pk: string) {
  return db.one<Stored>('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [pk], 'Đơn không tồn tại.');
}
export function changePoints(db: Sql, customer: string, delta: number) {
  return db.run('UPDATE customers SET points=points+$2 WHERE id=$1', [customer, delta]);
}
export function addPointEntry(db: Sql, customer: string, order: string, delta: number, reason: string) {
  return db.run('INSERT INTO point_entries(customer_id,order_id,delta,reason) VALUES($1,$2,$3,$4)', [
    customer,
    order,
    delta,
    reason,
  ]);
}
export function shop(db: Sql) {
  return db.one<Shop>('SELECT * FROM shop');
}
export function tableByToken(db: Sql, tableToken: string) {
  return db.one<Table>(
    'SELECT * FROM cafe_tables WHERE token=$1 AND active',
    [tableToken],
    'Mã bàn đã thay đổi.',
  );
}
export function openQrOrders(db: Sql, tableId: string) {
  return db.one<{ n: number }>(
    "SELECT count(*) n FROM orders WHERE table_id=$1 AND source='qr' AND " + activeCondition,
    [tableId],
  );
}
export function activeTable(db: Sql, table_id: string) {
  return db.one<Table>(
    'SELECT * FROM cafe_tables WHERE id=$1 AND active',
    [table_id],
    'Bàn đã ngưng phục vụ.',
  );
}
export function pricedMenu(db: Sql, items: Input['items']) {
  return db.all<Product>('SELECT * FROM priced_menu WHERE id=ANY($1::uuid[])', [
    items.map((i) => i.product_id),
  ]);
}
export function promotion(db: Sql, promo_code: string) {
  return db.one<Promotion>(
    'SELECT * FROM promotions WHERE code=$1 AND active AND current_date BETWEEN starts_on AND ends_on FOR UPDATE',
    [promo_code],
    'Mã ưu đãi không hợp lệ hoặc đã hết hạn.',
  );
}
export function redeemPromo(db: Sql, promoId: string) {
  return db.run('UPDATE promotions SET uses=uses+1 WHERE id=$1', [promoId]);
}
export function lockPoints(db: Sql, customer_id: string) {
  return db.one<{ points: number }>('SELECT points FROM customers WHERE id=$1 FOR UPDATE', [
    customer_id,
  ]);
}
export function insertOrder(
  db: Sql,
  {
    reference,
    shift,
    tableToken,
    input,
    table,
    user,
    items,
    needs,
    subtotal,
    promo,
    discount,
    total,
    pending,
  }: {
    reference: string;
    shift: string;
    tableToken: string | undefined;
    input: Input;
    table: Table | undefined;
    user: User | null;
    items: Line[];
    needs: Need[];
    subtotal: number;
    promo: Promotion | undefined;
    discount: number;
    total: number;
    pending: boolean;
  },
) {
  return db.save('orders', undefined, {
    reference,
    shift_id: shift,
    source: tableToken ? 'qr' : 'pos',
    service: input.service,
    table_id: table?.id,
    table_name: table?.name || '',
    created_by: user?.id,
    customer_id: input.customer_id,
    guest: input.guest,
    note: input.note,
    items: JSON.stringify(items),
    needs: JSON.stringify(needs),
    subtotal,
    promo_id: promo?.id,
    promo_code: input.promo_code,
    discount,
    points_used: input.points_used,
    total,
    state: pending ? 'pending' : 'queued',
    buyer: input.buyer,
  });
}
export function available(db: Sql, need: Need) {
  return db.first('SELECT id FROM stock_summary WHERE id=$1 AND active AND available>=$2', [
    need.ingredient_id,
    need.quantity,
  ]);
}
export function queue(db: Sql, orderId: string, cost: number) {
  return db.run("UPDATE orders SET state='queued',accepted_at=now(),cost=$2 WHERE id=$1", [
    orderId,
    cost,
  ]);
}
export function advance(db: Sql, pk: string, state: 'making' | 'ready' | 'served') {
  const column = { making: 'started_at', ready: 'ready_at', served: 'served_at' }[state];
  return db.run('UPDATE orders SET state=$2,' + column + '=now() WHERE id=$1', [pk, state]);
}
export function cancelKitchen(db: Sql, pk: string) {
  return db.run(
    "UPDATE jobs SET state='cancelled',error='Đơn đã phục vụ.' WHERE order_id=$1 AND kind='kitchen' AND state IN ('pending','held','failed')",
    [pk],
  );
}
export function addPayment(
  db: Sql,
  {
    o,
    shift,
    user,
    method,
    amount,
    tendered,
    externalId,
  }: {
    o: Stored;
    shift: string;
    user: Actor;
    method: string;
    amount: number;
    tendered: number | undefined;
    externalId: string | undefined;
  },
) {
  return db.run(
    'INSERT INTO payments(order_id,shift_id,actor_id,method,amount,tendered,external_id) VALUES($1,$2,$3,$4,$5,$6,$7)',
    [o.id, shift, user?.id, method, amount, tendered, externalId],
  );
}
export function settle(db: Sql, orderId: string, earned: number, buyerInfo: Input['buyer'] | undefined) {
  return db.run(
    "UPDATE orders SET payment='paid',paid_at=now(),points_earned=$2,buyer=CASE WHEN $4 THEN $3 ELSE buyer END WHERE id=$1",
    [orderId, earned, buyerInfo, buyerInfo !== undefined],
  );
}
export function reversePayments(db: Sql, pk: string, shift: string, userId: string) {
  return db.run(
    `INSERT INTO payments(order_id,shift_id,actor_id,method,amount)
    SELECT order_id,$2,$3,method,-amount FROM payments WHERE order_id=$1 AND amount>0`,
    [pk, shift, userId],
  );
}
export function cancel(db: Sql, pk: string, reason: string, restore: boolean, refund: boolean) {
  return db.run(
    `UPDATE orders SET state='cancelled',cancelled_at=now(),reason=$2,stock_returned=$3,
  payment=CASE WHEN $4 THEN 'refunded' ELSE payment END,refunded_at=CASE WHEN $4 THEN now() ELSE NULL END WHERE id=$1`,
    [pk, reason, restore, refund],
  );
}
export function cancelPendingJobs(db: Sql, pk: string) {
  return db.run(
    "UPDATE jobs SET state='cancelled',error='Đơn đã hủy hoặc hoàn tiền.' WHERE order_id=$1 AND kind IN ('kitchen','receipt') AND state IN ('pending','held','failed')",
    [pk],
  );
}
export function releasePromo(db: Sql, promo_id: string) {
  return db.run('UPDATE promotions SET uses=uses-1 WHERE id=$1', [promo_id]);
}
