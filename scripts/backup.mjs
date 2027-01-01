import { config } from 'dotenv';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';

config({ quiet: true });
process.umask(0o077);
const dir = resolve(process.env.BACKUP_DIR || '.local/backups');
const keep = Number(process.env.BACKUP_KEEP || 14);
if (!Number.isInteger(keep) || keep < 2 || keep > 3650) throw Error('BACKUP_KEEP phải từ 2 đến 3650.');
const db = new URL(process.env.DATABASE_URL);
const file = resolve(dir, 'moc-' + new Date().toISOString().replace(/[:.]/g, '-') + '.dump');
const tmp = file + '.partial';
const env = {
  ...process.env,
  PGUSER: decodeURIComponent(db.username),
  PGPASSWORD: decodeURIComponent(db.password),
  PGDATABASE: db.pathname.slice(1),
  PGHOST: db.hostname,
  PGPORT: db.port || '5432',
  PGSSLMODE: db.searchParams.get('sslmode') || 'prefer',
};
mkdirSync(dir, { recursive: true, mode: 0o700 });
try {
  const result = spawnSync(
    'pg_dump',
    ['--no-password', '--no-acl', '--no-owner', '--format=custom', '--file', tmp],
    { env, stdio: 'inherit' },
  );
  if (result.status !== 0 || !statSync(tmp).size) throw Error('pg_dump thất bại.');
  const check = spawnSync('pg_restore', ['--list', tmp], { env, stdio: 'ignore' });
  if (check.status !== 0) throw Error('pg_restore không đọc được danh mục.');
  renameSync(tmp, file);
  const backups = readdirSync(dir)
    .filter((n) => /^moc-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z\.dump$/.test(n))
    .sort()
    .reverse();
  for (const oldest of backups.slice(keep)) rmSync(resolve(dir, oldest));
  if (!process.argv.includes('--scheduled')) {
    const conn = new pg.Client({ connectionString: process.env.DATABASE_URL });
    try {
      await conn.connect();
      await conn.query(
        "INSERT INTO maintenance(name,last_success,last_attempt) VALUES('backup',now(),now()) ON CONFLICT(name) DO UPDATE SET last_success=now(),last_attempt=now(),last_error=NULL",
      );
    } finally {
      await conn.end();
    }
  }
  console.log('✓ ' + file);
} finally {
  rmSync(tmp, { force: true });
}
