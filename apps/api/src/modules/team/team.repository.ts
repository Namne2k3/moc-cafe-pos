import { type Staff } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import {
  type CorrectAttendanceDto,
  type SaveStaffDto,
  type ScheduleDto,
  type TeamPeriodDto,
} from './dto/team.dto';

@Injectable()
export class TeamRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  async scheduleAndPayroll(query: TeamPeriodDto, staffId: string | null) {
    const { start, end } = query;
    const params = [start, end, staffId];
    return {
      staff: await this.db.all(
        'SELECT id,name,username,role,hourly_rate,active,must_change,(email IS NOT NULL AND email_verified_at IS NULL) pending FROM staff WHERE $1::uuid IS NULL OR id=$1 ORDER BY active DESC,name',
        [params[2]],
      ),
      schedules: await this.db.all(
        `SELECT a.*,s.name FROM schedules a JOIN staff s ON s.id=a.staff_id WHERE ends_at>$1::date AND starts_at<$2::date+1
     AND ($3::uuid IS NULL OR staff_id=$3) AND NOT cancelled ORDER BY starts_at`,
        params,
      ),
      payouts: await this.db.all(
        `SELECT p.*,e.method,s.name actor,
     (SELECT count(*) FROM attendance a WHERE a.payout_id=p.id) shifts
     FROM payouts p JOIN entries e ON p.entry_id=e.id JOIN staff s ON s.id=p.created_by
     WHERE p.paid_at>=$1::date AND p.paid_at<$2::date+1 AND ($3::uuid IS NULL OR p.staff_id=$3) ORDER BY p.paid_at DESC`,
        params,
      ),
      attendance: await this.db.all(
        `SELECT a.*,s.name, round(extract(epoch FROM coalesce(a.clock_out,now())-a.clock_in)/60) minutes,
     coalesce(round(a.hourly_rate*extract(epoch FROM a.clock_out-a.clock_in)/3600),0) wages FROM attendance a JOIN staff s ON s.id=a.staff_id
     WHERE clock_in>=$1::date AND clock_in<$2::date+1 AND ($3::uuid IS NULL OR staff_id=$3) ORDER BY clock_in DESC`,
        params,
      ),
    };
  }
  employee(db: Sql, pk: string) {
    return db.one<Staff & { email_verified_at: string | null }>(
      'SELECT id,name,username,role,active,hourly_rate,email,email_verified_at,must_change FROM staff WHERE id=$1',
      [pk],
    );
  }
  openAttendance(db: Sql, pk: string) {
    return db.first('SELECT id FROM attendance WHERE staff_id=$1 AND clock_out IS NULL', [pk]);
  }
  revokeSessions(db: Sql, pk: string) {
    return db.run('DELETE FROM sessions WHERE staff_id=$1', [pk]);
  }
  saveStaff(
    db: Sql,
    pk: string | undefined,
    input: Omit<SaveStaffDto, 'id' | 'password'>,
    newHash: string | undefined,
  ) {
    return db.save('staff', pk, {
      ...input,
      ...(newHash ? { password_hash: newHash, must_change: true } : {}),
      ...(pk ? { email_challenge: null, invitation: null } : {}),
    });
  }
  activeStaff(db: Sql, staff_id: string) {
    return db.one(
      'SELECT id FROM staff WHERE id=$1 AND active',
      [staff_id],
      'Nhân viên không hoạt động.',
    );
  }
  overlappingSchedule(db: Sql, a: Omit<ScheduleDto, 'id'>, pk: string | undefined) {
    return db.first(
      `SELECT id FROM schedules WHERE staff_id=$1 AND starts_at<$2 AND ends_at>$3 AND id IS DISTINCT FROM $4 AND NOT cancelled`,
      [a.staff_id, a.ends_at, a.starts_at, pk],
    );
  }
  saveSchedule(db: Sql, pk: string | undefined, a: Omit<ScheduleDto, 'id'>) {
    return db.save('schedules', pk, a);
  }
  currentAttendance(db: Sql, userId: string) {
    return db.first('SELECT id FROM attendance WHERE staff_id=$1 AND clock_out IS NULL', [userId]);
  }
  clockIn(db: Sql, userId: string) {
    return db.run(
      'INSERT INTO attendance(staff_id,hourly_rate) SELECT id,hourly_rate FROM staff WHERE id=$1',
      [userId],
    );
  }
  clockOut(db: Sql, userId: string) {
    return db.run('UPDATE attendance SET clock_out=now() WHERE staff_id=$1 AND clock_out IS NULL', [
      userId,
    ]);
  }
  staffRate(db: Sql, staff_id: string) {
    return db.one<Staff>('SELECT id,name,role,hourly_rate FROM staff WHERE id=$1', [staff_id]);
  }
  attendance(db: Sql, pk: string, staff_id: string) {
    return db.one<{
      hourly_rate: number;
      clock_in: string;
      clock_out: string | null;
      payout_id: string | null;
    }>('SELECT hourly_rate,clock_in,clock_out,payout_id FROM attendance WHERE id=$1 AND staff_id=$2', [
      pk,
      staff_id,
    ]);
  }
  overlappingAttendance(db: Sql, a: Omit<CorrectAttendanceDto, 'id'>, pk: string | undefined) {
    return db.first(
      `SELECT id FROM attendance WHERE staff_id=$1 AND id IS DISTINCT FROM $2 AND clock_in<$3 AND coalesce(clock_out,now())>$4`,
      [a.staff_id, pk, a.clock_out, a.clock_in],
    );
  }
  saveAttendance(
    db: Sql,
    pk: string | undefined,
    a: Omit<CorrectAttendanceDto, 'id'>,
    hourlyRate: number,
  ) {
    return db.save('attendance', pk, {
      ...a,
      hourly_rate: hourlyRate,
    });
  }
}
