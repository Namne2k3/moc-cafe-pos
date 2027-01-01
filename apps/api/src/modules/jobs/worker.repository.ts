import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';

@Injectable()
export class WorkerRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  expireSessions(db: Sql) {
    return db.run('DELETE FROM sessions WHERE expires_at<now()');
  }
  expireCommands(db: Sql) {
    return db.run("DELETE FROM commands WHERE created_at<now()-interval '30 days'");
  }
  markMissedReservations(db: Sql) {
    return db.run(
      "UPDATE reservations SET state='missed' WHERE state='booked' AND ends_at<now()-interval '15 minutes'",
    );
  }
  claimBackup() {
    return this.db.run(`INSERT INTO maintenance(name,last_attempt) VALUES('backup',now())
     ON CONFLICT(name) DO UPDATE SET last_attempt=now()
     WHERE (maintenance.last_success IS NULL OR maintenance.last_success::date<current_date)
      AND (maintenance.last_attempt IS NULL OR maintenance.last_attempt<now()-interval '30 minutes')`);
  }
  backupSucceeded() {
    return this.db.run("UPDATE maintenance SET last_success=now(),last_error=NULL WHERE name='backup'");
  }
  backupFailed() {
    return this.db.run(
      "UPDATE maintenance SET last_error='Không tạo được bản sao dữ liệu. Kiểm tra pg_dump, quyền thư mục và dung lượng đĩa.' WHERE name='backup'",
    );
  }
}
