// Trình khởi chạy cục bộ cho Linux. npm start và npm run start:demo chạy được ở terminal khác.
import { config } from 'dotenv';
import { spawn, execFileSync } from 'node:child_process';
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  openSync,
  closeSync,
  rmSync,
  readlinkSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
config({ quiet: true });
process.umask(0o077);
if (process.platform !== 'linux')
  throw Error('Dùng npm start hoặc npm run start:demo trên máy không chạy Linux.');
const command = process.argv[2] || 'start';
if (!['start', 'stop', 'status', 'restart'].includes(command))
  throw Error('Chọn start, stop, restart hoặc status.');
const modes = process.argv.includes('--demo-only')
  ? ['demo']
  : process.argv.includes('--live-only')
    ? ['live']
    : ['live', 'demo'];
mkdirSync('.local', { mode: 0o700, recursive: true });
const file = resolve('dist/api/main.js');
function alive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 1) return false;
  try {
    const args = readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\0');
    return readlinkSync('/proc/' + pid + '/cwd') === process.cwd() && args[1] === file;
  } catch {
    return false;
  }
}
function portFree(host, port) {
  return new Promise((yes, no) => {
    const socket = createServer();
    socket.once('error', () => no(Error('Cổng ' + port + ' đã có dịch vụ. Không tắt tiến trình lạ.')));
    socket.listen(port, host, () => socket.close(yes));
  });
}
async function service(mode) {
  const state = '.local/' + mode + '.pid';
  const log = '.local/' + mode + '.log';
  const demo = mode === 'demo',
    port = Number(demo ? process.env.DEMO_PORT || 4291 : process.env.PORT || 4290);
  const host = demo ? '127.0.0.1' : process.env.HOST || '127.0.0.1';
  const url = 'http://127.0.0.1:' + port;
  let pid = existsSync(state) ? Number(readFileSync(state, 'utf8')) : 0;
  if (command === 'stop' || command === 'restart') {
    if (alive(pid)) {
      process.kill(pid, 'SIGTERM');
      for (let i = 0; i < 50 && alive(pid); i++) await delay(100);
      if (alive(pid)) throw Error('Chưa dừng được máy chủ ' + mode);
    }
    rmSync(state, { force: true });
    if (command === 'stop') {
      console.log('Đã dừng ' + mode);
      return;
    }
  }
  if (command === 'status' || alive(pid)) {
    console.log(mode + ' · ' + (alive(pid) ? url + ' · PID ' + pid : 'Đã dừng'));
    return;
  }
  if (!existsSync(file) || !existsSync('dist/web/index.html')) throw Error('Chạy npm run build trước.');
  await portFree(host, port);
  const fd = openSync(log, 'a', 0o600);
  const child = spawn(process.execPath, [file, ...(demo ? ['--demo'] : [])], {
    detached: true,
    stdio: ['ignore', fd, fd],
    env: { ...process.env, NODE_ENV: 'production' },
  });
  closeSync(fd);
  child.unref();
  pid = child.pid;
  writeFileSync(state, String(pid), { mode: 0o600 });
  for (let i = 0; i < 80; i++) {
    if (!alive(pid)) break;
    try {
      const health = await fetch(url + '/api/health', { signal: AbortSignal.timeout(1000) });
      if (health.ok) {
        console.log('✓ ' + mode + ' · ' + url + ' · PID ' + pid);
        return;
      }
    } catch {}
    await delay(250);
  }
  throw Error('Máy chủ chưa sẵn sàng. Xem ' + log);
}
if (['start', 'restart'].includes(command) && process.env.USE_EXISTING === 'false') {
  execFileSync('docker', ['compose', 'up', '-d', '--wait'], { stdio: 'inherit' });
}
for (const mode of modes) await service(mode);
