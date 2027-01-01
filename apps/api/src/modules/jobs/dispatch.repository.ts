import type { Job } from '#shared/model';
import type { Sql } from '../../database/sql';
import { type Ticket } from '../../infrastructure/receipts/ticket';
export type Outgoing = Job & {
  payload: Ticket;
  order_id: string;
  parent?: string;
  parent_target: string | null;
  tracking: string | null;
  checks: number;
  destination: string | null;
  lease: string;
  recovering: boolean;
};
export function claim(tx: Sql) {
  return tx.first<Outgoing>(`WITH picked AS (
      SELECT j.id, j.state='sending' recovering FROM jobs j
      WHERE j.state IN ('pending','sending','waiting') AND j.next_at<=now()
      AND (j.kind<>'credit' OR EXISTS(SELECT 1 FROM jobs p WHERE p.order_id=j.order_id AND p.kind='invoice' AND p.state='done'))
      ORDER BY j.next_at LIMIT 1 FOR UPDATE SKIP LOCKED
     ) UPDATE jobs j SET state='sending',attempts=attempts+1,lease=gen_random_uuid(),next_at=now()+interval '120 seconds'
       FROM picked WHERE j.id=picked.id RETURNING j.*,picked.recovering,
       (SELECT remote_id FROM jobs p WHERE j.kind='credit' AND p.order_id=j.order_id AND p.kind='invoice') parent,
       (SELECT destination FROM jobs p WHERE j.kind='credit' AND p.order_id=j.order_id AND p.kind='invoice') parent_target`);
}
function updateClaim(db: Sql, sql: string, job: Outgoing, values: unknown[]) {
  return db.run('UPDATE jobs SET ' + sql + ' WHERE id=$1 AND lease=$2', [job.id, job.lease, ...values]);
}
export function hold(db: Sql, job: Outgoing) {
  return updateClaim(db, "state='held'", job, []);
}
export function recordFailure(
  db: Sql,
  job: Outgoing,
  state: 'pending' | 'failed',
  seconds: number,
  error: string,
  tracking: string | null,
) {
  return updateClaim(
    db,
    'state=$3,next_at=now()+make_interval(secs=>$4),error=$5,tracking=coalesce(tracking,$6)',
    job,
    [state, seconds, error, tracking],
  );
}
export function waitForReceipt(db: Sql, job: Outgoing, tracking: string, wait: number) {
  return updateClaim(
    db,
    "state='waiting',tracking=$3,checks=checks+1,attempts=0,error='',next_at=now()+make_interval(secs=>$4)",
    job,
    [tracking, wait],
  );
}
export function complete(db: Sql, job: Outgoing, remoteId: string, lookup: string | null) {
  return updateClaim(db, "state='done',completed_at=now(),error='',remote_id=$3,lookup_url=$4", job, [
    remoteId,
    lookup,
  ]);
}
