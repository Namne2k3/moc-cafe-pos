import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config } from 'dotenv';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import pg from 'pg';
import assert from 'node:assert/strict';

config({ quiet: true });
const connectionString = process.env.TEST_DATABASE_URL;
if (
  !connectionString ||
  !new URL(connectionString).pathname.endsWith('_test') ||
  connectionString === process.env.DATABASE_URL
)
  throw Error('TEST_DATABASE_URL cần trỏ đến database thử riêng đuôi _test.');
const db = new pg.Client({ connectionString });
const schema = 'run_' + randomBytes(8).toString('hex');
const e2e = process.argv.includes('--browser');
const port = Number(process.env.TEST_PORT || 4292);
const secret = randomBytes(32).toString('hex');
const mailFolder = mkdtempSync(join(tmpdir(), 'moc-pos-mail-'));
const env = {
  ...process.env,
  NODE_ENV: 'test',
  MOC_TEST_MAIL_DIR: mailFolder,
  MOC_MAIL_FILE: undefined,
  MOC_MAIL_SOCKET: undefined,
  MOC_TEST: 'yes',
  MOC_TEST_SCHEMA: schema,
  REDIS_PREFIX: 'integration-' + schema,
  TEST_PORT: String(port),
  TEST_OWNER_PASSWORD: randomBytes(16).toString('hex'),
  SEPAY_SECRET: e2e ? '' : secret,
  CUPS_KITCHEN_PRINTER: '',
  CUPS_RECEIPT_PRINTER: '',
  EINVOICE_MODE: 'off',
  PRINT_URL: '',
  PRINT_TOKEN: '',
  INVOICE_URL: '',
  INVOICE_TOKEN: '',
  AUTO_BACKUP: 'false',
};
let errors = '';
let api, receiver, runner;
let stop = false;
function interrupt() {
  stop = true;
  runner?.kill('SIGTERM');
  api?.kill('SIGTERM');
}
process.on('SIGINT', interrupt);
process.on('SIGTERM', interrupt);
try {
  await db.connect();
  await db.query('CREATE SCHEMA ' + schema);
  if (!e2e) {
    const jobs = new Map();
    receiver = createServer(async (req, res) => {
      if (req.method === 'GET') {
        res.end(JSON.stringify([...jobs.keys()]));
        return;
      }
      let data = '';
      for await (const chunk of req) data += chunk;
      const payload = JSON.parse(data);
      if (
        req.headers.authorization !== 'Bearer ' + secret ||
        req.headers['idempotency-key'] !== payload.event_id
      ) {
        res.writeHead(403);
        res.end();
        return;
      }
      jobs.set(payload.event_id, true);
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          id: 'ACK-' + payload.event_id,
          lookup_url: 'https://example.test/invoices/' + payload.event_id,
        }),
      );
    });
    receiver.listen(0, '127.0.0.1');
    await once(receiver, 'listening');
    env.INVOICE_URL = 'http://127.0.0.1:' + receiver.address().port;
    env.INVOICE_TOKEN = secret;
    env.PRINT_URL = env.INVOICE_URL;
    env.PRINT_TOKEN = secret;
  }
  api = spawn(process.execPath, ['dist/api/main.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  api.stderr.on('data', (b) => {
    errors += b.toString();
    process.stderr.write(b);
  });
  const ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Máy chủ thử không khởi động.')), 30000);
    api.stdout.on('data', (b) => {
      if (b.toString().includes('Mộc Café · test')) {
        clearTimeout(timer);
        resolve(true);
      }
    });
    api.once('exit', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
  assert.ok(ready, 'API kiểm thử thoát sớm');
  const args = e2e
    ? ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(3)]
    : ['--import', 'tsx', '--test', 'tests/api.integration.ts'];
  runner = spawn(process.execPath, args, { env, stdio: 'inherit' });
  const [code] = await once(runner, 'exit');
  if (code !== 0 || stop || errors) process.exitCode = 1;
} finally {
  if (api && api.exitCode === null && api.signalCode === null) {
    api.kill('SIGTERM');
    await once(api, 'exit');
  }
  receiver?.close();
  rmSync(mailFolder, { recursive: true, force: true });
  try {
    await db.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
  } finally {
    await db.end();
  }
}
