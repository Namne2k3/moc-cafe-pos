import { spawnSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { 'local-version': { type: 'string' } } });
const version = values['local-version'];
if (version !== undefined && !/^\d+\.\d+\.\d+$/.test(version)) {
  throw Error('Dùng --local-version với phiên bản x.y.z có sẵn trên máy.');
}
const id = 'moc-check-' + randomUUID();
const image = version ? 'moc-local/shop:' + version : id + ':local';
const db = id + '-db';
const redis = id + '-redis';
const app = id + '-app';
const network = ['--network', id];
const secret = () => randomBytes(24).toString('hex');
const password = secret();
const redisPassword = secret();
const hardened = ['--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges'];

const shop = {
  MOC_SMOKE: id,
  DATABASE_URL: 'postgresql://cafe:' + password + '@db:5432/cafe',
  REDIS_URL: 'redis://:' + redisPassword + '@redis:6379',
  MOC_MANAGED: '1',
  MOC_SITE_ID: randomUUID(),
  MOC_PLACEMENT_ID: randomUUID(),
  MOC_GENERATION: '1',
  MOC_VERSION: version ?? '0.1.0',
  PUBLIC_URL: 'http://127.0.0.1:4290',
};
function docker(args, options = {}) {
  const result = spawnSync('docker', args, { encoding: 'utf8', timeout: 120000, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (result.stderr) console.error(result.stderr.trim());
    throw Error('Docker không hoàn tất bước ' + args[0]);
  }
  return result.stdout?.trim();
}
function checkRelease() {
  const inspected = JSON.parse(docker(['image', 'inspect', image]))[0];
  assert.equal(inspected.Config.User, 'node');
  assert.deepEqual(inspected.Config.Cmd, ['node', 'dist/api/main.js']);
  assert.equal(inspected.Config.Labels['vn.moc.service'], 'shop');
  assert.equal(inspected.Config.Labels['vn.moc.version'], shop.MOC_VERSION);
  shop.MOC_IMAGE_DIGEST = inspected.Id;
  // The release script and Agent probe migration metadata without a network or DB.
  shop.MOC_SMOKE_SCHEMA_REF = docker([
    'run',
    '--rm',
    '--pull',
    'never',
    '--network',
    'none',
    ...hardened,
    '--memory',
    '128m',
    '--pids-limit',
    '50',
    '--entrypoint',
    'node',
    inspected.Id,
    '-e',
    `const fs = require("node:fs");
     for (const path of ["package.json", "dist/web/index.html", "apps/api/fonts/BeVietnamPro-Regular.ttf", "docs/Tabler-LICENSE"])
       fs.accessSync(path, fs.constants.R_OK);
     const i = require("./dist/api/operations/identity.js");
     console.log(i.schemaRef(i.migrations()))`,
  ]);
  assert.match(shop.MOC_SMOKE_SCHEMA_REF, /^[a-f0-9]{64}$/);
  console.log('✓ Nhãn phát hành, tài khoản, lệnh mặc định và mã lược đồ khi ngắt mạng');
}

function provisionDatabase() {
  // Match the Agent's database owner. The shop must migrate without superuser access.
  docker(
    [
      'exec',
      '-i',
      '-e',
      'SHOP_PASSWORD',
      db,
      'psql',
      '-X',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'moc_owner',
      '-d',
      'cafe',
    ],
    {
      env: { ...process.env, SHOP_PASSWORD: password },
      input: [
        '\\getenv shop_password SHOP_PASSWORD',
        'BEGIN;',
        "CREATE ROLE cafe LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'shop_password';",
        'ALTER DATABASE cafe OWNER TO cafe;',
        'COMMIT;',
        '',
      ].join('\n'),
    },
  );
}

async function ready(container, ...command) {
  for (let i = 0; i < 60; i++) {
    const result = spawnSync('docker', ['exec', container, ...command], {
      stdio: 'ignore',
      timeout: 5000,
    });
    if (result.status === 0) return;
    await delay(500);
  }
  throw Error('Dịch vụ thử nghiệm chưa khởi động được ' + container);
}
const cleanup = [];
try {
  const scenario = readFileSync('tests/managed.scenario.mjs', 'utf8');
  // An existing release belongs to Control. Inspect it and run its image ID, never retag or delete it.
  if (!version) {
    docker(
      [
        'build',
        '-t',
        image,
        '--label',
        'vn.moc.service=shop',
        '--label',
        'vn.moc.version=' + shop.MOC_VERSION,
        '.',
      ],
      { stdio: 'inherit', timeout: 1200000 },
    );
    cleanup.push(['image', 'rm', image]);
  }
  checkRelease();
  docker(['network', 'create', '--internal', id]);
  cleanup.push(['network', 'rm', id]);
  docker(
    [
      'run',
      '--rm',
      '-d',
      '--name',
      db,
      ...network,
      '--network-alias',
      'db',
      '-e',
      'POSTGRES_DB=cafe',
      '-e',
      'POSTGRES_USER=moc_owner',
      '-e',
      'POSTGRES_PASSWORD',
      'postgres:16-alpine',
    ],
    { env: { ...process.env, POSTGRES_PASSWORD: secret() } },
  );
  cleanup.push(['rm', '-fv', db]);
  docker(
    [
      'run',
      '--rm',
      '-d',
      '--name',
      redis,
      ...network,
      '--network-alias',
      'redis',
      '-e',
      'REDISCLI_AUTH',
      'redis:8-alpine',
      'redis-server',
      '--user',
      'default',
      'on',
      '#' + createHash('sha256').update(redisPassword).digest('hex'),
      '~*',
      '&*',
      '+ping',
      '+hello',
      '+info',
      '+client|setinfo',
      '+subscribe',
      '+unsubscribe',
      '+publish',
      '+eval',
      '+incr',
      '+expire',
      '+quit',
    ],
    { env: { ...process.env, REDISCLI_AUTH: redisPassword } },
  );
  cleanup.push(['rm', '-fv', redis]);
  await Promise.all([
    ready(db, 'pg_isready', '-h', '127.0.0.1', '-U', 'moc_owner', '-d', 'cafe'),
    ready(redis, 'redis-cli', '-e', 'ping'),
  ]);
  provisionDatabase();
  // No host port, .env file, bind mount or existing database is used by this test.
  cleanup.push(['rm', '-fv', app]);
  docker(
    [
      'run',
      '--rm',
      '--pull',
      'never',
      '-i',
      '--name',
      app,
      ...network,
      ...hardened,
      '--tmpfs',
      '/tmp:noexec,nosuid,size=32m',
      '--pids-limit',
      '200',
      '--memory',
      '640m',
      ...Object.keys(shop).flatMap((key) => ['-e', key]),
      shop.MOC_IMAGE_DIGEST,
      'node',
      '--input-type=module',
      '-',
    ],
    { env: { ...process.env, ...shop }, input: scenario, stdio: ['pipe', 'inherit', 'inherit'] },
  );
  cleanup.pop(); // --rm already removed the app after a successful run
} finally {
  for (const args of cleanup.reverse()) {
    const result = spawnSync('docker', args, { encoding: 'utf8', timeout: 30000 });
    if (result.status !== 0 && !result.stderr?.includes('No such container')) {
      process.exitCode = 1;
      console.error('Kiểm tra lại tài nguyên tạm', args.at(-1), result.stderr);
    }
  }
}
