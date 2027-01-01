import type { Shop } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import { type Sql } from '../../database/sql';
import { activeCondition } from '../orders/active-orders.repository';
import type { BookingRequestDto } from './dto/booking.dto';
type AvailableSlot = { time: string; starts_at: string; ends_at: string; table_id: string };

@Injectable()
export class BookingRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  shop(db: Sql) {
    return db.one<Shop>(
      'SELECT name,address,phone,booking_enabled,booking_open,booking_close,booking_duration FROM shop',
    );
  }
  availableSlots(db: Sql, on: string, s: Shop, count: number) {
    return db.all<AvailableSlot>(
      `
 WITH windows AS (
  SELECT $1::date::timestamptz+make_interval(mins=>m) starts_at,
    $1::date::timestamptz+make_interval(mins=>m+$4::int) ends_at
   FROM generate_series($2::int,$3::int-$4::int,30) m
 )
 SELECT to_char(w.starts_at,'HH24:MI') time, w.starts_at,w.ends_at,t.id table_id FROM windows w
 CROSS JOIN LATERAL (
   SELECT c.id FROM cafe_tables c WHERE c.active AND c.seats>=$5
    AND NOT EXISTS (SELECT 1 FROM reservations r WHERE r.table_id=c.id AND r.state IN ('booked','arrived')
       AND r.starts_at<w.ends_at AND r.ends_at>w.starts_at)
    AND (w.starts_at>=now()+make_interval(mins=>$4::int) OR NOT EXISTS(
       SELECT 1 FROM orders WHERE table_id=c.id AND ${activeCondition}))
   ORDER BY c.seats,c.area,c.name LIMIT 1
 ) t
 WHERE w.starts_at>=now()+interval '30 minutes' ORDER BY w.starts_at`,
      [on, s.booking_open, s.booking_close, s.booking_duration, count],
    );
  }
  overlappingReservation(db: Sql, phone: string, slot: AvailableSlot) {
    return db.first(
      `SELECT 1 FROM reservations WHERE phone=$1 AND state IN ('booked','arrived') AND starts_at<$2 AND ends_at>$3`,
      [phone, slot.ends_at, slot.starts_at],
    );
  }
  createReservation(db: Sql, input: BookingRequestDto, slot: AvailableSlot, token: string) {
    return db.save('reservations', undefined, {
      name: input.name,
      phone: input.phone,
      note: input.note,
      guests: input.guests,
      table_id: slot.table_id,
      starts_at: slot.starts_at,
      ends_at: slot.ends_at,
      online: true,
      guest_token: token,
    });
  }
  details(token: string) {
    return this.db.one(
      `SELECT s.name,s.address,s.phone,r.starts_at,r.ends_at,r.guests,r.state,r.starts_at>now() AND r.state='booked' AS cancellable
   FROM reservations r CROSS JOIN shop s WHERE r.guest_token=$1 AND r.ends_at>now()-interval '48 hours'`,
      [token],
      'Liên kết đặt bàn không còn hiệu lực.',
    );
  }
  cancel(db: Sql, token: string) {
    return db.one<{ id: string }>(
      `UPDATE reservations SET state='cancelled'
     WHERE guest_token=$1 AND state='booked' AND starts_at>now() RETURNING id`,
      [token],
      'Không thể hủy lịch này. Vui lòng liên hệ quán.',
    );
  }
}
