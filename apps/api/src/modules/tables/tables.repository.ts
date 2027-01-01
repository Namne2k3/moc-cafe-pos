import type { Reservation, Table } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import {
  type ListTablesDto,
  type ReservationStatusDto,
  type ReserveTableDto,
  type SaveTableDto,
} from './dto/tables.dto';

@Injectable()
export class TablesRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  resolveRequest(db: Sql, pk: string, userId: string) {
    return db.one<{ order_id: string; kind: string }>(
      'UPDATE service_requests SET resolved_at=now(),resolved_by=$2 WHERE id=$1 AND resolved_at IS NULL RETURNING order_id,kind',
      [pk, userId],
      'Yêu cầu đã được xử lý.',
    );
  }
  hasActiveOrders(db: Sql, pk: string) {
    return db.first(
      `SELECT id FROM orders WHERE table_id=$1 AND state<>'cancelled' AND (state<>'served' OR payment='unpaid')
        UNION ALL SELECT id FROM reservations WHERE table_id=$1 AND state IN ('booked','arrived') AND ends_at>now() LIMIT 1`,
      [pk],
    );
  }
  scheduledBookings(db: Sql, pk: string, seats: number) {
    return db.first(
      "SELECT id FROM reservations WHERE table_id=$1 AND state IN ('booked','arrived') AND ends_at>now() AND guests>$2",
      [pk, seats],
    );
  }
  saveTable(db: Sql, pk: string | undefined, data: Omit<SaveTableDto, 'id'>) {
    return db.save('cafe_tables', pk, data);
  }
  rotateToken(db: Sql, pk: string) {
    return db.one<Table>(
      'UPDATE cafe_tables SET token=gen_random_uuid() WHERE id=$1 RETURNING name,token',
      [pk],
    );
  }
  reservations(q: ListTablesDto) {
    return this.db.all(
      `SELECT r.id,r.table_id,r.name,r.phone,r.guests,r.starts_at,r.ends_at,r.note,r.state,r.online,t.name table_name FROM reservations r JOIN cafe_tables t ON t.id=r.table_id
    WHERE (r.ends_at>=coalesce($1::date,current_date-1) AND r.starts_at<coalesce($2::date+1,current_date+90))
    OR ($1::date IS NULL AND r.state IN ('booked','arrived')) ORDER BY starts_at`,
      [q.start, q.end],
    );
  }
  scheduledReservation(db: Sql, pk: string) {
    return db.one(
      "SELECT id FROM reservations WHERE id=$1 AND state='booked'",
      [pk],
      'Lịch đặt đã được xử lý.',
    );
  }
  activeTable(db: Sql, table_id: string) {
    return db.one<Table>('SELECT * FROM cafe_tables WHERE id=$1 AND active', [table_id]);
  }
  overlapping(db: Sql, r: Omit<ReserveTableDto, 'id'>, pk: string | undefined) {
    return db.first(
      `SELECT id FROM reservations WHERE table_id=$1 AND state IN ('booked','arrived')
   AND id IS DISTINCT FROM $2 AND starts_at<$3 AND ends_at>$4 LIMIT 1`,
      [r.table_id, pk, r.ends_at, r.starts_at],
    );
  }
  saveReservation(db: Sql, pk: string | undefined, r: Omit<ReserveTableDto, 'id'>, userId: string) {
    return db.save('reservations', pk, { ...r, created_by: userId });
  }
  reservation(db: Sql, pk: string) {
    return db.one<Reservation>('SELECT * FROM reservations WHERE id=$1', [pk]);
  }
  seatedGuests(db: Sql, table_id: string) {
    return db.first("SELECT id FROM reservations WHERE table_id=$1 AND state='arrived'", [table_id]);
  }
  updateStatus(db: Sql, pk: string, state: ReservationStatusDto['state']) {
    return db.run('UPDATE reservations SET state=$2 WHERE id=$1', [pk, state]);
  }
}
