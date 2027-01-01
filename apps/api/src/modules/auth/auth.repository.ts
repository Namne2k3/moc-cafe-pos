import type { User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';

const userFields =
  's.id,s.name,s.role,s.username,s.must_change,CASE WHEN s.email_verified_at IS NOT NULL THEN s.email END email';
@Injectable()
export class AuthRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  shop() {
    return this.db.one<{ name: string }>('SELECT name FROM shop');
  }
  current(cookieDigest: string) {
    return this.db.first<User>(
      'SELECT ' +
        userFields +
        ' FROM sessions t JOIN staff s ON s.id=t.staff_id WHERE t.digest=$1 AND t.expires_at>now() AND s.active',
      [cookieDigest],
    );
  }
  findStaff(username: string) {
    return this.db.first<User & { password_hash: string }>(
      'SELECT ' +
        userFields +
        ',password_hash FROM staff s WHERE (username=$1 OR (email=$1 AND email_verified_at IS NOT NULL)) AND active AND invitation IS NULL',
      [username],
    );
  }
  findOwner() {
    return this.db.one<User>('SELECT ' + userFields + " FROM staff s WHERE role='owner' AND active");
  }
  lockStaff(db: Sql, user: User, verifiedHash?: string) {
    return db.first(
      `SELECT id FROM staff WHERE id=$1 AND active AND username=$2 AND role=$3 AND must_change=$4
     AND ($5::text IS NULL OR password_hash=$5) FOR UPDATE`,
      [user.id, user.username, user.role, user.must_change, verifiedHash],
    );
  }
  createSession(db: Sql, sessionDigest: string, userId: string) {
    return db.run(
      "INSERT INTO sessions(digest,staff_id,expires_at) VALUES ($1,$2,now()+interval '12 hours')",
      [sessionDigest, userId],
    );
  }
  revokeSession(sessionDigest: string, db: Sql = this.db) {
    return db.run('DELETE FROM sessions WHERE digest=$1', [sessionDigest]);
  }
  claimInvite(tx: Sql, inviteDigest: string) {
    return tx.first<{ owner_id: string }>(
      `UPDATE moc_ops.binding SET activated_at=now(),invite_hash=NULL
       WHERE invite_hash=$1 AND activated_at IS NULL AND invite_until>now() RETURNING owner_id`,
      [inviteDigest],
    );
  }
  credentials(userId: string) {
    return this.db.one<{ password_hash: string }>('SELECT password_hash FROM staff WHERE id=$1', [
      userId,
    ]);
  }
  changePassword(db: Sql, id: string, hash: string, previousHash: string) {
    return db.run(
      'UPDATE staff SET password_hash=$2,must_change=false,email_challenge=NULL WHERE active AND id=$1 AND password_hash=$3',
      [id, hash, previousHash],
    );
  }
  async lockOwnersForRecovery(tx: Sql) {
    await tx.one("SELECT id FROM shop WHERE mode='live'", [], 'Chỉ khôi phục tài khoản trên quán thật.');
    return tx.all<{ id: string; username: string; verified: boolean }>(
      "SELECT id,username,email_verified_at IS NOT NULL verified FROM staff WHERE role='owner' AND active FOR UPDATE",
    );
  }
  async resetOwnerPassword(tx: Sql, ownerId: string, hash: string, inviteHash?: string) {
    await tx.run(
      'UPDATE staff SET password_hash=$1,must_change=true,email_challenge=NULL,invitation=$3 WHERE id=$2',
      [hash, ownerId, inviteHash ? { hash: inviteHash, expires: Date.now() + 86_400_000 } : null],
    );
    await this.revokeAll(tx, ownerId);
  }
  revokeAll(db: Sql, userId: string) {
    return db.run('DELETE FROM sessions WHERE staff_id=$1', [userId]);
  }
}
