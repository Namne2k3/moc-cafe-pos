import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  InvoiceClient,
  invoiceRequest,
  invoiceItems,
  ReviewRequired,
  safeLookup,
  type InvoiceConfig,
} from '../apps/api/src/infrastructure/invoicing/invoice.client';
import { thermalPDF, validatePrinter } from '../apps/api/src/infrastructure/printing/thermal-printer';
import { type Ticket, receiptOf } from '../apps/api/src/infrastructure/receipts/ticket';

const settings: InvoiceConfig = {
  mode: 'sandbox',
  provider: 'test-provider',
  clientId: 'client',
  clientSecret: 'secret',
  series: 'test',
};
function sample(): Ticket {
  const now = new Date().toISOString();
  return {
    store: {
      name: 'Mộc Café',
      address: 'Thành phố Hồ Chí Minh',
      phone: '',
      tax_code: '',
      footer: 'Hẹn gặp lại!',
    },
    ticket: {
      id: 'order',
      number: 1024,
      service: 'table',
      table_name: 'Bàn 06',
      note: 'Tách đá',
      created_at: now,
      state: 'served',
      items: [
        { name: 'Cà phê sữa đá', variant: 'L', qty: 2, price: 30000, note: 'Ít ngọt' },
        { name: 'Bánh tart trứng', variant: '', qty: 1, price: 21000, note: '' },
      ],
      reference: 'MC000000000000',
      subtotal: 81000,
      discount: 10001,
      total: 70999,
      currency: 'VND',
      points_earned: 7,
      refunded_at: null,
      reason: '',
      buyer: null,
      paid_at: now,
      payments: [{ method: 'cash', amount: 70999, tendered: 100000 }],
    },
  };
}

test('Phiếu PDF tiếng Việt trên hai khổ giấy, phân trang và tên đích CUPS', async () => {
  for (const width of [58, 80] as const) {
    const snapshot = sample();
    for (const kitchen of [true, false]) {
      const buffer = await thermalPDF(snapshot, kitchen, width);
      assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
      assert.equal((buffer.toString('binary').match(/\/Type \/Page\b/g) || []).length, 1);
      const result = spawnSync('pdftotext', ['-', '-'], { input: buffer, encoding: 'utf8' });
      if ((result.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') continue;
      assert.equal(result.status, 0);
      assert.match(result.stdout, /Cà phê sữa đá/);
      assert.match(result.stdout, /Ít ngọt/);
      if (kitchen) assert.doesNotMatch(result.stdout, /70.999|TỔNG CỘNG|Trả lại/);
      else {
        assert.match(result.stdout, /70.999/);
        assert.match(result.stdout, /29.001/);
      }
    }
    snapshot.ticket.items = Array(70).fill({
      ...snapshot.ticket.items[0],
      note: 'Nhiều đá '.repeat(16),
    });
    const long = await thermalPDF(snapshot, true, width);
    assert.ok((long.toString('binary').match(/\/Type \/Page\b/g) || []).length > 2);
  }
  assert.equal(validatePrinter('quay-01'), 'quay-01');
  for (const name of ['-d', '/tmp', 'tên máy', 'printer;cmd', ''])
    assert.throws(() => validatePrinter(name));
});

test('Hóa đơn mẫu 2 phân bổ chính xác đến đồng và kiểm tra ngày giao dịch Việt Nam', () => {
  const o = receiptOf(sample());
  for (const discount of [0, 1, 300, 7582, 81000]) {
    const items = invoiceItems({ ...o, discount, total: o.subtotal - discount });
    assert.equal(
      items.reduce((sum, l) => sum + (l.discount_amount || 0), 0),
      discount,
    );
    for (const line of items) assert.ok((line.discount_amount || 0) <= line.quantity * line.unit_price);
  }
  const sale = invoiceRequest(
    settings,
    { ...o, buyer: { name: 'Quán', type: 'company', address: 'Q3', tax_code: '123', email: '' } },
    false,
  );
  assert.ok('buyer' in sale);
  assert.equal(sale.buyer.legal_name, 'Quán');
  assert.equal(sale.template_code, '2');
  const refund = invoiceRequest(settings, { ...o, refunded_at: new Date().toISOString() }, true);
  assert.ok('original_invoice_reference_code' in refund);
  assert.equal(refund.original_invoice_reference_code, o.reference);
  assert.notEqual(refund.reference_code, sale.reference_code);
  assert.throws(
    () =>
      invoiceRequest(
        settings,
        { ...o, paid_at: '2026-01-02T16:59:59Z' },
        false,
        new Date('2026-01-02T17:00:00Z'),
      ),
    ReviewRequired,
  );
  assert.throws(() => invoiceItems({ ...o, subtotal: o.subtotal + 1 }), ReviewRequired);
  assert.equal(safeLookup('javascript:alert(1)'), null);
  assert.equal(safeLookup('http://example.org'), null);
});

const ok = (data: unknown) => Response.json({ success: true, data });
const token = () => ok({ access_token: 'token', expires_in: 86400 });
const issued = {
  reference_code: 'MC000000000000',
  status: 'issued',
  total_amount: 70999,
  invoice_number: '000123',
  pdf_url: 'https://example.org/file.pdf',
};

test('SePay giả lập chỉ xác nhận sau khi phát hành, làm mới token, chặn nhầm số tiền', async () => {
  const snap = sample();
  let auth = 0,
    create = 0,
    checks = 0;
  const server: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, 'https://einvoice-api-sandbox.sepay.vn');
    assert.equal(init?.redirect, 'error');
    const headers = new Headers(init?.headers);
    if (url.pathname === '/v1/token') {
      assert.match(headers.get('authorization')!, /^Basic /);
      auth++;
      return token();
    }
    assert.equal(headers.get('authorization'), 'Bearer token');
    if (auth === 1) return new Response(null, { status: 401 });
    if (init?.method === 'POST') {
      create++;
      assert.equal(JSON.parse(init.body as string).reference_code, issued.reference_code);
      return ok({ tracking_code: 'tracking-test', tracking_url: 'https://example.org/do-not-follow' });
    }
    assert.equal(url.pathname, '/v1/invoices/create/check/tracking-test');
    checks++;
    if (checks === 1) return ok({ status: 'Pending' });
    return ok({ status: 'Success', invoice: checks === 2 ? issued : { ...issued, total_amount: 123 } });
  };
  const client = new InvoiceClient(settings, server);
  const first = await client.deliver(snap, false, null, 0);
  assert.ok('tracking' in first);
  assert.equal(first.tracking, 'tracking-test');
  assert.ok('tracking' in (await client.deliver(snap, false, first.tracking, 1)));
  const issuedJob = await client.deliver(snap, false, first.tracking, 2);
  assert.deepEqual(issuedJob, { remoteId: '000123', lookup: issued.pdf_url });
  await assert.rejects(client.deliver(snap, false, first.tracking, 3), ReviewRequired);
  assert.equal(auth, 2);
  assert.equal(create, 1);
});

test('Phản hồi POST không rõ kết quả chỉ tra mã tham chiếu, không phát hành thêm', async () => {
  let count = 0;
  const fake: typeof fetch = async (input, init) => {
    if (String(input).endsWith('/token')) return token();
    if (init?.method === 'POST') {
      count++;
      throw new TypeError('disconnected');
    }
    assert.ok(String(input).endsWith('/invoices/' + issued.reference_code));
    return ok(issued);
  };
  const client = new InvoiceClient(settings, fake);
  const snap = sample();
  const sent = await client.deliver(snap, false, null, 0);
  assert.ok('tracking' in sent);
  assert.equal(sent.tracking, '@lookup');
  assert.ok('remoteId' in (await client.deliver(snap, false, sent.tracking, 1)));
  assert.equal(count, 1);
});
