import type { User } from '#shared/model';
import { type Sql } from '../../database/sql';
import type { PayrollDto } from './dto/team.dto';

export function staff(db: Sql, staff_id: string) {
  return db.one<{ name: string }>('SELECT name FROM staff WHERE id=$1', [staff_id]);
}
export function unpaidAttendance(db: Sql, a: PayrollDto) {
  return db.all<{ id: string; clock_out: string | null; minutes: number; wages: number }>(
    `
   SELECT id,clock_out,round(extract(epoch FROM clock_out-clock_in)/60) minutes,
    round(hourly_rate*extract(epoch FROM clock_out-clock_in)/3600) wages
   FROM attendance WHERE staff_id=$1 AND clock_in>=$2::date AND clock_in<$3::date+1 AND payout_id IS NULL
   ORDER BY clock_in FOR UPDATE`,
    [a.staff_id, a.range.start, a.range.end],
  );
}
export function insertPayout(
  db: Sql,
  {
    a,
    staff,
    minutes,
    wages,
    total,
    entry_id,
    user,
  }: {
    a: PayrollDto;
    staff: { name: string };
    minutes: number;
    wages: number;
    total: number;
    entry_id: string;
    user: User;
  },
) {
  return db.save('payouts', undefined, {
    staff_id: a.staff_id,
    staff_name: staff.name,
    minutes,
    wages,
    adjustment: a.adjustment,
    period_start: a.range.start,
    period_end: a.range.end,
    note: a.note,
    total,
    entry_id,
    created_by: user.id,
  });
}
export function markPaid(db: Sql, attendance_ids: string[], payout: string) {
  return db.run('UPDATE attendance SET payout_id=$2 WHERE id=ANY($1::uuid[]) AND payout_id IS NULL', [
    attendance_ids,
    payout,
  ]);
}
