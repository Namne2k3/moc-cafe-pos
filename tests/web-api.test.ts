import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { customersQueries } from '@/features/customers/api/customers.api';
import { downloadOrderPage, ordersQueries } from '@/features/orders/api/orders.api';
import { shiftsApi } from '@/features/shifts/api/shifts.api';
import { pageSize } from '@/shared/lib/format';

test('Bộ lọc đơn được dùng cho cả trang tại quán và dữ liệu xuất CSV', async (t) => {
  const sent: URL[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    sent.push(new URL(url, 'http://127.0.0.1'));
    return Response.json({ orders: [], total: 0 });
  });
  const range = { start: '2026-01-01', end: '2026-01-31' };
  const filter = { range, status: 'paid', term: 'Đá xay & cà phê + 10% #3' };
  const page = ordersQueries.list(filter, pageSize);
  await page.queryFn();
  await downloadOrderPage(filter, 250);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].pathname + sent[0].search, '/api/' + page.queryKey[0]);
  for (const [i, request] of sent.entries()) {
    assert.equal(request.pathname, '/api/orders');
    const size = String(i === 0 ? pageSize : 250);
    assert.deepEqual(Object.fromEntries(request.searchParams), {
      ...range,
      status: filter.status,
      q: filter.term,
      limit: size,
      offset: size,
    });
  }
});

test('Tìm khách giữ nguyên dấu, phân biệt trang đầu và truy vấn gợi ý', () => {
  const q = 'Hà & Ý?offset=80';
  const suggestions = customersQueries.search(q);
  const listing = customersQueries.search(q, 0);
  const params = (path: string) => Object.fromEntries(new URL(path, 'http://127.0.0.1').searchParams);
  assert.deepEqual(params(suggestions.queryKey[0]), { q });
  assert.deepEqual(params(listing.queryKey[0]), { q, offset: '0' });
  assert.notDeepEqual(suggestions.queryKey, listing.queryKey);
  const all = ordersQueries.list({ range: null, term: '', status: 'active' }, 0);
  assert.deepEqual(params(all.queryKey[0]), {
    status: 'active',
    q: '',
    limit: String(pageSize),
    offset: '0',
  });
});

test('Thao tác mở ca chuyển đúng số tiền và mã chống trùng khi thử lại', async (t) => {
  const key = randomUUID();
  const input = { opening_cash: 170000 };
  const calls = t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    const headers = new Headers(options.headers);
    assert.equal(url, '/api/shifts/open');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(headers.get('Idempotency-Key'), key);
    assert.equal(headers.get('X-Moc-App'), '1');
    assert.equal(headers.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(String(options.body)), input);
    return Response.json({ id: 'shift' });
  });
  await shiftsApi.open.send(input, key);
  await shiftsApi.open.send(input, key);
  assert.equal(calls.mock.callCount(), 2);
});
