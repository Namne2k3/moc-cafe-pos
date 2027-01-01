import { mkdirSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { digest } from '../common/lib/digest';
import { binding } from '../operations/runtime';
import { identity } from '../operations/identity';
import { cfg } from '../config/environment';
import { Db } from '../database/database.service';
import { AuthRepository } from '../modules/auth/auth.repository';
import { hashPassword, token } from '../modules/auth/password';

async function recover() {
  if (cfg.mode !== 'live' || !process.argv.includes('--confirm-reset')) {
    throw Error(
      'Chỉ chạy trên máy chủ khi chủ quán quên mật khẩu. Thêm --confirm-reset để vô hiệu mọi phiên của chủ quán và cấp lại quyền truy cập.',
    );
  }
  process.umask(0o077);
  const db = new Db();
  const auth = new AuthRepository(db);
  const temporary = cfg.credentials + '.' + randomUUID();
  try {
    const secret = token(18);
    const hash = await hashPassword(secret);
    await db.tx(
      async (tx) => {
        const owners = await auth.lockOwnersForRecovery(tx);
        if (owners.length !== 1) throw Error('Cần đúng một chủ quán đang hoạt động.');
        const [owner] = owners;
        if (identity && !(await binding(tx)).activated)
          throw Error('Cấp lại lời mời chủ quán qua Control.');
        const invite = owner.verified || identity ? undefined : token();
        mkdirSync('.local', { recursive: true, mode: 0o700 });
        writeFileSync(
          temporary,
          [
            'MỘC CAFÉ · KHÔI PHỤC TÀI KHOẢN CHỦ QUÁN',
            ...(invite
              ? [
                  cfg.publicUrl + '/#invite=' + invite,
                  'Xác minh email và tự đặt mật khẩu trong vòng 24 giờ.',
                ]
              : [
                  cfg.publicUrl,
                  'Tên đăng nhập    ' + owner.username,
                  'Mật khẩu tạm    ' + secret,
                  'Đổi mật khẩu ngay khi đăng nhập.',
                ]),
            'Không chia sẻ tệp này.',
          ].join('\n'),
          { flag: 'wx', mode: 0o600 },
        );
        await auth.resetOwnerPassword(tx, owner.id, hash, invite ? digest(invite) : undefined);
        await tx.audit(null, 'Khôi phục tài khoản chủ quán trên máy chủ', owner.username);
        renameSync(temporary, cfg.credentials);
      },
      { lock: true },
    );
    console.log('Đã cấp lại quyền truy cập cho chủ quán. Thông tin ở .local/truy-cap.txt.');
  } finally {
    rmSync(temporary, { force: true });
    await db.onModuleDestroy();
  }
}

if (require.main === module)
  void recover().catch((error) => {
    console.error(error instanceof Error ? error.message : 'Lỗi khôi phục.');
    process.exitCode = 1;
  });
