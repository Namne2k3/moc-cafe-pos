import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { config } from 'dotenv';
import pg from 'pg';

const cache = 'scripts/erd/schema.json';
const folder = 'db/migrations';
const sum = (filename) =>
  createHash('sha256')
    .update(readFileSync(folder + '/' + filename))
    .digest('hex');
const migrations = () =>
  readdirSync(folder)
    .filter((n) => n.endsWith('.sql'))
    .sort()
    .map((name) => ({ name, checksum: sum(name) }));

// Only schema metadata is exported. Never run a migration or read business rows.
async function inspect() {
  config({ quiet: true });
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw Error('Cần DATABASE_URL để đọc lược đồ PostgreSQL.');
  const db = new pg.Client({
    connectionString,
    options: '-c default_transaction_read_only=on -c search_path=public',
    application_name: 'moc-erd',
    statement_timeout: 15000,
    connectionTimeoutMillis: 5000,
  });
  const rows = async (sql) => (await db.query(sql)).rows;
  try {
    await db.connect();
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const history = await rows('SELECT name,checksum FROM public.schema_migrations ORDER BY name');
    assert.deepEqual(history, migrations(), 'Migration trên máy và PostgreSQL khác nhau.');
    const tables = await rows(`SELECT c.relname AS name
       FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') ORDER BY c.relname`);
    const columns = await rows(`SELECT c.relname AS tbl, a.attname AS name,
       replace(format_type(a.atttypid,a.atttypmod),'timestamp with time zone','timestamptz') AS type,
       NOT a.attnotnull AS nullable,a.attidentity AS identity,pg_get_expr(d.adbin,d.adrelid) AS "default"
       FROM pg_attribute a INNER JOIN pg_class c ON c.oid=a.attrelid
       LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
       WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') AND a.attnum>0 AND NOT a.attisdropped
       ORDER BY c.relname,a.attnum`);
    const constraints = await rows(`SELECT c.relname AS tbl,k.conname AS name,k.contype AS kind,
       ARRAY(SELECT a.attname::text FROM unnest(k.conkey) WITH ORDINALITY z(n,i)
             JOIN pg_attribute a ON a.attrelid=k.conrelid AND a.attnum=z.n ORDER BY z.i) AS fields,
       r.relname AS ref,
       ARRAY(SELECT a.attname::text FROM unnest(k.confkey) WITH ORDINALITY z(n,i)
             JOIN pg_attribute a ON a.attrelid=k.confrelid AND a.attnum=z.n ORDER BY z.i) AS targets,
       pg_get_constraintdef(k.oid) AS definition
       FROM pg_constraint k INNER JOIN pg_class c ON c.oid=k.conrelid LEFT JOIN pg_class r ON r.oid=k.confrelid
       WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') AND k.contype IN ('p','u','f','c','x')
       ORDER BY c.relname,k.conname`);
    const indexes =
      await rows(`SELECT c.relname AS tbl, i.relname AS name, pg_get_indexdef(i.oid) AS definition,
       x.indisunique AND x.indpred IS NULL AND x.indexprs IS NULL AS global_unique,
       ARRAY(SELECT a.attname::text FROM unnest(x.indkey) WITH ORDINALITY z(n,i)
         JOIN pg_attribute a ON a.attrelid=x.indrelid AND a.attnum=z.n WHERE z.i<=x.indnkeyatts ORDER BY z.i) AS fields
       FROM pg_index x JOIN pg_class i ON i.oid=x.indexrelid JOIN pg_class c ON c.oid=x.indrelid
       WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') AND x.indisvalid
       AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid=i.oid AND k.contype IN ('p','u','x'))
       ORDER BY c.relname,i.relname`);
    await db.query('COMMIT');
    const forTable = (rows, table) =>
      rows.filter((r) => r.tbl === table).map(({ tbl, ...other }) => other);
    return {
      migrations: history,
      tables: tables.map(({ name }) => ({
        name,
        columns: forTable(columns, name),
        constraints: forTable(constraints, name).map((c) =>
          c.ref ? c : { name: c.name, kind: c.kind, fields: c.fields, definition: c.definition },
        ),
        indexes: forTable(indexes, name),
      })),
    };
  } finally {
    await db.end();
  }
}

export async function schema() {
  const update = process.argv.includes('--refresh');
  const read = JSON.parse(update ? 'null' : readFileSync(cache, 'utf8'));
  const actual = update || process.argv.includes('--check-db') ? await inspect() : null;
  if (update) writeFileSync(cache, JSON.stringify(actual, null, 2) + '\n');
  else if (actual)
    assert.deepEqual(read, actual, 'Lược đồ PostgreSQL khác bản đã xuất. Kiểm tra trước khi cập nhật.');
  const src = update ? actual : read;
  assert.deepEqual(
    src.migrations,
    migrations(),
    'Chạy npm run erd -- --refresh sau khi thay đổi migration.',
  );
  const edges = [];
  for (const t of src.tables) {
    t.pk = t.constraints.find((c) => c.kind === 'p')?.fields || [];
    t.uniques = [
      ...t.constraints.filter((c) => c.kind === 'u'),
      ...t.indexes.filter((i) => i.global_unique),
    ].map((c) => c.fields);
    for (const f of t.columns) {
      f.pk = t.pk.includes(f.name);
      f.uq = t.uniques.some((cols) => cols.length === 1 && cols[0] === f.name);
      const refs = t.constraints.filter((c) => c.kind === 'f' && c.fields.includes(f.name));
      assert.ok(
        refs.length <= 1 && refs.every((c) => c.fields.length === 1),
        'Cần khai báo cổng riêng cho FK ghép hoặc dùng chung.',
      );
      if (refs.length) {
        const r = refs[0];
        const dest = src.tables.find((v) => v.name === r.ref);
        assert.ok(dest?.columns.some((c) => c.name === r.targets[0]));
        f.fk = { table: r.ref, name: r.targets[0] };
        edges.push({
          id: t.name + '.' + f.name,
          name: r.name,
          child: t.name,
          column: f.name,
          parent: r.ref,
          target: r.targets[0],
          optional: f.nullable,
          one: f.uq || (f.pk && t.pk.length === 1),
          identifying: f.pk,
        });
      }
    }
  }
  return { tables: src.tables, edges, version: src.migrations.at(-1).name.split('_')[0] };
}
