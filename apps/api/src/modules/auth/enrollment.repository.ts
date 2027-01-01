import { Inject, Injectable } from '@nestjs/common';
import type { User } from '#shared/model';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { identity } from '../../operations/identity';
import type { CodeState } from './email-code';

type Row = User & {
  email: string | null;
  email_verified_at: string | null;
  password_hash: string;
  state: CodeState | null;
  invitation: { hash: string; expires: number } | null;
};
const fields = `SELECT s.id,s.username,s.name,s.role,s.email,s.email_verified_at,s.password_hash,s.must_change,
  s.email_challenge AS state,s.invitation FROM staff s WHERE s.active AND `;

@Injectable()
export class EnrollmentRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  pending(tx: Sql, id: string) {
    return tx.first<Row>(
      fields +
        "s.id=$1 AND s.role<>'owner' AND s.must_change AND s.email IS NOT NULL AND s.email_verified_at IS NULL FOR UPDATE",
      [id],
    );
  }
  async invited(tx: Sql, hash: string) {
    const staff = await tx.first<Row>(
      fields +
        "($2::boolean OR s.role<>'owner') AND s.must_change AND s.email_verified_at IS NULL AND s.invitation->>'hash'=$1 FOR UPDATE",
      [hash, !identity],
    );
    if (staff?.invitation && staff.invitation.expires > Date.now()) return staff;
    if (!identity) return;
    return tx.first<Row>(
      fields +
        `s.role='owner' AND s.id IN (SELECT owner_id FROM moc_ops.binding WHERE
      invite_hash=$1 AND activated_at IS NULL AND invite_until>now()) FOR UPDATE`,
      [hash],
    );
  }
  setInvite(tx: Sql, id: string, hash: string) {
    return tx.run('UPDATE staff SET invitation=$2,email_challenge=NULL WHERE id=$1', [
      id,
      { hash, expires: Date.now() + 86_400_000 },
    ]);
  }
  byId(tx: Sql, id: string) {
    return tx.first<Row>(fields + 's.id=$1 FOR UPDATE', [id]);
  }
  byEmail(tx: Sql, email: string) {
    return tx.first<Row>(fields + 's.email=$1 FOR UPDATE', [email]);
  }
  byToken(tx: Sql, id: string, sessionDigest?: string) {
    return tx.first<Row>(
      fields +
        `s.email_challenge->>'id'=$1 AND (s.email_challenge->>'purpose'<>'bind' OR EXISTS
        (SELECT 1 FROM sessions t WHERE t.staff_id=s.id AND t.digest=$2 AND t.expires_at>now())) FOR UPDATE`,
      [id, sessionDigest],
    );
  }
  taken(tx: Sql, id: string, username: string, email: string) {
    return tx.first('SELECT 1 FROM staff WHERE id<>$1 AND (username=$2 OR email=$3)', [
      id,
      username,
      email,
    ]);
  }
  save(tx: Sql, id: string, state: CodeState) {
    return tx.run('UPDATE staff SET email_challenge=$2 WHERE id=$1', [id, state]);
  }
  clearFailed(id: string) {
    return this.db.run("UPDATE staff SET email_challenge=NULL WHERE email_challenge->>'id'=$1", [id]);
  }
  complete(tx: Sql, id: string, hash: string, s: CodeState) {
    return tx.one<User>(
      `UPDATE staff SET password_hash=$2,email=$3,email_verified_at=now(),
      must_change=false,invitation=NULL,email_challenge=NULL,name=coalesce($4,name),username=coalesce($5,username)
      WHERE id=$1 AND active RETURNING id,name,username,email,role,must_change`,
      [id, hash, s.email, s.name, s.username],
    );
  }
}
