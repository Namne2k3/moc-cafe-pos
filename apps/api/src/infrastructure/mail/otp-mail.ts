import { relay } from './relay';
import { ServiceUnavailableException } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { closeSync, constants, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createTransport } from 'nodemailer';
import { z } from 'zod';

const credential = z.strictObject({
  user: z.email().max(254),
  password: z
    .string()
    .transform((v) => v.replace(/\s/g, ''))
    .pipe(z.string().length(16)),
});
export const emailAddress = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const emailCode = z.string().regex(/^\d{6}$/);
export const makeCode = () => randomInt(1_000_000).toString().padStart(6, '0');
export const purposes = {
  activate: 'kích hoạt tài khoản',
  bind: 'xác minh email',
  reset: 'đặt lại mật khẩu',
};
export type Purpose = keyof typeof purposes;
export type MailSettings = { socket?: string; file?: string; testDir?: string };
export function mailUnavailable() {
  return new ServiceUnavailableException(
    'Chưa gửi được email. Vui lòng thử lại sau hoặc liên hệ quản trị viên.',
  );
}
function gmail(path: string) {
  if (!isAbsolute(path)) throw mailUnavailable();
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const s = fstatSync(fd);
    if (!s.isFile() || s.uid !== process.getuid?.() || s.mode & 0o077 || s.size > 4096 || s.nlink !== 1)
      throw mailUnavailable();
    return credential.parse(JSON.parse(readFileSync(fd, 'utf8')));
  } finally {
    closeSync(fd);
  }
}

// This adapter accepts only predefined OTP messages. No link, credentials or code in application logs.
export async function sendCode(
  config: MailSettings,
  to: string,
  purpose: Purpose,
  code: string,
  product: 'Control' | 'POS',
) {
  try {
    const email = emailAddress.parse(to);
    emailCode.parse(code);
    const subject = 'Mộc Café ' + product + ' · Mã ' + purposes[purpose];
    const text = [
      'Mã ' + purposes[purpose] + ' của bạn là',
      '',
      code,
      '',
      'Mã có hiệu lực trong 10 phút và chỉ dùng một lần. Không chia sẻ mã này với bất kỳ ai.',
      'Nếu bạn không yêu cầu mã, hãy bỏ qua thư này.',
      '',
      'Mộc Café ' + product,
    ].join('\n');
    if (config.testDir) {
      writeFileSync(
        join(config.testDir, randomUUID() + '.json'),
        JSON.stringify({ email, purpose, code, subject, text }),
        { mode: 0o600, flag: 'wx' },
      );
      return;
    }
    if (config.socket) return await relay(config.socket, email, code, purpose);
    if (!config.file) throw mailUnavailable();
    const { user, password } = gmail(config.file);
    const client = createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user, pass: password },
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 12000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    const result = await client.sendMail({
      from: { name: 'Mộc Café ' + product, address: user },
      to: email,
      subject,
      text,
    });
    if (!result.accepted.length) throw mailUnavailable();
  } catch {
    throw mailUnavailable();
  }
}
