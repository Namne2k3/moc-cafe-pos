import type { Sql } from '../../database/sql';
import type { StaffCommand } from './command-context';
export function hasCurrentSession(db: Sql, command: StaffCommand) {
  return db.first(
    `SELECT s.id FROM staff s JOIN sessions t ON s.id=t.staff_id
     WHERE s.id=$1 AND s.active AND s.role=$2 AND NOT s.must_change AND t.digest=$3 AND t.expires_at>now()`,
    [command.user.id, command.user.role, command.sessionDigest],
  );
}
export function previousResult<T>(db: Sql, actor: string, key: string) {
  return db.first<{ fingerprint: string; result: T }>(
    'SELECT fingerprint,result FROM commands WHERE actor=$1 AND key=$2',
    [actor, key],
  );
}
export function recordResult(db: Sql, actor: string, key: string, fingerprint: string, result: unknown) {
  return db.run('INSERT INTO commands(actor,key,fingerprint,result) VALUES($1,$2,$3,$4)', [
    actor,
    key,
    fingerprint,
    JSON.stringify(result),
  ]);
}
