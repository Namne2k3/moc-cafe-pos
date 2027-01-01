import { type Bill, type Shift } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import {
  type CloseShiftDto,
  type LedgerDto,
  type SaveExpenseRuleDto,
  type SaveRoutineDto,
} from './dto/finance.dto';

@Injectable()
export class FinanceRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  ledger(q: LedgerDto, manage: boolean) {
    const { start, end } = q;
    const params = [start, end];

    const scope = manage ? '' : ' AND x.shift_id IN (SELECT id FROM shifts WHERE closed_at IS NULL)';
    return this.db.tx(
      async (db) => ({
        entries: await db.all(
          'SELECT x.*,s.name actor FROM entries x JOIN staff s ON s.id=x.actor_id WHERE x.created_at>=$1::date AND x.created_at<$2::date+1' +
            scope +
            ' ORDER BY x.created_at DESC',
          params,
        ),
        payments: await db.all(
          `SELECT x.*,o.number,coalesce(s.name,'SePay') actor FROM payments x JOIN orders o ON o.id=x.order_id LEFT JOIN staff s ON s.id=x.actor_id WHERE x.created_at>=$1::date AND x.created_at<$2::date+1` +
            scope +
            ' ORDER BY x.created_at DESC',
          params,
        ),
        rules: manage ? await db.all('SELECT * FROM expense_rules ORDER BY active DESC, due_day') : [],
        bills: manage
          ? await db.all(
              'SELECT * FROM bills WHERE paid_at IS NULL OR (paid_at>=$1::date AND paid_at<$2::date+1) ORDER BY due_on',
              params,
            )
          : [],
        bank: manage
          ? await db.all(
              `SELECT b.*,o.number FROM bank_events b LEFT JOIN orders o ON o.id=b.order_id WHERE b.state='unmatched' OR (b.created_at>=$1::date AND b.created_at<$2::date+1) ORDER BY b.created_at DESC`,
              params,
            )
          : [],
      }),
      { read: true },
    );
  }
  shifts(offset: number) {
    return this.db.all('SELECT * FROM shift_summary ORDER BY opened_at DESC LIMIT 40 OFFSET $1', [
      offset,
    ]);
  }
  hasValidBinding(db: Sql) {
    return db.first('SELECT 1 FROM moc_ops.binding WHERE valid_until>now()');
  }
  openShift(db: Sql, userId: string, opening_cash: number) {
    return db.save('shifts', undefined, { opened_by: userId, opening_cash });
  }
  openShiftSummary(db: Sql, shift_id: string) {
    return db.one<Shift>(
      'SELECT * FROM shift_summary WHERE id=$1 AND closed_at IS NULL',
      [shift_id],
      'Ca đã đóng.',
    );
  }
  closeShift(db: Sql, shift: Shift, userId: string, a: CloseShiftDto) {
    return db.run(
      'UPDATE shifts SET closed_at=now(),closed_by=$2,expected_cash=$3,counted_cash=$4,note=$5 WHERE id=$1',
      [shift.id, userId, shift.expected_cash, a.counted_cash, a.note],
    );
  }
  saveExpenseRule(db: Sql, pk: string | undefined, input: Omit<SaveExpenseRuleDto, 'id'>) {
    return db.save('expense_rules', pk, input);
  }
  payBill(db: Sql, pk: string) {
    return db.one<Bill>(
      'UPDATE bills SET paid_at=now() WHERE id=$1 AND paid_at IS NULL RETURNING *',
      [pk],
      'Khoản này đã thanh toán.',
    );
  }
  routines() {
    return this.db
      .all(`SELECT r.*,c.checked_at,s.name actor FROM routines r LEFT JOIN routine_checks c ON c.routine_id=r.id AND c.shift_id=(SELECT id FROM shifts WHERE closed_at IS NULL)
   LEFT JOIN staff s ON s.id=c.actor_id ORDER BY r.active DESC,r.name`);
  }
  saveRoutine(db: Sql, pk: string | undefined, input: Omit<SaveRoutineDto, 'id'>) {
    return db.save('routines', pk, input);
  }
  routine(db: Sql, pk: string) {
    return db.one<{ name: string }>('SELECT name FROM routines WHERE id=$1 AND active', [pk]);
  }
  markDone(db: Sql, pk: string, shift_id: string, userId: string) {
    return db.run(
      'INSERT INTO routine_checks(routine_id,shift_id,actor_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      [pk, shift_id, userId],
    );
  }
  unmark(db: Sql, pk: string, shift_id: string) {
    return db.run('DELETE FROM routine_checks WHERE routine_id=$1 AND shift_id=$2', [pk, shift_id]);
  }
}
