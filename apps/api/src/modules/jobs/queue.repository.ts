import type { Job, Order, Shop } from '#shared/model';
import { type Sql } from '../../database/sql';
import type { Ticket } from '../../infrastructure/receipts/ticket';

export function shop(db: Sql) {
  return db.one<Shop>('SELECT * FROM shop');
}
export function parentDestination(db: Sql, orderId: string) {
  return db.first<{ destination: string | null }>(
    "SELECT destination FROM jobs WHERE order_id=$1 AND kind='invoice'",
    [orderId],
  );
}
export function order(db: Sql, orderId: string) {
  return db.one<Order>('SELECT * FROM order_details WHERE id=$1', [orderId]);
}
export function insertJob(
  db: Sql,
  {
    kind,
    orderId,
    payload,
    target,
    parent,
  }: {
    kind: Job['kind'];
    orderId: string;
    payload: Ticket;
    target: { available: boolean; destination: string };
    parent: { destination: string | null } | undefined;
  },
) {
  return db.run(
    'INSERT INTO jobs(kind,order_id,payload,state,destination) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
    [
      kind,
      orderId,
      payload,
      target.available ? 'pending' : 'held',
      parent?.destination ?? (target.available ? target.destination : null),
    ],
  );
}
export function lockFailedJob(db: Sql, id: string) {
  return db.one<Job & { destination: string | null; order_id: string; tracking: string | null }>(
    "SELECT * FROM jobs WHERE id=$1 AND state IN ('failed','held') FOR UPDATE",
    [id],
    'Tác vụ đã được xử lý hoặc đang gửi.',
  );
}
export function originalInvoice(db: Sql, order_id: string) {
  return db.one<{ state: string; destination: string | null }>(
    "SELECT state,destination FROM jobs WHERE order_id=$1 AND kind='invoice'",
    [order_id],
  );
}
export function retry(db: Sql, id: string, destination: string) {
  return db.run(
    "UPDATE jobs SET state='pending',attempts=0,checks=0,next_at=now(),error='',destination=$2 WHERE id=$1",
    [id, destination],
  );
}
