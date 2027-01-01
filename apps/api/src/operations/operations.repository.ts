import type { Sql } from '../database/sql';

export type Binding = {
  placement_id: string;
  site_id: string;
  generation: number;
  fence: number;
  job_id: string | null;
  maintenance: boolean;
  spec_rev: number;
  plan: string;
  valid_until: string;
  activated: boolean;
  local_domain: string | null;
};

export function readBinding(db: Sql) {
  return db.one<Binding>(`SELECT placement_id,site_id,generation,fence,job_id,maintenance,
    spec_rev,plan,valid_until,activated_at IS NOT NULL activated, to_jsonb(b)->>'local_domain' AS local_domain FROM moc_ops.binding b WHERE singleton`);
}

export function appliedMigrations(db: Sql) {
  return db.all<{ name: string; checksum: string }>(
    'SELECT name,checksum FROM schema_migrations ORDER BY name',
  );
}

export async function checkShopTables(db: Sql) {
  await db.one("SELECT 1 FROM shop WHERE mode='live'");
  await db.run('SELECT id FROM products LIMIT 1');
  await db.one("SELECT 1 FROM staff WHERE active AND role='owner' LIMIT 1");
}

export function readActivity(db: Sql) {
  return db.one<{ shift: boolean; orders: boolean; outgoing: boolean }>(`
   SELECT EXISTS(SELECT 1 FROM shifts WHERE closed_at IS NULL) shift,
   EXISTS(SELECT 1 FROM orders WHERE state NOT IN ('served','cancelled') OR
    (payment='unpaid' AND state <> 'cancelled')) orders,
   EXISTS(SELECT 1 FROM jobs WHERE state IN ('pending','sending','waiting','failed')) outgoing`);
}

export function hasTables(db: Sql) {
  return db.one<{ exists: boolean }>(
    `SELECT EXISTS(SELECT 1 FROM pg_tables WHERE schemaname IN ('public','moc_ops')) AS exists`,
  );
}

export function startMaintenance(tx: Sql, jobId: string, fence: number) {
  return tx.run('UPDATE moc_ops.binding SET maintenance=true,job_id=$1,fence=$2', [jobId, fence]);
}

export function finishMaintenance(tx: Sql, specRev: number) {
  return tx.run('UPDATE moc_ops.binding SET maintenance=false,spec_rev=$1 WHERE spec_rev<=$1', [
    specRev,
  ]);
}

export function updatePlan(
  tx: Sql,
  jobId: string,
  fence: number,
  plan: string,
  validUntil: string,
  specRev: number,
) {
  return tx.run('UPDATE moc_ops.binding SET job_id=$1,fence=$2,plan=$3,valid_until=$4,spec_rev=$5', [
    jobId,
    fence,
    plan,
    validUntil,
    specRev,
  ]);
}

export function updateDomain(
  tx: Sql,
  jobId: string,
  fence: number,
  specRev: number,
  domain: string | null,
) {
  return tx.run(
    'UPDATE moc_ops.binding SET job_id=$1,fence=$2,spec_rev=$3,local_domain=$4 WHERE singleton',
    [jobId, fence, specRev, domain],
  );
}

export function replaceInvite(tx: Sql, jobId: string, fence: number, inviteDigest: string) {
  return tx.run(
    `WITH renewed AS (
      UPDATE moc_ops.binding SET job_id=$1,fence=$2,invite_hash=$3,invite_until=now()+interval '24 hours'
      RETURNING owner_id
    ) UPDATE staff SET email_challenge=NULL WHERE id IN (SELECT owner_id FROM renewed)`,
    [jobId, fence, inviteDigest],
  );
}
