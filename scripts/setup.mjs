import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import pg from 'pg';
import Redis from 'ioredis';

process.umask(0o077);
mkdirSync('.local', { recursive: true, mode: 0o700 });
const secret = () => randomBytes(24).toString('hex');
const existing = process.argv.includes('--existing');
const pgContainer = process.env.PG_CONTAINER || 'eoffice-local-pg';
const pgPort = existing ? Number(process.env.PG_PORT || '55432') : 55435;
const dbs = ['DATABASE_URL', 'DEMO_DATABASE_URL', 'TEST_DATABASE_URL'];
const names = ['moc_cafe', 'moc_cafe_demo', 'moc_cafe_test'];
if (!existsSync('.env')) {
  const redisPassword = secret();
  const vars = {
    PORT: 4290,
    DEMO_PORT: 4291,
    HOST: '127.0.0.1',
    PUBLIC_URL: 'http://127.0.0.1:4290',
    ...Object.fromEntries(
      dbs.map((key, i) => [
        key,
        'postgresql://' + names[i] + ':' + secret() + '@127.0.0.1:' + pgPort + '/' + names[i],
      ]),
    ),
    REDIS_URL: existing
      ? process.env.REDIS_URL || 'redis://127.0.0.1:6379/11'
      : 'redis://:' + redisPassword + '@127.0.0.1:56389/0',
    REDIS_PREFIX: 'moc-' + secret().slice(0, 12),
    USE_EXISTING: existing ? 'true' : 'false',
    ...(existing
      ? { PG_CONTAINER: pgContainer }
      : { POSTGRES_PASSWORD: secret(), REDIS_PASSWORD: redisPassword }),
    SEPAY_SECRET: '',
    INVOICE_URL: '',
    INVOICE_TOKEN: '',
    PRINT_URL: '',
    PRINT_TOKEN: '',
    CUPS_KITCHEN_PRINTER: '',
    CUPS_RECEIPT_PRINTER: '',
    PAPER_MM: 80,
    EINVOICE_MODE: 'off',
    EINVOICE_CLIENT_ID: '',
    EINVOICE_CLIENT_SECRET: '',
    EINVOICE_PROVIDER_ID: '',
    EINVOICE_SERIES: '',
    EINVOICE_STORE_XID: '',
    TRUST_PROXY: '',
    BACKUP_DIR: '.local/backups',
    BACKUP_KEEP: 14,
    AUTO_BACKUP: true,
  };
  writeFileSync(
    '.env',
    Object.entries(vars)
      .map(([k, v]) => k + '=' + v)
      .join('\n') + '\n',
    { flag: 'wx', mode: 0o600 },
  );
}
const env = parse(readFileSync('.env'));
if (!['true', 'false'].includes(env.USE_EXISTING))
  throw Error('Đã có cấu hình tự quản lý. Chạy npm run build rồi npm start.');
const reuse = env.USE_EXISTING === 'true';
const docker = (args, options = {}) => execFileSync('docker', args, { encoding: 'utf8', ...options });
if (!reuse) docker(['compose', 'up', '-d', '--wait'], { stdio: 'inherit' });
const container = reuse ? env.PG_CONTAINER : docker(['compose', 'ps', '-q', 'postgres']).trim();
const admin = (sql) =>
  docker(
    [
      'exec',
      '-i',
      container,
      'psql',
      '-X',
      '-qAt',
      '-v',
      'ON_ERROR_STOP=on',
      '-U',
      'postgres',
      '-d',
      'postgres',
    ],
    { input: sql },
  ).trim();
for (const [index, key] of dbs.entries()) {
  const url = new URL(env[key]),
    name = names[index];
  if (
    url.username !== name ||
    url.pathname !== '/' + name ||
    !/^[a-f0-9]{48}$/.test(url.password) ||
    url.hostname !== '127.0.0.1'
  )
    throw Error('Dùng cấu hình riêng thì bỏ qua bước setup. Không thay đổi dữ liệu hiện có.');
  const exists = admin("SELECT 1 FROM pg_database WHERE datname='" + name + "';");
  if (!exists) {
    if (admin("SELECT 1 FROM pg_roles WHERE rolname='" + name + "';"))
      throw Error('Vai trò đã tồn tại. Dừng để giữ an toàn cho ' + name);
    admin(
      'CREATE ROLE ' +
        name +
        " LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '" +
        url.password +
        "';\nCREATE DATABASE " +
        name +
        ' OWNER ' +
        name +
        ';\nREVOKE ALL ON DATABASE ' +
        name +
        ' FROM PUBLIC;',
    );
  }
  const db = new pg.Client({ connectionString: env[key] });
  try {
    await db.connect();
    const {
      rows: [{ owns }],
    } = await db.query(
      'select pg_get_userbyid(datdba)=current_user as owns from pg_database where datname=current_database()',
    );
    if (!owns) throw Error('Database không thuộc vai trò dự kiến');
    console.log('✓ PostgreSQL · ' + name);
  } finally {
    await db.end();
  }
}
const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  retryStrategy: () => null,
});
try {
  await redis.connect();
  console.log('✓ Redis · ' + (await redis.ping()));
} finally {
  redis.disconnect();
}
console.log('Chạy npm run build, sau đó npm start cho quán thật hoặc npm run start:demo cho quán mẫu.');
