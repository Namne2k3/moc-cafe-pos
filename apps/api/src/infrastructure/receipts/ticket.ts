import { optionName } from '#shared/domain';
import type { Order, Shop } from '#shared/model';

// Snapshot at acceptance or payment. Never read today's menu to reprice a ticket.
export function makeTicket(shop: Shop, o: Order, kitchen: boolean) {
  const store = {
    name: shop.name,
    address: shop.address,
    tax_code: shop.tax_code,
    phone: shop.phone,
    footer: shop.footer,
  };
  const common = {
    id: o.id,
    number: o.number,
    service: o.service,
    table_name: o.table_name,
    note: o.note,
    created_at: o.created_at,
    state: o.state,
    items: o.items.map(({ name, price, variant, extras, qty, note }) => ({
      name,
      price,
      variant: optionName({ variant, extras }),
      qty,
      note,
    })),
  };
  const ticket = kitchen
    ? common
    : {
        ...common,
        reference: o.reference,
        subtotal: o.subtotal,
        discount: o.discount,
        total: o.total,
        currency: 'VND',
        paid_at: o.paid_at,
        points_earned: o.points_earned,
        refunded_at: o.refunded_at,
        reason: o.reason,
        buyer: o.buyer,
        payments: o.payments.map(({ amount, method, tendered }) => ({ amount, method, tendered })),
      };
  return { store, ticket };
}

export type Ticket = ReturnType<typeof makeTicket>;

export type Receipt = Extract<Ticket['ticket'], { total: number }>;

export function receiptOf(snapshot: Ticket): Receipt {
  if (!('total' in snapshot.ticket)) throw Error('Phiếu không có thông tin thanh toán.');
  return snapshot.ticket;
}
