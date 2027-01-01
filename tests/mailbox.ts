import { readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function mailCode(email: string, purpose: string) {
  const dir = process.env.MOC_TEST_MAIL_DIR;
  if (!dir || process.env.MOC_TEST !== 'yes') throw Error('Thiếu hộp thư thử nghiệm.');
  for (let i = 0; i < 60; i++) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const data = JSON.parse(readFileSync(path, 'utf8'));
      if (data.email === email && data.purpose === purpose) {
        unlinkSync(path);
        if (!/^\d{6}$/.test(data.code)) throw Error('Mã sai định dạng.');
        return String(data.code);
      }
    }
    await delay(20);
  }
  throw Error('Không nhận được mã thử nghiệm.');
}
