import { nextOrderState } from '#shared/order-state';
import { discountFor, quote, requireRule } from '#shared/domain';
import {
  managerRoles,
  tillRoles,
  type Payment,
  type Promotion,
  type Table,
  type User,
} from '#shared/model';
import { randomBytes } from 'node:crypto';
import { type Actor, type Sql } from '../../database/sql';
import { openShift } from '../finance/drawer';
import { undoSale, useStock } from '../inventory/stock';
import { enqueue } from '../jobs/queue';
import type { CreateOrderDto as Input } from './dto/orders.dto';
import * as repository from './order-workflow.repository';

import type { Stored } from './order-workflow.repository';

export const getLocked = (db: Sql, pk: string) => repository.lockOrder(db, pk);
async function points(db: Sql, customer: string, order: string, delta: number, reason: string) {
  if (!delta) return;
  await repository.changePoints(db, customer, delta);
  await repository.addPointEntry(db, customer, order, delta, reason);
}

export async function createOrder(db: Sql, user: User | null, input: Input, tableToken?: string) {
  const shop = await repository.shop(db);
  const shift = await openShift(db);
  let table: Table | undefined;
  if (tableToken) {
    requireRule(shop.qr_mode !== 'off', 'Quán đang tạm ngừng gọi món qua QR.');
    table = await repository.tableByToken(db, tableToken);
    requireRule(
      input.items.reduce((total, i) => total + i.qty, 0) <= 20,
      'Mỗi lần gọi tại bàn tối đa 20 phần.',
    );
    const count = await repository.openQrOrders(db, table.id);
    requireRule(count.n < 5, 'Bàn đã có nhiều đơn. Vui lòng liên hệ nhân viên.');
  } else if (input.service === 'table') {
    requireRule(input.table_id, 'Hãy chọn bàn phục vụ.');
    table = await repository.activeTable(db, input.table_id);
  } else requireRule(!input.table_id, 'Loại đơn không dùng bàn.');
  if (user && !tillRoles.includes(user.role))
    requireRule(
      !input.customer_id && !input.checkout && !input.promo_code && !input.points_used && !input.buyer,
      'Cần quyền thu ngân để áp dụng ưu đãi hoặc thu tiền.',
    );
  const products = await repository.pricedMenu(db, input.items);
  const { items, subtotal, needs } = quote(products, input.items);
  let discount = 0,
    promo: Promotion | undefined;
  if (input.promo_code) {
    promo = await repository.promotion(db, input.promo_code);
    requireRule(!promo.quota || promo.uses < promo.quota, 'Đã hết lượt ưu đãi.');
    requireRule(subtotal >= promo.min_total, 'Chưa đủ giá trị tối thiểu của mã ưu đãi.');
    discount = discountFor(promo, subtotal);
    await repository.redeemPromo(db, promo.id);
  }
  if (input.customer_id) {
    const c = await repository.lockPoints(db, input.customer_id);
    if (input.points_used) {
      requireRule(
        shop.point_value > 0 && input.points_used <= c.points,
        'Không đủ điểm hoặc tính năng đổi điểm đã tắt.',
      );
      discount += input.points_used * shop.point_value;
    }
  } else requireRule(!input.points_used, 'Chọn thành viên để đổi điểm.');
  const total = subtotal - discount;
  requireRule(total >= 0, 'Số điểm đổi vượt quá số tiền phải trả.');
  requireRule(
    total === input.expected_total,
    'Giá hoặc ưu đãi vừa thay đổi. Kiểm tra lại tổng tiền trước khi xác nhận.',
  );
  const pending = !!tableToken && shop.qr_mode === 'review';
  const reference = 'MC' + randomBytes(6).toString('hex').toUpperCase();
  const pk = await repository.insertOrder(db, {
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
  });
  const order = await getLocked(db, pk);
  if (input.customer_id && input.points_used)
    await points(db, input.customer_id, pk, -input.points_used, 'Đổi điểm');
  if (!pending) await accept(db, user, order);
  else {
    for (const need of needs) {
      const row = await repository.available(db, need);
      requireRule(row, 'Có món đã hết nguyên liệu. Hãy chọn món khác.');
    }
  }
  await db.audit(user, tableToken ? 'Khách gọi món qua QR' : 'Tạo đơn', order.number, {
    total,
    table: table?.name,
  });
  if (input.checkout) await settle(db, user, [pk], input.checkout);
  return { id: pk, number: order.number, tracking: order.tracking };
}

async function accept(db: Sql, user: Actor, o: Stored) {
  const cost = await useStock(db, user, o.needs, 'sale', 'Đơn #' + o.number, o.id);
  await repository.queue(db, o.id, cost);
  await enqueue(db, o.id, 'kitchen');
}

export async function advance(
  db: Sql,
  user: User,
  pk: string,
  state: 'queued' | 'making' | 'ready' | 'served',
) {
  const o = await getLocked(db, pk);
  requireRule(nextOrderState[o.state] === state, 'Đơn đã thay đổi trạng thái. Vui lòng tải lại.');
  if (user.role === 'server')
    requireRule(state === 'served' || state === 'queued', 'Chỉ quầy pha chế được cập nhật bước này.');
  if (user.role === 'barista') requireRule(state !== 'queued', 'Cần thu ngân hoặc phục vụ duyệt đơn.');
  if (state === 'queued') await accept(db, user, o);
  else {
    await repository.advance(db, pk, state);
    if (state === 'served') await repository.cancelKitchen(db, pk);
  }
  await db.audit(user, 'Cập nhật pha chế', o.number, { from: o.state, to: state });
}

export async function settle(
  db: Sql,
  user: Actor,
  ids: string[],
  tenders: Payment[],
  externalId?: string,
  buyerInfo?: Input['buyer'],
  note = '',
) {
  requireRule(new Set(ids).size === ids.length, 'Danh sách thanh toán bị trùng.');
  const shift = await openShift(db);
  const orders: Stored[] = [];
  for (const pk of ids) {
    const o = await getLocked(db, pk);
    requireRule(
      o.shift_id === shift && o.payment === 'unpaid' && o.state !== 'pending' && o.state !== 'cancelled',
      'Đơn #' + o.number + ' đã thanh toán hoặc chưa thể thu tiền.',
    );
    orders.push(o);
  }
  if (orders.length > 1)
    requireRule(
      orders[0].table_id && orders.every((o) => o.table_id === orders[0].table_id),
      'Chỉ gộp thanh toán các đơn cùng bàn.',
    );
  const due = orders.reduce((s, o) => s + o.total, 0);
  requireRule(due === tenders.reduce((s, p) => s + p.amount, 0), 'Tiền thu chưa khớp với tổng đơn.');
  requireRule(
    new Set(tenders.map((p) => p.method)).size === tenders.length,
    'Phương thức thanh toán bị lặp.',
  );
  requireRule(
    tenders.every((p) => p.amount > 0 || (due === 0 && tenders.length === 1 && p.method === 'cash')),
    'Khoản thanh toán phải lớn hơn 0.',
  );
  const allocations = tenders.map((p) => {
    if (p.method === 'cash')
      requireRule(p.tendered == null || p.tendered >= p.amount, 'Tiền khách đưa chưa đủ.');
    else requireRule(p.tendered == null, 'Tiền khách đưa chỉ dùng cho tiền mặt.');
    return { ...p, remaining: p.amount };
  });
  const shop = await repository.shop(db);
  for (const o of orders) {
    let left = o.total;
    const pay = async (method: string, amount: number, tendered?: number) =>
      repository.addPayment(db, { o, shift, user, method, amount, tendered, externalId });
    if (!left) await pay('cash', 0, 0);
    for (const part of allocations) {
      const applied = Math.min(left, part.remaining);
      if (!applied) continue;
      part.remaining -= applied;
      left -= applied;
      const change = part.remaining === 0 && part.tendered != null ? part.tendered - part.amount : 0;
      await pay(part.method, applied, part.method === 'cash' ? applied + change : undefined);
    }
    const earned = o.customer_id ? Math.floor(o.total / shop.earn_every) : 0;
    await repository.settle(db, o.id, earned, buyerInfo);
    if (earned && o.customer_id) await points(db, o.customer_id, o.id, earned, 'Tích điểm');
    await enqueue(db, o.id, 'receipt');
    await enqueue(db, o.id, 'invoice');
    await db.audit(user, externalId ? 'Tự động xác nhận chuyển khoản' : 'Thu tiền', o.number, {
      total: o.total,
      externalId,
      note,
    });
  }
}

export async function cancel(db: Sql, user: User, pk: string, refund: boolean, reason: string) {
  const o = await getLocked(db, pk);
  requireRule(o.state !== 'cancelled', 'Đơn đã hủy hoặc hoàn.');
  requireRule(
    refund ? o.payment === 'paid' : o.payment === 'unpaid',
    refund ? 'Chỉ hoàn đơn đã thu tiền.' : 'Đơn đã thu tiền phải dùng chức năng hoàn tiền.',
  );
  if (!managerRoles.includes(user.role))
    requireRule(
      !refund && (o.state === 'pending' || (o.state === 'queued' && user.role === 'cashier')),
      'Cần quản lý xác nhận hủy đơn đã pha hoặc hoàn tiền.',
    );
  const restore = o.state === 'queued';
  if (restore) await undoSale(db, user, o.id, reason);
  if (refund) {
    const shift = await openShift(db);
    await repository.reversePayments(db, pk, shift, user.id);
  }
  await repository.cancel(db, pk, reason, restore, refund);
  await repository.cancelPendingJobs(db, pk);
  if (o.promo_id) await repository.releasePromo(db, o.promo_id);
  if (o.customer_id)
    await points(
      db,
      o.customer_id,
      o.id,
      o.points_used - o.points_earned,
      refund ? 'Hoàn đơn' : 'Hủy đơn',
    );
  if (refund) await enqueue(db, o.id, 'credit');
  await db.audit(user, refund ? 'Hoàn tiền' : 'Hủy đơn', o.number, {
    total: o.total,
    reason,
    returned: restore,
  });
}
