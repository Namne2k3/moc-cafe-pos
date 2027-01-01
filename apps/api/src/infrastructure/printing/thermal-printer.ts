import PDFDocument from 'pdfkit';
import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { methods, services } from '#shared/model';
import { zone } from '#shared/domain';
import { type Ticket, receiptOf } from '../receipts/ticket';

export type Paper = 58 | 80;

const number = (n: number) => n.toLocaleString('vi-VN');

const stamp = (d: string) =>
  new Date(d).toLocaleString('vi-VN', {
    timeZone: zone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

type Text = {
  value: string;
  size: number;
  bold: boolean;
  align: 'left' | 'center' | 'right';
  x: number;
  width: number;
};

type Row = { height: number; text: Text[]; line?: boolean };

const clean = (value: string) =>
  value
    .normalize('NFC')
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Measure each row with the same embedded Vietnamese font used for drawing.
// Long orders paginate between rows so the quantity and price stay together.
export async function thermalPDF(snapshot: Ticket, kitchen: boolean, paper: Paper): Promise<Buffer> {
  const { store, ticket: t } = snapshot;
  const doc = new PDFDocument({
    autoFirstPage: false,
    margin: 0,
    info: { Title: 'Mộc Café #' + t.number, Author: store.name },
  });
  const data: Buffer[] = [];
  const pdf = new Promise<Buffer>((accept, reject) => {
    doc.on('data', (b) => data.push(b));
    doc.on('end', () => accept(Buffer.concat(data)));
    doc.on('error', reject);
  });
  const width = (paper * 72) / 25.4,
    margin = paper === 58 ? 11 : 13;
  const inner = width - 2 * margin;
  const base = paper === 58 ? 8.4 : 9.5;
  doc.registerFont('normal', resolve('apps/api/fonts/BeVietnamPro-Regular.ttf'));
  doc.registerFont('strong', resolve('apps/api/fonts/BeVietnamPro-Bold.ttf'));
  const rows: Row[] = [];
  const font = (txt: Text) => doc.font(txt.bold ? 'strong' : 'normal').fontSize(txt.size);
  function row(...parts: Text[]) {
    const heights = parts.map((p) => font(p).heightOfString(p.value, { width: p.width, lineGap: 1 }));
    rows.push({ height: Math.ceil(Math.max(...heights)) + 3, text: parts });
  }
  function text(value: string, size = base, bold = false, align: Text['align'] = 'left') {
    if (value) row({ value: clean(value), size, bold, align, x: 0, width: inner });
  }
  function pair(label: string, value: string, bold = false, size = base) {
    const right: Text = { value, size, bold, align: 'right', x: 0, width: inner };
    right.width = Math.ceil(font(right).widthOfString(value)) + 1;
    if (right.width >= inner * 0.66) {
      text(label, size, bold);
      text(value, size, bold, 'right');
      return;
    }
    right.x = inner - right.width;
    row({ value: clean(label), size, bold, align: 'left', x: 0, width: right.x - 4 }, right);
  }
  const rule = () => rows.push({ height: 9, line: true, text: [] });
  text(store.name, base + 3, true, 'center');
  if (!kitchen) {
    text(store.address, base - 1, false, 'center');
    text(store.phone, base, false, 'center');
  }
  const paid = 'paid_at' in t && t.paid_at;
  const refunded = 'refunded_at' in t && t.refunded_at;
  text(
    kitchen
      ? 'PHIẾU PHA CHẾ'
      : refunded
        ? 'PHIẾU HOÀN TIỀN'
        : paid
          ? 'PHIẾU THANH TOÁN'
          : t.state === 'cancelled'
            ? 'ĐƠN ĐÃ HỦY'
            : 'PHIẾU TẠM TÍNH',
    base + 1,
    true,
    'center',
  );
  text(
    '#' + t.number + ' · ' + (t.table_name || services[t.service]),
    base + (kitchen ? 5 : 2),
    true,
    'center',
  );
  text(stamp(refunded || paid || t.created_at), base, false, 'center');
  rule();
  for (const item of t.items) {
    const itemName = item.name + (item.variant ? ' · ' + item.variant : '');
    if (kitchen) text(item.qty + ' × ' + itemName, base + 3, true);
    else {
      text(itemName, base, true);
      pair(item.qty + ' × ' + number(item.price), number(item.qty * item.price));
    }
    if (item.note) text('• ' + item.note, kitchen ? base + 1 : base, kitchen);
    if (kitchen) rule();
  }
  if (t.note) text('Ghi chú · ' + t.note, base + 1, true);
  if (!kitchen) {
    const o = receiptOf(snapshot);
    rule();
    pair('Tạm tính', number(o.subtotal));
    if (o.discount) pair('Giảm giá', '−' + number(o.discount));
    pair('TỔNG CỘNG', number(o.total) + ' ₫', true, base + 1);
    for (const p of o.payments)
      pair((p.amount < 0 ? 'Hoàn ' : '') + methods[p.method], number(p.amount));
    const back = o.payments.reduce((s, p) => s + ((p.tendered ?? p.amount) - p.amount), 0);
    if (back > 0) pair('Trả lại', number(back));
    if (o.points_earned && paid && !refunded) text('Tích ' + o.points_earned + ' điểm');
    rule();
    text(store.footer, base, false, 'center');
    text('Phiếu nội bộ · Không thay thế hóa đơn điện tử', base - 1, false, 'center');
  }
  const pages: { height: number; rows: Row[] }[] = [];
  for (const r of rows) {
    let page = pages.at(-1);
    if (!page || page.height + r.height > 780) {
      page = { height: margin * 2, rows: [] };
      pages.push(page);
    }
    page.rows.push(r);
    page.height += r.height;
  }
  for (const [index, page] of pages.entries()) {
    doc.addPage({ size: [width, Math.ceil(page.height) + (pages.length > 1 ? 17 : 0)], margin: 0 });
    let y = margin;
    if (pages.length > 1) {
      doc
        .font('normal')
        .fontSize(base - 1)
        .text('#' + t.number + ' · ' + (index + 1) + '/' + pages.length, margin, y, {
          width: inner,
          align: 'right',
        });
      y += 17;
    }
    for (const r of page.rows) {
      if (r.line)
        doc
          .save()
          .lineWidth(0.45)
          .dash(2, { space: 2 })
          .moveTo(margin, y + 3)
          .lineTo(width - margin, y + 3)
          .stroke()
          .restore();
      for (const p of r.text)
        font(p).text(p.value, margin + p.x, y, { width: p.width, align: p.align, lineGap: 1 });
      y += r.height;
    }
  }
  doc.end();
  return pdf;
}

export function validatePrinter(name: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,126}$/.test(name)) throw Error('Tên hàng đợi CUPS không hợp lệ.');
  return name;
}

// Only the operator can select a CUPS destination in .env. No text from a guest
// or the HTTP request is interpolated into a command line.
export async function sendToCups(printer: string, eventId: string, pdf: Buffer) {
  validatePrinter(printer);
  return new Promise<string>((resolve, reject) => {
    const fail = () =>
      reject(Error('Chưa xác nhận được yêu cầu in. Kiểm tra hàng đợi CUPS trước khi thử lại.'));
    const child = execFile(
      'lp',
      ['-d', printer, '-t', 'moc-' + eventId, '-o', 'fit-to-page=false', '-'],
      { timeout: 15000, env: { ...process.env, LC_ALL: 'C' } },
      (error, out) => {
        const code = /request id is (\S+)/.exec(out)?.[1];
        if (error || !code) return fail();
        resolve(code.slice(0, 180));
      },
    );
    child.stdin?.on('error', fail);
    child.stdin?.end(pdf);
  });
}
