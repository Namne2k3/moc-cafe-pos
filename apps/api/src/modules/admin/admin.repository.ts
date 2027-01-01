import { type Context, type ServiceRequest, type Shift, type Shop } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { activeCondition } from '../orders/active-orders.repository';
import { type AuditLogDto, type ListJobsDto } from './dto/admin.dto';

@Injectable()
export class AdminRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  shop() {
    return this.db.one<Shop>(
      'SELECT name,address,phone,tax_code,footer,booking_enabled,booking_open,booking_close,booking_duration,earn_every,point_value,qr_mode,bank_bin,bank_account,bank_owner,low_days,auto_restock,print_kitchen,print_receipt,invoice_enabled FROM shop',
    );
  }
  currentShift(till: boolean) {
    return this.db.first<Shift>(
      'SELECT ' + (till ? '*' : 'id,opener,opened_at') + ' FROM shift_summary WHERE closed_at IS NULL',
    );
  }
  currentClock(userId: string) {
    return this.db.first<{ clock_in: string }>(
      'SELECT clock_in FROM attendance WHERE staff_id=$1 AND clock_out IS NULL',
      [userId],
    );
  }
  orderCounts() {
    return this.db.one<Pick<Context, 'active_orders' | 'pending' | 'kitchen'>>(
      `SELECT count(*) active_orders,count(*) FILTER(WHERE state='pending') pending,count(*) FILTER(WHERE state IN ('queued','making','ready')) kitchen FROM orders WHERE ` +
        activeCondition,
    );
  }
  pendingTasks(shiftId: string | undefined) {
    return this.db.one<{ tasks: number }>(
      'SELECT count(*) tasks FROM routines r WHERE active AND NOT EXISTS(SELECT 1 FROM routine_checks WHERE routine_id=r.id AND shift_id=$1)',
      [shiftId],
    );
  }
  serviceRequests() {
    return this.db
      .all<ServiceRequest>(`SELECT r.id,r.kind,r.created_at,o.id order_id,o.number,o.table_id,o.table_name
      FROM service_requests r JOIN orders o ON o.id=r.order_id
      WHERE r.resolved_at IS NULL ORDER BY r.created_at,r.id`);
  }
  alerts() {
    return this.db.one(`SELECT (SELECT count(*) FROM jobs WHERE state IN ('held','failed')) failed,
   (SELECT count(*) FROM bank_events WHERE state='unmatched') unmatched,
   (SELECT count(*) FROM bills WHERE paid_at IS NULL AND due_on<=current_date)+
    (SELECT count(*) FROM purchases WHERE state='received' AND paid_at IS NULL AND due_on<=current_date) due,
   (SELECT last_success FROM maintenance WHERE name='backup') last_backup,
   (SELECT last_error FROM maintenance WHERE name='backup') backup_error`);
  }
  settings(db: Sql) {
    return db.one<Record<string, unknown>>('SELECT * FROM shop');
  }
  updateSettings(db: Sql, entries: [string, string | number | boolean][]) {
    return db.run(
      'UPDATE shop SET ' + entries.map(([k], i) => k + '=$' + (i + 1)).join(','),
      entries.map(([, v]) => v),
    );
  }
  deliveryJobs(q: ListJobsDto) {
    return this.db.all(
      `SELECT j.id,j.kind,j.order_id,j.state,j.attempts,j.checks,j.tracking IS NOT NULL AS tracking_active,j.error,j.remote_id,j.lookup_url,j.created_at,j.completed_at,o.number FROM jobs j JOIN orders o ON o.id=j.order_id
   WHERE ($1::boolean IS FALSE OR j.state IN ('held','failed')) ORDER BY j.created_at DESC LIMIT 100 OFFSET $2`,
      [q.error === 'yes', q.offset],
    );
  }
  auditLog(a: AuditLogDto) {
    return this.db.all(
      `SELECT * FROM audit WHERE ($1::bigint IS NULL OR id<$1) AND (actor_name ILIKE '%'||$2||'%' OR action ILIKE '%'||$2||'%' OR entity ILIKE '%'||$2||'%') ORDER BY id DESC LIMIT 100`,
      [a.before, a.q],
    );
  }
}
