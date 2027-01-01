import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, types } from 'pg';
import { readdirSync, readFileSync } from 'node:fs';
import { requireRule } from '#shared/domain';
import { cfg } from '../config/environment';
import { blocked } from '../operations/runtime';
import { Sql } from './sql';
import { digest } from '../common/lib/digest';

types.setTypeParser(20, (s) => {
  const n = Number(s);
  if (!Number.isSafeInteger(n)) throw Error('Vượt giới hạn số nguyên an toàn.');
  return n;
});
types.setTypeParser(1700, Number);
types.setTypeParser(1082, (s) => s);
types.setTypeParser(1184, (s) => new Date(s).toISOString());
@Injectable()
export class Db extends Sql implements OnModuleDestroy {
  private pool: Pool;
  constructor() {
    const schema = cfg.test ? process.env.MOC_TEST_SCHEMA : undefined;
    if (cfg.test && !/^run_[a-f0-9]{16}$/.test(schema || ''))
      throw Error('Thiếu schema tạm để kiểm thử.');
    const pool = new Pool({
      connectionString: cfg.databaseUrl,
      options:
        '-c timezone=Asia/Ho_Chi_Minh -c statement_timeout=30000 -c idle_in_transaction_session_timeout=30000' +
        (schema ? ' -c search_path=' + schema : ''),
      max: 15,
      connectionTimeoutMillis: 5000,
      application_name: 'moc-' + cfg.mode,
    });
    super(pool);
    this.pool = pool;
    pool.on('error', (err) => console.error('PostgreSQL', err.name));
  }
  async tx<T>(
    fn: (db: Sql) => Promise<T>,
    opts: { read?: boolean; lock?: boolean; control?: boolean } = {},
  ) {
    const client = await this.pool.connect();
    try {
      await client.query(opts.read ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN');
      // Chốt ca, nhận hàng, kết đơn và webhook dùng cùng thứ tự khoá cho một quán.
      if (opts.lock)
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtext(current_database()),hashtext('moc-store-write'))",
        );
      const tx = new Sql(client);
      if (opts.lock && !opts.control)
        requireRule(!(await blocked(tx)), 'Quán đang bảo trì. Vui lòng thử lại sau.');
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
  async ping() {
    await this.run('SELECT 1');
  }
  async migrate() {
    await this.tx((db) => this.applyMigrations(db), { lock: true, control: true });
  }
  async applyMigrations(db: Sql) {
    await db.run(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY,checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    for (const name of readdirSync('db/migrations')
      .filter((n) => n.endsWith('.sql'))
      .sort()) {
      const sql = readFileSync('db/migrations/' + name, 'utf8');
      const migration = await db.first('SELECT checksum FROM schema_migrations WHERE name=$1', [name]);
      if (migration) {
        if (migration.checksum !== digest(sql)) throw Error('Không sửa migration đã chạy: ' + name);
        continue;
      }
      await db.run(sql);
      await db.run('INSERT INTO schema_migrations(name,checksum) VALUES ($1,$2)', [name, digest(sql)]);
    }
    const row = await db.first('SELECT mode FROM shop');
    if (row && row.mode !== cfg.mode)
      throw Error('Dữ liệu và chế độ chạy khác nhau. Dừng để bảo vệ dữ liệu.');
  }
  async onModuleDestroy() {
    await this.pool.end();
  }
}
