// Run via npm run test:managed inside the throwaway image only.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const env = process.env;
assert.ok(env.MOC_SMOKE?.startsWith('moc-check-') && new URL(env.DATABASE_URL).hostname === 'db');
assert.notEqual(process.getuid(), 0);
const site = { siteId: env.MOC_SITE_ID, placementId: env.MOC_PLACEMENT_ID, generation: 1 };
const job = (fence, specRev) => ({ ...site, jobId: randomUUID(), fence, specRev });
const validUntil = new Date(Date.now() + 86400000).toISOString();
const invitation = () => randomBytes(32).toString('base64url');
const init = job(1, 1);
const details = { name: 'Quán thử Mộc', invite: invitation(), plan: 'CAFE', validUntil };

function manage(action, task, error) {
  const result = spawnSync(process.execPath, ['dist/api/operations/manage.js'], {
    input: JSON.stringify({ action, ...task }),
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(
    result.status,
    error ? 1 : 0,
    action + ' failed ' + (result.error?.message || result.stdout),
  );
  const value = JSON.parse(result.stdout);
  if (error) assert.deepEqual(value, { ok: false, code: error });
  else if (action !== 'inspect') assert.deepEqual(value, { ok: true });
  return value;
}

let cookie = '';
async function api(path, body, expected = 200) {
  const response = await fetch(env.PUBLIC_URL + '/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Moc-App': '1',
      'Idempotency-Key': randomUUID(),
      Origin: env.PUBLIC_URL,
      Cookie: cookie,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, expected, path + ' HTTP ' + response.status);
  if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
  return response.json();
}

async function waitForShop(server) {
  for (let i = 0; i < 60; i++) {
    assert.equal(server.exitCode, null, 'NestJS stopped');
    const status = await api('health').catch(() => null);
    if (status?.status === 'ok') return status;
    await delay(250);
  }
  throw Error('Quá thời gian chờ API và Redis');
}

manage('init', { ...init, ...details });
manage('init', { ...init, ...details });
manage('init', { ...job(2, 1), ...details }, 'EXISTING_VOLUME');
manage('inspect', { ...init, generation: 2 }, 'WRONG_GENERATION');
manage('inspect', { ...init, placementId: randomUUID() }, 'WRONG_GENERATION');
const before = manage('inspect', init);
assert.equal(before.maintenance, true);
assert.equal(before.activated, false);
assert.match(before.schemaRef, /^[a-f0-9]{64}$/);
assert.equal(before.schemaRef, env.MOC_SMOKE_SCHEMA_REF);
manage('exit', init);
console.log('✓ Cấp quán, chạy lại cùng lệnh, chặn nhầm máy và dữ liệu đã có');

const standalone = spawnSync(process.execPath, ['dist/api/main.js'], {
  env: { ...env, MOC_MANAGED: '', MOC_PLACEMENT_ID: '' },
  encoding: 'utf8',
  timeout: 10000,
});
assert.equal(standalone.status, 1);
assert.match(standalone.stderr, /Thiếu danh tính máy/);
const socket = '/tmp/otp.sock';
let message;
const mail = createServer(async (req, res) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  message = JSON.parse(text);
  res.writeHead(req.url === '/otp' ? 204 : 404).end();
});
mail.listen(socket);
await once(mail, 'listening');
const server = spawn(process.execPath, ['dist/api/main.js'], {
  stdio: 'inherit',
  env: { ...env, MOC_MAIL_SOCKET: socket },
});
try {
  const health = await waitForShop(server);
  assert.equal(health.placementId, site.placementId);
  assert.equal(health.version, env.MOC_VERSION);
  assert.equal(health.maintenance, false);
  assert.equal(health.redis, 'ok');
  assert.equal(health.postgres, 'ok');
  assert.equal(health.worker, 'ok');
  const home = await fetch(env.PUBLIC_URL);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /id="root"/);
  assert.equal((await api('auth/session')).name, details.name);
  const replacement = { ...job(2, 1), invite: invitation() };
  manage('renew-invite', replacement);
  const password = invitation();
  if ((await api('auth/session')).mailEnabled === undefined) {
    // A previously signed local release can still be checked by --local-version.
    await api('auth/activate', { invite: details.invite, password }, 403);
    const credentials = { invite: replacement.invite, password };
    assert.equal((await api('auth/activate', credentials)).role, 'owner');
    await api('auth/activate', credentials, 403);
  } else {
    const input = {
      purpose: 'activate',
      email: 'owner@example.test',
      name: 'Chủ quán thử',
      username: 'chuquan',
      invite: replacement.invite,
    };
    await api('auth/activate', { invite: input.invite, password }, 400);
    await api('auth/email', { ...input, invite: details.invite }, 403);
    const { challenge } = await api('auth/email', input);
    assert.equal(message.email, input.email);
    assert.equal(message.purpose, 'activate');
    assert.match(message.code, /^\d{6}$/);
    const finish = { challenge, password, code: message.code };
    await api(
      'auth/activate',
      { ...finish, code: message.code === '111111' ? '222222' : '111111' },
      400,
    );
    const owner = await api('auth/activate', finish);
    assert.equal(owner.role, 'owner');
    assert.equal(owner.username, input.username);
    await api('auth/activate', finish, 400);
    await api('auth/invitation', { invite: input.invite }, 403);
    await api('auth/logout', {});
    await api('auth/login', { username: input.email, password });
  }
  assert.equal((await api('auth/session')).user.role, 'owner');
  manage('renew-invite', { ...job(3, 1), invite: invitation() }, 'INVITE_DISABLED');
  console.log('✓ Giao diện, API, Redis, từ chối khởi động độc lập và kích hoạt đúng một lần');

  const shift = await api('shifts/open', { opening_cash: 0 }, 201);
  const upgrade = job(3, 2);
  manage('enter', upgrade, 'SHIFT_OPEN');
  assert.deepEqual(manage('inspect', upgrade).blockers, ['SHIFT_OPEN']);
  await api('shifts/close', { shift_id: shift.id, counted_cash: 0, note: '' }, 201);
  manage('enter', upgrade);
  assert.equal((await api('health')).maintenance, true);
  await api('shifts/open', { opening_cash: 0 }, 409);
  manage('exit', init, 'STALE_FENCE');
  manage('migrate', upgrade);
  manage('exit', upgrade);
  manage('migrate', upgrade, 'NOT_IN_MAINTENANCE');
  const config = { ...job(4, 3), plan: 'PRO', validUntil };
  manage('config', config);
  manage('config', config, 'STALE_CONFIG');
  const current = manage('inspect', config);
  assert.equal(current.schemaRef, before.schemaRef);
  assert.equal(current.activated, true);
  assert.equal(current.maintenance, false);
  assert.equal(current.plan, 'PRO');
  assert.equal(current.spec_rev, 3);
  assert.deepEqual(current.blockers, []);
  assert.equal((await api('auth/session')).user.role, 'owner');
  console.log('✓ Chặn nâng cấp khi mở ca, bảo trì, migration, loại lệnh cũ và đồng bộ gói');
} finally {
  server.kill('SIGTERM');
  mail.close();
}
