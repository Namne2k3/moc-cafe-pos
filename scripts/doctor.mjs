// Local, read-only diagnostics. Avoid output of URLs, paths, customer data or provider responses.
import { config } from 'dotenv';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import pg from 'pg';
import Redis from 'ioredis';
import { findBackup } from './restore-lib.mjs';

config({ quiet: true });
const env = process.env;
const demo = process.argv.includes('--demo');
const mode = demo ? 'demo' : 'live';
const port = Number(demo ? env.DEMO_PORT || 4291 : env.PORT || 4290);
const databaseUrl = demo ? env.DEMO_DATABASE_URL : env.DATABASE_URL;
const local = ['127.0.0.1', 'localhost', '[::1]'];
let errors = 0,
  warnings = 0;
const ok = (text) => console.log('✓ ' + text);
function warn(text) {
  warnings++;
  console.log('! ' + text);
}
function fail(text) {
  errors++;
  console.log('✗ ' + text);
}
const run = (command, args) =>
  spawnSync(command, args, { encoding: 'utf8', timeout: 6000, stdio: ['ignore', 'pipe', 'ignore'] });
const isPrivate = (file) => process.platform === 'win32' || (statSync(file).mode & 0o077) === 0;
function checkFiles() {
  if (!existsSync('dist/api/main.js') || !existsSync('dist/web/index.html'))
    fail('Chưa đủ bản dựng. Chạy npm run build.');
  else ok('Đã có bản dựng NestJS và React.');
  for (const path of ['.env', '.local', '.local/truy-cap.txt']) {
    if (existsSync(path) && !isPrivate(path)) warn('Kiểm tra quyền riêng của ' + path + '.');
  }
  if (!demo) {
    if (env.AUTO_BACKUP === 'false') warn('Sao lưu tự động đang tắt.');
    if (run('pg_dump', ['--version']).status !== 0) fail('Chưa gọi được pg_dump để sao lưu.');
    try {
      const file = findBackup();
      if (!isPrivate(file) || !isPrivate(resolve(env.BACKUP_DIR || '.local/backups')))
        warn('Thư mục hoặc tệp sao lưu có quyền truy cập chung.');
      if (run('pg_restore', ['--list', file]).status !== 0)
        fail('Không đọc được danh mục bản sao gần nhất. Kiểm tra pg_restore và tạo bản sao mới.');
      else if (Date.now() - statSync(file).mtimeMs > 36 * 60 * 60 * 1000)
        warn('Bản sao trên đĩa đã quá 36 giờ.');
      else
        ok('Bản sao gần đây có danh mục đọc được. Dùng npm run restore:check để thử khôi phục toàn bộ.');
    } catch {
      warn('Chưa thấy bản sao. Kiểm tra thư mục và chạy npm run backup.');
    }
  }
}
async function checkDb() {
  if (!databaseUrl) return fail('Thiếu địa chỉ PostgreSQL cho chế độ đã chọn.');
  let db;
  try {
    const url = new URL(databaseUrl);
    if (
      demo
        ? !url.pathname.endsWith('_demo') || databaseUrl === env.DATABASE_URL
        : /_(demo|test)$/.test(url.pathname)
    )
      return fail('Địa chỉ PostgreSQL không khớp chế độ đã chọn.');
    db = new pg.Client({
      connectionString: databaseUrl,
      connectionTimeoutMillis: 4000,
      statement_timeout: 6000,
      options: '-c default_transaction_read_only=on -c timezone=Asia/Ho_Chi_Minh',
    });
    await db.connect();
    const migrations = (await db.query('SELECT name,checksum FROM schema_migrations')).rows;
    const versions = new Map(migrations.map((m) => [m.name, m.checksum]));
    const files = readdirSync('db/migrations').filter((f) => f.endsWith('.sql'));
    if (
      files.length !== versions.size ||
      !files.every(
        (f) =>
          versions.get(f) ===
          createHash('sha256')
            .update(readFileSync('db/migrations/' + f))
            .digest('hex'),
      )
    )
      return fail('Phiên bản PostgreSQL và mã nguồn lệch nhau. Đối chiếu migration trước khi dùng.');
    const {
      rows: [state],
    } = await db.query(`SELECT mode,
   (SELECT count(*) FROM staff WHERE role='owner' AND active)::int AS owners,
   (SELECT bool_or(must_change) FROM staff WHERE role='owner' AND active) AS temporary,
   (SELECT count(*) FROM jobs WHERE state IN ('failed','held'))::int AS held,
   (SELECT count(*) FROM bank_events WHERE state='unmatched')::int AS unmatched,
   EXISTS (SELECT 1 FROM maintenance WHERE name='backup' AND last_error IS NOT NULL) AS backup_error,
   EXISTS (SELECT 1 FROM priced_menu WHERE active AND available IS DISTINCT FROM 0) AS menu,
   EXISTS (SELECT 1 FROM cafe_tables WHERE active) AS tables
   FROM shop`);
    if (state?.mode !== mode || state.owners !== 1)
      return fail('Cần kiểm tra lại chế độ dữ liệu và tài khoản chủ quán.');
    ok('PostgreSQL đúng chế độ, khớp ' + files.length + ' migration.');
    if (!demo && state.temporary) {
      if (existsSync('.local/truy-cap.txt'))
        warn('Chủ quán chưa hoàn tất kích hoạt. Mở liên kết trong .local/truy-cap.txt.');
      else warn('Chủ quán chưa hoàn tất kích hoạt. Kiểm tra tệp truy cập trên máy đã khởi tạo.');
    }
    if (!state.menu) warn('Chưa có món bán được. Kiểm tra thực đơn và hàng đã nhập.');
    if (!state.tables) warn('Chưa có bàn hoạt động để gọi món qua QR.');
    if (state.held) warn('Có tác vụ cần kiểm tra ở Cài đặt → In & hóa đơn.');
    if (state.unmatched) warn('Có khoản cần đối chiếu ở Sổ quỹ.');
    if (!demo && state.backup_error) warn('Lần sao lưu tự động gần nhất gặp lỗi.');
  } catch {
    fail('Chưa kiểm tra được cơ sở dữ liệu. Kiểm tra PostgreSQL, quyền truy cập và quá trình khởi tạo.');
  } finally {
    if (db) await db.end().catch(() => {});
  }
}
async function checkRedis() {
  if (!env.REDIS_URL) return fail('Thiếu REDIS_URL.');
  let client;
  try {
    const url = new URL(env.REDIS_URL);
    client = new Redis(env.REDIS_URL, {
      lazyConnect: true,
      connectTimeout: 3000,
      commandTimeout: 3000,
      retryStrategy: () => null,
    });
    client.on('error', () => {});
    await client.connect();
    if ((await client.ping()) === 'PONG') ok('Redis phản hồi.');
    if (local.includes(url.hostname)) {
      const bindings = run('docker', ['ps', '--format', '{{.Ports}}']);
      const broad = ['0.0.0.0', '[::]'].some((host) =>
        bindings.stdout?.includes(host + ':' + (url.port || '6379') + '->'),
      );
      if (broad)
        warn(
          'Docker công bố cổng Redis trên mọi giao diện. Giới hạn truy cập cho máy chủ quán trước khi dùng chung mạng.',
        );
    }
  } catch {
    warn('Redis gián đoạn. Máy chủ vẫn có thể ghi đơn nếu PostgreSQL hoạt động.');
  } finally {
    client?.disconnect();
  }
}
async function checkHttp() {
  const base = 'http://127.0.0.1:' + port;
  try {
    const load = async (path) => {
      const res = await fetch(base + '/api/' + path, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw Error();
      return res.json();
    };
    const [health, session] = await Promise.all([load('health'), load('auth/session')]);
    if (health.postgres !== 'ok' || session.mode !== mode || session.user)
      return fail('Kiểm tra lại dịch vụ đang dùng cổng đã chọn.');
    ok('Máy chủ và phiên chưa đăng nhập đúng chế độ.');
    if (health.redis !== 'ok') warn('Máy chủ chưa kết nối lại với Redis.');
    const actual = new URL(session.public_url);
    const expected = new URL((demo ? '' : env.PUBLIC_URL) || base);
    if (actual.origin !== expected.origin) warn('Máy chủ đang dùng PUBLIC_URL khác cấu hình trên đĩa.');
    if (!demo && local.includes(actual.hostname))
      warn('QR hiện chỉ dùng được trên máy này. Xem hướng dẫn PUBLIC_URL trước khi in.');
    else if (!demo && actual.protocol !== 'https:') warn('Kiểm tra HTTPS trước khi vận hành trên mạng.');
  } catch {
    fail('Không nhận được phản hồi hợp lệ trên máy này. Kiểm tra cổng và npm run local:status.');
  }
}

console.log('Mộc Café · Kiểm tra ' + (demo ? 'quán mẫu' : 'quán thật'));
checkFiles();
await checkDb();
await checkRedis();
await checkHttp();
console.log('Hoàn tất · ' + errors + ' lỗi · ' + warnings + ' điểm cần lưu ý');
if (errors) process.exitCode = 1;
