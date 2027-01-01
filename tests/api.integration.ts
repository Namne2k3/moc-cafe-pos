import type {
  Status,
  Catalog,
  Context,
  Team,
  Inventory,
  GuestReservation,
  Reservation,
  Report,
  Ledger,
  Job,
  Order,
  TicketPage,
  BookingSlots,
  PublicMenu,
  GuestTicket,
  Customer,
} from '#shared/model';
import type { BusinessPlan } from '#shared/plan';
import { test } from 'node:test';
import { mailCode } from './mailbox';
import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { dateVN, addDays } from '#shared/domain';

const url = 'http://127.0.0.1:' + process.env.TEST_PORT + '/api/';
function client() {
  let cookie = '';
  return async function request<T = unknown>(
    path: string,
    body?: unknown,
    status?: number,
    key = randomUUID(),
  ): Promise<T> {
    const r = await fetch(url + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Moc-App': '1',
        'Idempotency-Key': key,
        Cookie: cookie,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (r.headers.get('content-type')?.includes('application/pdf')) {
      assert.equal(status ?? 200, r.status);
      return Buffer.from(await r.arrayBuffer()) as T;
    }
    const data: unknown = await r.json();
    if (status != null)
      assert.equal(r.status, status, path + ' · ' + JSON.stringify(data).slice(0, 300));
    else assert.ok(r.ok, path + ' · ' + r.status + ' · ' + JSON.stringify(data).slice(0, 300));
    if (r.headers.get('set-cookie')) cookie = r.headers.get('set-cookie')!.split(';')[0];
    return data as T;
  };
}
const call = client(),
  guest = client(),
  bar = client();
const now = dateVN(),
  range = '?start=' + now + '&end=' + now;
let table: string, tableToken: string, item: string, ingredient: string, shift: string, customer: string;
const cart = (qty = 1) => ({
  items: [{ product_id: item, qty }],
  service: 'table',
  table_id: table,
  expected_total: qty * 32000,
});
async function webhook(
  order: Pick<Order, 'reference'>,
  amount: number,
  ext: number,
  valid = true,
  account = '0123456789',
) {
  const stamp = String(Math.floor(Date.now() / 1000));
  const data = JSON.stringify({
    id: ext,
    accountNumber: account,
    transferType: 'in',
    transferAmount: amount,
    content: 'QR ' + order.reference,
  });
  const sig = createHmac('sha256', valid ? process.env.SEPAY_SECRET! : 'invalid')
    .update(stamp + '.' + data)
    .digest('hex');
  return fetch(url + 'webhooks/sepay', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-sepay-signature': 'sha256=' + sig,
      'x-sepay-timestamp': stamp,
    },
    body: data,
  });
}
test('Vận hành với PostgreSQL và Redis thật', async (t) => {
  const baristaPassword = randomUUID();
  await t.test('Phiên, CSRF, cô lập demo, bắt buộc đăng nhập', async () => {
    const health = await call<{ redis: string }>('health');
    assert.equal(health.redis, 'ok');
    await call('catalog', undefined, 401);
    await call('auth/demo', {}, 403);
    const bad = await fetch(url + 'auth/login', {
      method: 'POST',
      headers: { Origin: 'https://example.org' },
    });
    assert.equal(bad.status, 403);
    await call('auth/login', { username: 'admin', password: 'wrong' }, 401);
    await call('auth/login', { username: 'admin', password: process.env.TEST_OWNER_PASSWORD });
    assert.equal((await call<Status>('auth/session')).user?.role, 'owner');
    assert.equal((await call<Catalog>('catalog')).products.length, 0);
  });
  await t.test('Cài đặt, mời nhân viên, xác minh email và kiểm tra phân quyền', async () => {
    const shop = (await call<Context>('context')).shop;
    await call('settings', {
      ...shop,
      bank_account: '0123456789',
      bank_bin: '970416',
      bank_owner: 'MOC TEST',
      invoice_enabled: true,
      print_kitchen: true,
      print_receipt: true,
    });
    const email = 'barista@example.test',
      name = 'Pha chế',
      username = 'barista';
    const staff = await call<{ id: string }>('team/staff', {
      name,
      username,
      email,
      role: 'barista',
      hourly_rate: 25000,
      active: true,
    });
    const old = await call<{ invite: string }>('auth/invite', staff);
    const { invite } = await call<{ invite: string }>('auth/invite', staff);
    await bar('auth/invitation', old, 403);
    const password = randomUUID();
    await bar('auth/login', { username, password }, 401);
    const form = { purpose: 'activate', invite, name, username, email };
    await bar('auth/email', { ...form, email: 'somebody@example.test' }, 400);
    const { challenge } = await bar<{ challenge: string }>('auth/email', form);
    await bar('auth/email', form, 429);
    const code = await mailCode(email, 'activate');
    const finish = { challenge, code, password };
    await bar('auth/activate', { ...finish, code: code === '123456' ? '012345' : '123456' }, 400);
    await bar('auth/activate', finish);
    await bar('auth/activate', finish, 400);
    await bar('auth/invitation', { invite }, 403);
    await bar('auth/invite', staff, 403);
    const other = client();
    await other('auth/login', { username: email.toUpperCase(), password });
    await bar('auth/password', { current: password, password: baristaPassword });
    await other('context', undefined, 401);
    await bar('inventory', undefined, 403);
    await bar('reports' + range, undefined, 403);
    await bar('orders', {}, 403);
    await bar('team/clock', { action: 'in' });
    await bar('team/clock', { action: 'in' }, 409);
    await bar('team/clock', { action: 'out' });
    const team = await bar<Team>('team' + range);
    assert.equal(team.staff.length, 1);
    assert.equal(team.attendance.length, 1);
  });
  await t.test('Mở ca, tạo bàn, nguyên liệu, công thức, đặt bàn chống trùng', async () => {
    await call('orders', { ...cart(), items: [] }, 400);
    shift = (await call<{ id: string }>('shifts/open', { opening_cash: 500000 })).id;
    await call('shifts/open', { opening_cash: 1000000 }, 409);
    table = (
      await call<{ id: string }>('tables', { name: 'Bàn 01', area: 'Tầng 1', seats: 4, active: true })
    ).id;
    const tableCode = (await call<Catalog>('catalog')).tables[0].token;
    assert.ok(tableCode);
    tableToken = tableCode;
    const booking = {
      table_id: table,
      name: 'An',
      phone: '0000000000',
      guests: 2,
      starts_at: new Date(Date.now() + 3600000).toISOString(),
      ends_at: new Date(Date.now() + 7200000).toISOString(),
    };
    await call('tables/reservations', booking);
    await call('tables/reservations', booking, 409);
    const slot = {
      staff_id: (await call<Status>('auth/session')).user?.id,
      starts_at: booking.starts_at,
      ends_at: booking.ends_at,
    };
    await call('team/schedule', slot);
    await call('team/schedule', slot, 409);
    const supplier = (
      await call<{ id: string }>('inventory/supplier', { name: 'Nông trại A', phone: '', active: true })
    ).id;
    ingredient = (
      await call<{ id: string }>('inventory/ingredient', {
        name: 'Hạt',
        unit: 'g',
        minimum: 20,
        target: 300,
        supplier_id: supplier,
        active: true,
      })
    ).id;
    item = (
      await call<{ id: string }>('catalog/product', {
        name: 'Phin',
        category: 'Cà phê',
        price: 32000,
        photo: '',
        variants: [],
        recipe: [{ ingredient_id: ingredient, quantity: 20 }],
        active: true,
      })
    ).id;
    await call('orders', cart(), 409);
    const purchase = {
      supplier_id: supplier,
      lines: [
        { ingredient_id: ingredient, quantity: 100, cost: 30000, expires_on: addDays(now, 5) },
        { ingredient_id: ingredient, quantity: 20, cost: 8000, expires_on: now },
      ],
      receive: true,
      method: null,
      due_on: now,
    };
    const receipt = await call<{ id: string }>('inventory/purchase', purchase);
    assert.equal((await call<Inventory>('inventory')).suppliers[0].debt, 38000);
    await call('inventory/purchase/' + receipt.id, { action: 'pay', method: 'cash' });
    await call('inventory/purchase/' + receipt.id, { action: 'pay', method: 'cash' }, 409);
    assert.equal((await call<Inventory>('inventory')).ingredients[0].available, 120);
  });
  await t.test('Khách tự đặt bàn, hai yêu cầu tranh một chỗ, tự hủy và ẩn dữ liệu riêng', async () => {
    const shop = (await call<Context>('context')).shop;
    const day = addDays(now, 3),
      path = 'booking?day=' + day + '&guests=3';
    assert.equal((await guest<BookingSlots>(path)).enabled, false);
    await call('settings', { ...shop, booking_enabled: true });
    const slots = await guest<BookingSlots>(path);
    assert.ok(slots.slots.includes('10:00'));
    assert.equal(slots.slots.at(-1), '20:30');
    assert.equal((await guest<BookingSlots>(path.replace('guests=3', 'guests=6'))).slots.length, 0);
    const form = { day, time: '10:00', name: 'Khách Đặt Trước', phone: '0000000005', guests: 3 };
    await guest('booking', { ...form, day: addDays(now, 35) }, 409);
    const requests = await Promise.allSettled([
      guest<{ token: string }>('booking', form),
      guest<{ token: string }>('booking', { ...form, phone: '0000000006' }),
    ]);
    assert.equal(requests.filter((r) => r.status === 'fulfilled').length, 1);
    const first = requests.find((r) => r.status === 'fulfilled');
    assert.ok(first && first.status === 'fulfilled');
    const privatePath = 'booking/' + first.value.token;
    const detail = await guest<GuestReservation>(privatePath);
    assert.equal(detail.state, 'booked');
    assert.equal('table_id' in detail, false);
    assert.notEqual(detail.phone, form.phone);
    assert.ok(!(await guest<BookingSlots>(path)).slots.includes('11:00'));
    const staff = (await call<Reservation[]>('tables/reservations')).find((r) => r.online);
    assert.ok(staff);
    assert.equal(staff.table_id, table);
    assert.equal('guest_token' in staff, false);
    await guest(privatePath + '/cancel', {});
    assert.equal((await guest<GuestReservation>(privatePath)).state, 'cancelled');
    assert.ok((await guest<BookingSlots>(path)).slots.includes('10:00'));
    await call('settings', shop);
  });
  await t.test('Tính lại giá, khóa đồng thời, tách tiền, điểm, hoàn đúng lô', async () => {
    await call('orders', { ...cart(), expected_total: 1 }, 409);
    customer = (
      await call<{ id: string }>('customers', { name: 'Mai', phone: '0000000001', birthday: null })
    ).id;
    const key = randomUUID(),
      input = { ...cart(), customer_id: customer };
    const [a, b] = await Promise.all([
      call<Pick<Order, 'id' | 'number'>>('orders', input, 201, key),
      call<Pick<Order, 'id' | 'number'>>('orders', input, 201, key),
    ]);
    assert.equal(a.id, b.id);
    const receipt = 'orders/' + a.id + '/receipt.pdf';
    await guest(receipt, undefined, 401);
    await bar(receipt, undefined, 403);
    assert.equal((await call<Buffer>(receipt)).subarray(0, 4).toString(), '%PDF');
    const person = {
      type: 'company',
      name: 'Công ty thử nghiệm',
      email: '',
      address: 'TP. Hồ Chí Minh',
      tax_code: '0100000000',
    };
    await call('orders/' + a.id + '/buyer', { buyer: { ...person, address: '' } }, 400);
    await call('orders/' + a.id + '/buyer', { buyer: person });
    assert.deepEqual((await call<Order>('orders/' + a.id)).buyer, person);
    await call('orders', cart(2), 409, key);
    assert.equal((await call<Order>('orders/' + a.id)).cost, 8000);
    await call('shifts/close', { shift_id: shift, counted_cash: 462000 }, 409);
    await call(
      'orders/pay',
      { ids: [a.id], parts: [{ method: 'cash', amount: 32000, tendered: 30000 }] },
      409,
    );
    await call('orders/pay', {
      ids: [a.id],
      parts: [
        { method: 'cash', amount: 12000, tendered: 20000 },
        { method: 'card', amount: 20000 },
      ],
    });
    await call('orders/pay', { ids: [a.id], parts: [{ method: 'cash', amount: 32000 }] }, 409);
    assert.equal((await call<{ customer: Customer }>('customers/' + customer)).customer.points, 3);
    await call('orders/' + a.id + '/buyer', { buyer: null }, 409);
    assert.equal((await call<Order>('orders/' + a.id)).buyer?.type, 'company');
    await call('orders/' + a.id + '/cancel', { refund: true, reason: 'Khách đổi ý' });
    assert.equal((await call<Inventory>('inventory')).ingredients[0].available, 120);
    assert.equal((await call<{ customer: Customer }>('customers/' + customer)).customer.points, 0);
    assert.equal((await call<Context>('context')).shift?.expected_cash, 462000);
  });
  await t.test(
    'QR khách, xoay mã, HMAC chuyển khoản, lặp webhook và định mức khi hủy đã pha',
    async () => {
      const itemGuest = (await guest<PublicMenu>('guest/menu/' + tableToken)).products[0];
      assert.equal(itemGuest.recipe, undefined);
      assert.equal(itemGuest.est_cost, undefined);
      const r = await guest<{ tracking: string; number: number }>('guest/menu/' + tableToken, {
        ...cart(),
        customer_id: customer,
      });
      const [pending] = (await call<TicketPage>('orders?status=pending')).orders;
      assert.equal(pending.customer_id, null);
      assert.equal((await call<Inventory>('inventory')).ingredients[0].available, 120);
      assert.equal((await guest<GuestTicket>('guest/status/' + r.tracking)).bank, undefined);
      const path = 'orders/' + pending.id;
      const ring = 'guest/status/' + r.tracking + '/request';
      await guest(ring, { kind: 'bill' }, 409);
      await call(path + '/state', { state: 'queued' });
      const help = { kind: 'help' };
      await Promise.all([guest(ring, help), guest(ring, help)]);
      const context = await call<Context>('context');
      assert.equal(context.request_count, 1);
      assert.equal(context.requests[0].order_id, pending.id);
      assert.equal((await bar<Context>('context')).request_count, 0);
      assert.deepEqual((await guest<GuestTicket>('guest/status/' + r.tracking)).waiting, ['help']);
      const handle = 'tables/requests/' + context.requests[0].id + '/resolve';
      await guest(handle, {}, 401);
      await bar(handle, {}, 403);
      await call(handle, {});
      await call(handle, {}, 409);
      await guest(ring, help, 409);
      assert.equal((await call<Order>(path)).payment, 'unpaid');
      await guest(ring, { kind: 'bill' });
      assert.equal((await call<Context>('context')).requests[0].kind, 'bill');
      assert.equal(
        (await guest<GuestTicket>('guest/status/' + r.tracking)).bank?.bank_account,
        '0123456789',
      );
      await bar(path + '/state', { state: 'ready' }, 409);
      await bar(path + '/state', { state: 'making' });
      await bar(path + '/state', { state: 'ready' });
      await call(path + '/state', { state: 'served' });
      assert.equal((await webhook(pending, 32000, 111, false)).status, 403);
      assert.equal((await webhook(pending, 100, 112)).status, 200);
      assert.equal((await webhook(pending, 32000, 113, true, '55555')).status, 200);
      assert.equal((await call<Order>(path)).payment, 'unpaid');
      const replies = await Promise.all([webhook(pending, 32000, 114), webhook(pending, 32000, 114)]);
      assert.ok(replies.every((r) => r.ok));
      assert.equal((await call<Context>('context')).request_count, 0);
      assert.equal((await guest<GuestTicket>('guest/status/' + r.tracking)).can_request, false);
      await guest(ring, { kind: 'bill' }, 409);
      assert.equal((await call<Order>(path)).payments.length, 1);
      assert.equal((await guest<GuestTicket>('guest/status/' + r.tracking)).payment, 'paid');
      const other = await call<Pick<Order, 'id' | 'number'>>('orders', cart());
      await bar('orders/' + other.id + '/state', { state: 'making' });
      await call('orders/' + other.id + '/cancel', { refund: false, reason: 'Khách hủy sau pha' });
      assert.equal((await call<Inventory>('inventory')).ingredients[0].available, 80);
      assert.equal((await call<Report>('reports' + range)).current.loss, 6000);
      await call('tables/' + table + '/rotate', {});
      await guest('guest/menu/' + tableToken, undefined, 409);
    },
  );
  await t.test('Chống bán vượt tồn, đối soát quỹ, số liệu báo cáo', async () => {
    const responses = await Promise.allSettled([
      call<Pick<Order, 'id' | 'number'>>('orders', cart(4)),
      call<Pick<Order, 'id' | 'number'>>('orders', cart(4)),
    ]);
    assert.equal(responses.filter((r) => r.status === 'fulfilled').length, 1);
    const last = (await call<TicketPage>('orders?status=active')).orders[0];
    await call('orders/' + last.id + '/cancel', { refund: false, reason: 'Kiểm thử hủy' });
    const stock = (await call<Inventory>('inventory')).ingredients[0];
    assert.equal(stock.available, 80);
    await call(
      'inventory/adjust',
      { ingredient_id: ingredient, quantity: 77, kind: 'count', expected: 79, note: 'Kiểm kê' },
      409,
    );
    await call('inventory/adjust', {
      ingredient_id: ingredient,
      quantity: 77,
      kind: 'count',
      expected: 80,
      note: 'Kiểm kê',
    });
    await call('ledger/entry', {
      kind: 'expense',
      category: 'Vận chuyển',
      note: 'Giao hàng',
      amount: 5000,
      method: 'cash',
    });
    const report = await call<Report>('reports' + range);
    assert.equal(report.current.net, 32000);
    assert.equal(report.current.cogs, 8000);
    assert.equal(report.current.loss, 6900);
    assert.equal(report.current.profit, 12100);
    assert.equal(report.current.transfer, 32000);
    assert.equal(report.current.cash, 0);
    assert.equal(report.series.length, 24);
    assert.equal((await call<Ledger>('ledger' + range)).bank.length, 3);
    assert.equal((await call<Context>('context')).shift?.expected_cash, 457000);
    await call('shifts/close', { shift_id: shift, counted_cash: 444444 }, 409);
    await call('shifts/close', { shift_id: shift, counted_cash: 457000 });
    assert.equal((await call<Context>('context')).shift, null);
    await call('orders', cart(), 409);
  });
  await t.test('Khuyến mãi có hạn mức, thu chung bàn, công việc định kỳ', async () => {
    await call('shifts/open', { opening_cash: 0 });
    await call('promotions', {
      code: 'MOC10',
      kind: 'percent',
      value: 10,
      min_total: 1000,
      max_discount: 0,
      starts_on: now,
      ends_on: now,
      quota: 1,
      active: true,
    });
    const input = { ...cart(), expected_total: 28800, promo_code: 'MOC10' };
    const a = await call<Pick<Order, 'id' | 'number'>>('orders', input);
    await call('orders', input, 409);
    const b = await call<Pick<Order, 'id' | 'number'>>('orders', cart());
    await call('orders/pay', {
      ids: [a.id, b.id],
      parts: [{ method: 'cash', amount: 60800, tendered: 100000 }],
    });
    assert.equal((await call<Context>('context')).shift?.cash, 60800);
    const due = +now.slice(-2);
    await call('ledger/rule', {
      label: 'Internet',
      category: 'Dịch vụ',
      amount: 20000,
      due_day: due,
      starts_on: now,
      active: true,
    });
    const bill = (await call<Ledger>('ledger' + range)).bills[0];
    await call('ledger/bills/' + bill.id, { method: 'cash' });
    await call('ledger/bills/' + bill.id, { method: 'cash' }, 409);
    assert.equal((await call<Context>('context')).shift?.expected_cash, 40800);
  });
  await t.test(
    'Chốt ca tự lập dự trù theo nhà cung cấp, trừ phiếu nháp và không ghi tăng kho',
    async () => {
      const before = await call<Inventory>('inventory');
      const farm = before.suppliers[0].id;
      const dairy = (
        await call<{ id: string }>('inventory/supplier', { name: 'Sữa tươi', phone: '', active: true })
      ).id;
      const add = async (name: string, supplier_id: string) =>
        call<{ id: string }>('inventory/ingredient', {
          name,
          unit: 'g',
          minimum: 30,
          target: 500,
          supplier_id,
          active: true,
        });
      const sugar = await add('Đường', farm);
      const milk = await add('Sữa', dairy);
      await call('inventory/adjust', {
        ingredient_id: sugar.id,
        quantity: 0,
        expected: 0,
        kind: 'count',
        note: 'Đã đếm',
      });
      await call('inventory/purchase', {
        supplier_id: farm,
        lines: [{ ingredient_id: sugar.id, quantity: 50, cost: 1500, expires_on: null }],
        receive: false,
        method: null,
        due_on: null,
      });
      const orders = (await call<TicketPage>('orders?status=kitchen')).orders;
      for (const order of orders)
        for (const state of ['making', 'ready', 'served'])
          await call('orders/' + order.id + '/state', { state });
      const close = async () => {
        const s = (await call<Context>('context')).shift;
        assert.ok(s);
        return call<{ drafts: number; difference: number }>('shifts/close', {
          shift_id: s.id,
          counted_cash: s.expected_cash,
        });
      };
      const result = await close();
      assert.equal(result.drafts, 2);
      const after = await call<Inventory>('inventory');
      const drafts = after.purchases.filter((p) => p.estimated);
      assert.equal(drafts.length, 2);
      const farmDraft = drafts.find((p) => p.supplier_id === farm);
      assert.ok(farmDraft);
      assert.equal(farmDraft.lines.find((l) => l.ingredient_id === sugar.id)?.quantity, 450);
      assert.equal(drafts.find((p) => p.supplier_id === dairy)?.lines[0].ingredient_id, milk.id);
      await call('inventory/purchase/' + farmDraft.id, { action: 'receive', method: null }, 409);
      const entry = after.ingredients.find((i) => i.id === sugar.id);
      assert.ok(entry);
      assert.deepEqual([entry.on_order, entry.available, entry.recommend], [500, 0, 0]);
      await call('shifts/open', { opening_cash: 0 });
      assert.equal((await close()).drafts, 0);
      await call('inventory/purchase/' + farmDraft.id, { action: 'cancel', method: null });
      assert.equal(
        (await call<Inventory>('inventory')).ingredients.find((i) => i.id === sugar.id)?.recommend,
        450,
      );
    },
  );
  await t.test(
    'Hóa đơn nhập không ghi trùng kể cả khi gửi đồng thời và giữ nguyên tổng gốc',
    async () => {
      const purchase = {
        supplier_id: null,
        lines: [{ ingredient_id: ingredient, quantity: 50, cost: 15000, expires_on: null }],
        receive: false,
        method: null,
        due_on: null,
        document: { tax: '0000000001', series: '1C26TEST', number: '000123', day: now, total: 15000 },
      };
      await call(
        'inventory/purchase',
        { ...purchase, document: { ...purchase.document, total: 300 } },
        409,
      );
      const result = await Promise.allSettled([
        call<{ id: string }>('inventory/purchase', purchase),
        call<{ id: string }>('inventory/purchase', purchase),
      ]);
      assert.equal(result.filter((r) => r.status === 'fulfilled').length, 1);
      const draft = (await call<Inventory>('inventory')).purchases.find(
        (p) => p.invoice_ref === '0000000001:1C26TEST:123',
      );
      assert.ok(draft);
      await call(
        'inventory/purchase',
        { ...purchase, document: { ...purchase.document, number: '123' } },
        409,
      );
      await call(
        'inventory/purchase',
        {
          ...purchase,
          id: draft.id,
          document: undefined,
          lines: [{ ...purchase.lines[0], cost: 5000 }],
        },
        409,
      );
      await call('inventory/purchase/' + draft.id, { action: 'cancel', method: null });
      await call('inventory/purchase', purchase);
    },
  );
  await t.test(
    'Lương tính từ chấm công, chỉ chủ quán ghi chi, chặn trả trùng và khóa công đã trả',
    async () => {
      const person = (await bar<Team>('team' + range)).staff[0];
      const day = addDays(now, -2);
      const a = {
        staff_id: person.id,
        clock_in: day + 'T08:00:00+07:00',
        clock_out: day + 'T12:30:00+07:00',
        note: 'Bổ sung công',
      };
      const recorded = await call<{ id: string }>('team/attendance', a);
      const payout = {
        staff_id: person.id,
        range: { start: day, end: day },
        attendance_ids: [recorded.id],
        wages: 112500,
        adjustment: 7500,
        note: 'Thưởng',
        method: 'transfer',
        confirmed: true,
      };
      await bar('team/payout', payout, 403);
      await call('team/payout', { ...payout, confirmed: false }, 400);
      await call('team/payout', { ...payout, wages: 5000 }, 409);
      await call('team/payout', { ...payout, method: 'cash' }, 409);
      const key = randomUUID();
      const [first, second] = await Promise.all([
        call<{ id: string }>('team/payout', payout, 201, key),
        call<{ id: string }>('team/payout', payout, 201, key),
      ]);
      assert.equal(first.id, second.id);
      await call('team/payout', payout, 409);
      await call('team/attendance', { ...a, id: recorded.id }, 409);
      const own = (await bar<Team>('team' + range)).payouts;
      assert.equal(own.length, 1);
      assert.equal(own[0].total, 120000);
      const salary = (await call<Ledger>('ledger' + range)).entries.filter(
        (e) => e.category === 'Lương nhân viên',
      );
      assert.equal(salary.length, 1);
      assert.equal(salary[0].amount, 120000);
    },
  );
  await t.test('Tự duyệt QR với món thêm, giữ kín công thức và hoàn đúng tồn', async () => {
    await call('shifts/open', { opening_cash: 0 });
    const saved = await call<Catalog>('catalog');
    const product = saved.products.find((p) => p.id === item);
    const token = saved.tables.find((t) => t.id === table)?.token;
    assert.ok(product && token);
    const shop = (await call<Context>('context')).shop;
    await call('settings', { ...shop, qr_mode: 'auto' });
    await call('catalog/product', {
      ...product,
      toppings: [{ name: 'Thêm hạt', extra: 7000, quantity: 10, ingredient_id: ingredient }],
    });
    const read = async () => {
      const row = (await call<Inventory>('inventory')).ingredients.find((i) => i.id === ingredient);
      assert.ok(row);
      return row.available;
    };
    const before = await read();
    const path = 'guest/menu/' + token;
    const menu = await guest<PublicMenu>(path);
    const topping = menu.products.find((p) => p.id === item)?.toppings?.[0];
    assert.deepEqual(topping, { name: 'Thêm hạt', extra: 7000, available: true });
    const data = { items: [{ product_id: item, qty: 1, extras: ['Thêm hạt'] }], expected_total: 39000 };
    await guest(path, { ...data, expected_total: 32000 }, 409);
    const placed = await guest<{ tracking: string; number: number }>(path, data);
    const status = await guest<GuestTicket>('guest/status/' + placed.tracking);
    assert.equal(status.state, 'queued');
    assert.equal(status.total, 39000);
    assert.equal(await read(), before - 30);
    const open = (await call<TicketPage>('orders?status=active')).orders.find(
      (o) => o.number === placed.number,
    );
    assert.ok(open);
    await guest('guest/status/' + placed.tracking + '/request', { kind: 'help' });
    assert.equal((await call<Context>('context')).request_count, 1);
    await call('orders/' + open.id + '/cancel', { refund: false, reason: 'Kiểm tra hoàn lô' });
    assert.equal((await call<Context>('context')).request_count, 0);
    assert.equal(await read(), before);
  });
  await t.test('Phương án hòa vốn độc lập với tiền thật và không ghi đè sửa đổi đồng thời', async () => {
    const route = 'reports/plans';
    const before = await call<Report>('reports' + range);
    const payload = {
      name: 'Quán trong hẻm',
      inputs: {
        days: 30,
        orders_per_day: 80,
        average_bill: 45000,
        average_cost: 15000,
        other_per_order: 2000,
        rent: 15000000,
        wages: 24000000,
        other_fixed: 6000000,
        investment: 200000000,
      },
    };
    await bar(route, undefined, 403);
    await bar(route, payload, 403);
    await call(route, { ...payload, inputs: { ...payload.inputs, days: 0 } }, 400);
    const key = randomUUID();
    const [a, b] = await Promise.all([
      call<BusinessPlan>(route, payload, 201, key),
      call<BusinessPlan>(route, payload, 201, key),
    ]);
    assert.equal(a.id, b.id);
    assert.equal((await call<BusinessPlan[]>(route)).length, 1);
    assert.equal(a.version, 1);
    await call(route, { ...payload, name: payload.name.toUpperCase() }, 409);
    const update = await call<BusinessPlan>(route, { ...a, name: 'Phương án đã sửa' });
    assert.equal(update.version, 2);
    await call(route, a, 409);
    const remove = route + '/' + a.id + '/remove';
    await call(remove, { version: 1 }, 409);
    await call(remove, { version: 2 });
    assert.deepEqual(await call<BusinessPlan[]>(route), []);
    assert.deepEqual((await call<Report>('reports' + range)).current, before.current);
  });
  await t.test('Gửi hóa đơn, phiếu pha và hoàn qua cầu nối giả lập', async () => {
    let jobs: Job[] = [];
    for (let i = 0; i < 35; i++) {
      jobs = await call<Job[]>('jobs');
      if (jobs.length && jobs.every((j) => ['done', 'cancelled'].includes(j.state))) break;
      await delay(400);
    }
    assert.ok(jobs.some((j) => j.kind === 'credit'));
    assert.ok(
      jobs.every((j) =>
        j.state === 'cancelled'
          ? ['kitchen', 'receipt'].includes(j.kind)
          : j.state === 'done' && j.remote_id === 'ACK-' + j.id,
      ),
    );
    const delivered = (await (await fetch(process.env.INVOICE_URL!)).json()) as string[];
    assert.equal(delivered.length, jobs.filter((j) => j.state === 'done').length);
  });
  await t.test('Giờ cao điểm với 24 đơn đồng thời, gửi lặp và hoàn đủ theo đơn', async () => {
    const n = 24;
    const shop = (await call<Context>('context')).shop;
    await call('settings', {
      ...shop,
      print_kitchen: false,
      print_receipt: false,
      invoice_enabled: false,
    });
    await call('inventory/purchase', {
      supplier_id: null,
      lines: [{ ingredient_id: ingredient, quantity: 1000, cost: 256000, expires_on: null }],
      receive: true,
      method: 'transfer',
      due_on: null,
    });
    const snapshot = async () => {
      const stock = (await call<Inventory>('inventory')).ingredients.find((i) => i.id === ingredient);
      const c = await call<Context>('context');
      assert.ok(stock && c.shift);
      return {
        quantity: stock.available,
        value: stock.value,
        cash: c.shift.expected_cash,
        active: c.active_orders,
      };
    };
    const before = await snapshot();
    const tickets = await Promise.all(
      Array.from({ length: n }, async (_, index) => {
        const key = randomUUID();
        const order = {
          ...cart(),
          guest: 'Khách thử ' + index,
          checkout: [{ method: 'cash', amount: 32000, tendered: 50000 }],
        };
        const [a, b] = await Promise.all([
          call<Pick<Order, 'id' | 'number'>>('orders', order, 201, key),
          call<Pick<Order, 'id' | 'number'>>('orders', order, 201, key),
        ]);
        assert.equal(a.id, b.id);
        assert.equal(a.number, b.number);
        return a.id;
      }),
    );
    assert.equal(new Set(tickets).size, n);
    const after = await snapshot();
    assert.equal(after.cash, before.cash + 32000 * n);
    assert.equal(after.active, before.active + n);
    assert.equal(after.quantity, before.quantity - 20 * n);
    await Promise.all(
      tickets.map((id) =>
        call('orders/' + id + '/cancel', { refund: true, reason: 'Đối chiếu bài thử đồng thời' }),
      ),
    );
    assert.deepEqual(await snapshot(), before);
  });
  await t.test('Khôi phục qua email một lần và thu hồi phiên cũ', async () => {
    const email = 'barista@example.test';
    const reset = client();
    await reset('auth/email', { purpose: 'reset', email: 'absent@example.test' });
    const start = await reset<{ challenge: string }>('auth/email', { purpose: 'reset', email });
    const code = await mailCode(email, 'reset');
    const finish = { ...start, code, password: randomUUID() };
    await reset('auth/activate', finish);
    await reset('auth/activate', finish, 400);
    await bar('context', undefined, 401);
    await bar('auth/login', { username: 'barista', password: baristaPassword }, 401);
    await bar('auth/login', { username: 'barista', password: finish.password });
    await client()('auth/login', { username: email, password: finish.password });
    await call(
      'team/staff',
      {
        name: 'Giả lập',
        username: 'temp',
        password: randomUUID(),
        role: 'server',
        hourly_rate: 1,
        active: true,
      },
      409,
    );
  });
  await t.test('Giới hạn 5 lần nhập sai áp dụng cho mã gắn email của tài khoản cũ', async () => {
    const email = 'old-owner@example.test';
    const start = await call<{ challenge: string }>('auth/email/bind', {
      email,
      current: process.env.TEST_OWNER_PASSWORD,
    });
    const code = await mailCode(email, 'bind');
    await guest('auth/activate', { ...start, code, password: randomUUID() }, 400);
    const body = { ...start, password: randomUUID(), code: code === '000000' ? '000001' : '000000' };
    for (let i = 0; i < 5; i++) await call('auth/activate', body, 400);
    await call('auth/activate', { ...body, code }, 400);
    assert.equal((await call<Status>('auth/session')).user?.email, null);
  });
  await t.test('Thu hồi phiên khi đăng xuất', async () => {
    await call('auth/logout', {});
    await call('context', undefined, 401);
  });
});
