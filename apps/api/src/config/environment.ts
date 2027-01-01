import { tunnelOrigin } from '../operations/local-domain';
import { z } from 'zod';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { type InvoiceConfig } from '../infrastructure/invoicing/invoice.client';
import { type Paper } from '../infrastructure/printing/thermal-printer';

config({ quiet: true });

process.env.TZ = 'Asia/Ho_Chi_Minh';

const env = process.env;

const test = env.NODE_ENV === 'test' && env.MOC_TEST === 'yes';

const demo = !test && process.argv.includes('--demo');

const mode = test ? 'test' : demo ? 'demo' : 'live';

const port = Number(test ? env.TEST_PORT || 4292 : demo ? env.DEMO_PORT || 4291 : env.PORT || 4290);

const url = test ? env.TEST_DATABASE_URL : demo ? env.DEMO_DATABASE_URL : env.DATABASE_URL;

const host = mode === 'live' ? env.HOST || '127.0.0.1' : '127.0.0.1';

const publicUrl = new URL(
  mode === 'live' && env.PUBLIC_URL ? env.PUBLIC_URL : 'http://127.0.0.1:' + port,
).origin;

if (!url || !env.REDIS_URL)
  throw Error('Thiếu URL kết nối. Chạy npm run setup hoặc cấu hình .env riêng.');

if (mode !== 'live' && (!new URL(url).pathname.endsWith('_' + mode) || url === env.DATABASE_URL))
  throw Error('Quán mẫu và kiểm thử phải sử dụng CSDL riêng, đúng hậu tố.');

if (mode === 'live' && /_(demo|test)$/.test(new URL(url).pathname))
  throw Error('Không được chạy quán thật trên CSDL mẫu.');

if (!/^https?:/.test(publicUrl)) throw Error('PUBLIC_URL không hợp lệ.');

function invoiceConfig(): InvoiceConfig | undefined {
  const value = env.EINVOICE_MODE;
  if (mode !== 'live' || !value || value === 'off') return;
  if (!['sandbox', 'production'].includes(value) || env.INVOICE_URL)
    throw Error('Chỉ chọn một kết nối hóa đơn. EINVOICE_MODE có thể là off, sandbox hoặc production.');
  const parsed = z
    .object({
      mode: z.enum(['sandbox', 'production']),
      provider: z.uuid(),
      clientId: z.string().min(1).max(256),
      clientSecret: z.string().min(1).max(1024),
      series: z.string().regex(/^[A-Za-z0-9]{3,20}$/),
      store: z.uuid().optional(),
    })
    .safeParse({
      mode: value,
      provider: env.EINVOICE_PROVIDER_ID,
      clientId: env.EINVOICE_CLIENT_ID,
      clientSecret: env.EINVOICE_CLIENT_SECRET,
      series: env.EINVOICE_SERIES,
      store: env.EINVOICE_STORE_XID || undefined,
    });
  if (!parsed.success) throw Error('Kiểm tra thông số EINVOICE_* trên máy chủ.');
  return parsed.data;
}

if (env.MOC_TEST_MAIL_DIR && !test) throw Error('Chỉ dùng hộp thư giả trong môi trường kiểm thử.');
function mailConfig() {
  if (demo) return {};
  if (test) return { testDir: env.MOC_TEST_MAIL_DIR };
  const file = env.MOC_MAIL_FILE,
    socket = env.MOC_MAIL_SOCKET;
  if ((file && socket) || (file && !file.startsWith('/')) || (socket && !socket.startsWith('/')))
    throw Error('Kiểm tra cài đặt gửi mã email.');
  return { file, socket };
}
export const mail = mailConfig();
export const mailEnabled = !!(mail.file || mail.socket || mail.testDir);

const paper = Number(env.PAPER_MM || 80);

if (![58, 80].includes(paper)) throw Error('PAPER_MM cần là 58 hoặc 80.');

export const cfg = {
  mode: mode as 'test' | 'demo' | 'live',
  demo,
  test,
  port,
  host,
  publicUrl,
  tunnelUrl: tunnelOrigin(publicUrl, env.MOC_TUNNEL_DOMAIN, mode === 'live' && env.MOC_MANAGED === '1'),
  secure: publicUrl.startsWith('https:'),
  databaseUrl: url,
  redisUrl: env.REDIS_URL,
  prefix: (env.REDIS_PREFIX || 'moc') + ':' + mode + ':',
  cookie: 'moc_' + mode,
  webRoot: resolve('dist/web'),
  credentials: resolve('.local/truy-cap.txt'),
  sepay: demo ? '' : env.SEPAY_SECRET || '',
  invoice: demo ? '' : env.INVOICE_URL || '',
  invoiceToken: demo ? '' : env.INVOICE_TOKEN || '',
  printer: demo ? '' : env.PRINT_URL || '',
  printToken: demo ? '' : env.PRINT_TOKEN || '',
  paper: paper as Paper,
  cups: {
    kitchen: mode === 'live' ? env.CUPS_KITCHEN_PRINTER || '' : '',
    receipt: mode === 'live' ? env.CUPS_RECEIPT_PRINTER || '' : '',
  },
  direct: invoiceConfig(),
  backups: mode === 'live' && env.AUTO_BACKUP !== 'false',
  proxy: mode === 'live' && env.TRUST_PROXY === 'loopback',
};

for (const dest of [cfg.printer, cfg.invoice].filter(Boolean)) {
  const u = new URL(dest);
  if (
    u.protocol !== 'https:' &&
    !(u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname))
  )
    throw Error('Đích tích hợp phải dùng HTTPS hoặc loopback.');
}

export const canInvoice = Boolean(cfg.direct || (cfg.invoice && cfg.invoiceToken));

export const canPrint = Boolean(cfg.printer && cfg.printToken);

export const outputs = {
  kitchen: cfg.cups.kitchen ? 'CUPS' : canPrint ? 'HTTP' : '',
  receipt: cfg.cups.receipt ? 'CUPS' : canPrint ? 'HTTP' : '',
  invoice: cfg.direct
    ? 'SePay · ' + (cfg.direct.mode === 'sandbox' ? 'Thử nghiệm' : 'Phát hành thật')
    : canInvoice
      ? 'HTTP'
      : '',
  paper: cfg.paper,
};

export function sessionCookie(req: { headers: { host?: string } }) {
  if (cfg.tunnelUrl && cfg.tunnelUrl === 'https://' + req.headers.host)
    return { name: '__Host-' + cfg.cookie, secure: true };
  return { name: cfg.cookie, secure: cfg.secure };
}
