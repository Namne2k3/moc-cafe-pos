import { type GuestTicket, type Order, type Shop, type Table } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';

@Injectable()
export class GuestRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  tableByToken(token: string) {
    return this.db.one<Table>(
      'SELECT name FROM cafe_tables WHERE token=$1 AND active',
      [token],
      'Mã bàn đã hết hiệu lực. Vui lòng hỏi nhân viên.',
    );
  }
  publicShop() {
    return this.db.one<Shop>('SELECT name,address,qr_mode FROM shop');
  }
  activeOrder(db: Sql, token: string) {
    return db.one<Pick<Order, 'id' | 'number' | 'payment'>>(
      'SELECT id,number,payment FROM guest_service_orders WHERE tracking=$1',
      [token],
      'Đơn chưa được duyệt, đã kết thúc hoặc quán đang ngừng nhận yêu cầu.',
    );
  }
  recentRequest(db: Sql, orderId: string, kind: 'help' | 'bill') {
    return db.first<{ open: boolean }>(
      "SELECT resolved_at IS NULL AS open FROM service_requests WHERE order_id=$1 AND kind=$2 AND (resolved_at IS NULL OR resolved_at>now()-interval '30 seconds') ORDER BY created_at DESC LIMIT 1",
      [orderId, kind],
    );
  }
  createRequest(db: Sql, orderId: string, kind: 'help' | 'bill') {
    return db.run('INSERT INTO service_requests(order_id,kind) VALUES($1,$2)', [orderId, kind]);
  }
  ticket(token: string) {
    return this.db.one<GuestTicket>(
      `SELECT number,state,payment,total,items,created_at,reference,note,table_name,
    EXISTS(SELECT 1 FROM guest_service_orders g WHERE g.id=o.id) can_request,
    ARRAY(SELECT r.kind FROM service_requests r WHERE r.order_id=o.id AND resolved_at IS NULL) waiting
   FROM orders o WHERE tracking=$1 AND created_at>now()-interval '48 hours'`,
      [token],
      'Liên kết theo dõi đã hết hạn.',
    );
  }
  paymentInfo() {
    return this.db.one<Shop>('SELECT name,bank_bin,bank_account,bank_owner FROM shop');
  }
}
