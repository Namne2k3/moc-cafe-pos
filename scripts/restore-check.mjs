import { config } from 'dotenv';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { findBackup, loadDump } from './restore-lib.mjs';
import { setTimeout as delay } from 'node:timers/promises';
config({ quiet: true });
const file = findBackup(process.argv[2]);
const name = 'moc-restore-' + randomBytes(6).toString('hex');
const docker = (args, opts = {}) => execFileSync('docker', args, { encoding: 'utf8', ...opts });
const image = process.env.RESTORE_IMAGE || 'postgres:16-alpine';
const psql = [
  'exec',
  '-i',
  name,
  'psql',
  '-qAtX',
  '-v',
  'ON_ERROR_STOP=on',
  '-U',
  'postgres',
  '-d',
  'postgres',
];
let created = false;
try {
  docker([
    'run',
    '--rm',
    '-d',
    '--name',
    name,
    '--network',
    'none',
    '-e',
    'POSTGRES_HOST_AUTH_METHOD=trust',
    '-e',
    'TZ=Asia/Ho_Chi_Minh',
    image,
  ]);
  created = true;
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      docker(['exec', name, 'pg_isready', '-q', '-U', 'postgres', '-h', '127.0.0.1'], {
        stdio: 'ignore',
      });
      ready = true;
      break;
    } catch {
      await delay(500);
    }
  }
  if (!ready) throw Error('Không khởi động được PostgreSQL kiểm tra.');
  const summary = await loadDump({ file, command: 'docker', args: psql });
  console.log('✓ Khôi phục trong container cô lập và đối chiếu thành công', summary);
} finally {
  if (created) docker(['rm', '-f', name], { stdio: 'ignore' });
}
