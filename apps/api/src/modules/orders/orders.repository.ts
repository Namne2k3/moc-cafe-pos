import { managerRoles, tillRoles, type Order, type Shop, type Table, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { activeCondition } from './active-orders.repository';
import { type StoreBuyerDto, type ListOrdersDto } from './dto/orders.dto';

function selectFields(u: User) {
  if (managerRoles.includes(u.role)) return '*';
  return `id,number,reference,shift_id,source,service,table_id,table_name,created_by,creator,guest,note,items,subtotal,discount,
  promo_code,points_used,points_earned,total,state,payment,created_at,accepted_at,started_at,ready_at,served_at,paid_at,refunded_at,
  cancelled_at,reason,stock_returned,${tillRoles.includes(u.role) ? 'customer_id,customer_name,buyer,payments' : "'[]'::jsonb payments"}`;
}
@Injectable()
export class OrdersRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  list(user: User, q: ListOrdersDto) {
    const statuses = {
      all: 'TRUE',
      active: activeCondition,
      pending: "state='pending'",
      unpaid: "payment='unpaid' AND state NOT IN ('pending','cancelled')",
      paid: "payment='paid'",
      refunded: "payment='refunded'",
      cancelled: "state='cancelled' AND payment<>'refunded'",
      kitchen: "state IN ('queued','making','ready')",
      ready: "state='ready'",
    };
    const where =
      ' WHERE ' +
      statuses[q.status] +
      (tillRoles.includes(user.role) ? '' : ' AND ' + activeCondition) +
      `
    AND ($1::date IS NULL OR created_at>=$1::date) AND ($2::date IS NULL OR created_at<$2::date+1)
    AND ($3::uuid IS NULL OR table_id=$3)
    AND ($4='' OR number::text ILIKE '%'||$4||'%' OR guest ILIKE '%'||$4||'%' OR table_name ILIKE '%'||$4||'%'
    OR reference ILIKE '%'||$4||'%' ${tillRoles.includes(user.role) ? "OR customer_name ILIKE '%'||$4||'%'" : ''})`;
    const params = [q.start, q.end, q.table_id, q.q.replace(/^#/, '')];
    return this.db.tx(
      async (db) => {
        const count = await db.one<{ total: number }>(
          'SELECT count(*) total FROM order_details' + where,
          params,
        );
        const sort = q.status === 'kitchen' ? 'accepted_at,number' : 'created_at DESC,number DESC';
        const orders = await db.all<Order>(
          'SELECT ' +
            selectFields(user) +
            ' FROM order_details' +
            where +
            ' ORDER BY ' +
            sort +
            ' LIMIT $5 OFFSET $6',
          [...params, q.limit, q.offset],
        );
        return { orders, total: count.total };
      },
      { read: true },
    );
  }
  detail(user: User, pk: string) {
    return this.db.one<Order>(
      'SELECT ' +
        selectFields(user) +
        ' FROM order_details WHERE id=$1' +
        (tillRoles.includes(user.role) ? '' : ' AND ' + activeCondition),
      [pk],
    );
  }
  shop() {
    return this.db.one<Shop>('SELECT * FROM shop');
  }
  updateBuyer(db: Sql, pk: string, buyer: StoreBuyerDto['buyer']) {
    return db.run('UPDATE orders SET buyer=$2 WHERE id=$1', [pk, buyer]);
  }
  activeTable(db: Sql, table_id: string) {
    return db.one<Table>('SELECT * FROM cafe_tables WHERE id=$1 AND active', [table_id]);
  }
  move(db: Sql, pk: string, t: Table) {
    return db.run("UPDATE orders SET service='table',table_id=$2, table_name=$3 WHERE id=$1", [
      pk,
      t.id,
      t.name,
    ]);
  }
}
