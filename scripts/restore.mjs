import { config } from 'dotenv';
import { findBackup, loadDump } from './restore-lib.mjs';

config({ quiet: true });
const target = process.env.RECOVERY_DATABASE_URL;
if (!target || !process.argv[2])
  throw Error(
    'Chỉ định RECOVERY_DATABASE_URL tới DB mới, trống, sau đó chạy npm run restore -- /đường/dẫn/tệp.dump',
  );
const u = new URL(target);
if (
  !['postgresql:', 'postgres:'].includes(u.protocol) ||
  !u.username ||
  !u.pathname.slice(1) ||
  u.search ||
  u.hash ||
  !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)
)
  throw Error(
    'Đích phải là một PostgreSQL cục bộ riêng với cấu hình đầy đủ, không kèm tham số truy vấn.',
  );
for (const key of ['DATABASE_URL', 'DEMO_DATABASE_URL', 'TEST_DATABASE_URL']) {
  if (process.env[key] && new URL(process.env[key]).pathname === u.pathname)
    throw Error('Chọn tên DB mới, khác các DB đang sử dụng.');
}
const file = findBackup(process.argv[2]);
const env = {
  ...process.env,
  PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
  PGUSER: decodeURIComponent(u.username),
  PGPASSWORD: decodeURIComponent(u.password),
  PGPORT: u.port || '5432',
  PGHOST: u.hostname.replace(/^\[|\]$/g, ''),
  PGCONNECT_TIMEOUT: '5',
};
const summary = await loadDump({
  file,
  command: 'psql',
  args: ['-qAtX', '--no-password', '-v', 'ON_ERROR_STOP=on'],
  env,
  live: true,
});
console.log('✓ Khôi phục và đối chiếu dữ liệu quán thật trong DB mới', summary);
console.log(
  'Chưa đổi DATABASE_URL. Đã thu hồi phiên và tạm dừng nhận đơn QR, in, hóa đơn trên bản khôi phục.',
);
