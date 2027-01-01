import { test, expect, type Page, type BrowserContext, type Locator } from '@playwright/test';
import { mailCode } from './mailbox';
import { randomUUID } from 'node:crypto';
import { dateVN, addDays } from '#shared/domain';
import type { Context, Inventory } from '#shared/model';
import { join } from 'node:path';

test.describe.configure({ mode: 'serial' });
let context: BrowserContext, page: Page;
const failures: string[] = [];
const base = 'http://127.0.0.1:' + process.env.TEST_PORT;
const button = (label: string, root: Page | Locator = page) =>
  root.getByRole('button', { name: label, exact: true });
const dialog = () => page.getByRole('dialog').last();
const heading = (s: string) => page.getByRole('heading', { level: 1, name: s, exact: true });
const field = (label: string, root: Page | Locator = page) => root.getByLabel(label, { exact: true });
const go = async (path: string, title: string) => {
  await page.goto(path);
  await expect(heading(title)).toBeVisible();
};
function monitor(p: Page) {
  p.on('pageerror', (e) => failures.push('JS ' + e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 180));
  });
  p.on('response', (r) => {
    if (r.status() >= 500) failures.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 100));
  });
}
async function get<T>(path: string): Promise<T> {
  const r = await context.request.get('/api/' + path);
  expect(r.ok(), path).toBeTruthy();
  return r.json();
}
async function post(path: string, body: Record<string, unknown>) {
  const r = await context.request.post('/api/' + path, {
    data: body,
    headers: { 'X-Moc-App': '1', 'Idempotency-Key': randomUUID() },
  });
  expect(r.ok(), path + ' ' + (await r.text())).toBeTruthy();
  return r.json();
}
test.beforeAll(async ({ browser }) => {
  context = await browser.newContext({
    baseURL: base,
    viewport: { width: 1366, height: 900 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  page = await context.newPage();
  monitor(page);
});
test.afterAll(async () => {
  await context?.close();
});
test.afterEach(async ({ browserName }, info) => {
  if (info.status !== 'passed' && page && !page.isClosed()) {
    await page.screenshot({ path: info.outputPath('state.png') });
    console.log(browserName, (await page.locator('body').innerText()).slice(-1050));
  }
});
test('Mở quán mới, nhập hàng và mở ca', async () => {
  await page.goto('/');
  await expect(heading('Đăng nhập')).toBeVisible();
  await field('Email hoặc tên đăng nhập').fill('admin');
  await field('Mật khẩu').fill(process.env.TEST_OWNER_PASSWORD!);
  await button('Đăng nhập').click();
  await expect(heading('Tổng quan')).toBeVisible();
  await button('Dùng thực đơn gợi ý').click();
  await expect(button('Nhập kho')).toBeVisible();
  await button('Nhập kho').click();
  await expect(heading('Kho hàng')).toBeVisible();
  await button('Nhập hàng').click();
  await dialog()
    .getByRole('combobox', { name: 'Nguyên liệu 1' })
    .selectOption({ label: 'Cà phê hạt · g' });
  await dialog().getByLabel('Số lượng (g)').fill('2000');
  await dialog().getByLabel('Thành tiền cả lô').fill('550000');
  await dialog().getByRole('combobox', { name: 'Thanh toán nhà cung cấp' }).selectOption('transfer');
  await button('Xác nhận nhập hàng', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  const inv = await get<Inventory>('inventory');
  expect(inv.ingredients.find((i) => i.name === 'Cà phê hạt')?.qty).toBe(2000);
  await post('inventory/purchase', {
    supplier_id: null,
    lines: inv.ingredients
      .filter((i) => !i.qty)
      .map((i) => ({ ingredient_id: i.id, quantity: 5000, cost: 1000000, expires_on: null })),
    receive: true,
    method: 'transfer',
    due_on: null,
  });
  await go('/ca', 'Ca làm việc');
  await button('Mở ca', page.locator('main')).click();
  await button('Mở ca', dialog()).click();
  await expect(button('Chốt ca')).toBeVisible();
  await page.getByText('Kiểm tra két và tiền lẻ').click();
  await expect(page.getByText('1 / 7 việc đã xong')).toBeVisible();
});
test('Cảnh báo bảo trì theo phiên nhân viên, tự ẩn khi hủy hoặc hết lịch', async () => {
  const path = '**/api/auth/session';
  let at: string | undefined;
  await page.route(path, async (route) => {
    const response = await route.fetch();
    const headers = response.headers();
    if (at) headers['x-moc-maintenance-at'] = at;
    await route.fulfill({ response, headers });
  });
  const notice = page.locator('.maintenance-notice');
  const checkout = page.locator('.cart-bottom');
  const expectCheckoutInView = async () => {
    await expect(checkout).toBeVisible();
    // WebKit rounds intersection ratios for fractional widths. Check all four edges directly.
    await expect
      .poll(() =>
        checkout.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const cart = el.closest('.cart-box')!.getBoundingClientRect();
          return (
            box.left >= 0 &&
            box.right <= innerWidth &&
            box.top >= Math.max(0, cart.top) &&
            box.bottom <= Math.min(innerHeight, cart.bottom)
          );
        }),
      )
      .toBe(true);
  };
  try {
    at = new Date(Date.now() + 15 * 60000).toISOString();
    await go('/ban-hang', 'Bán hàng');
    await expect(notice).toContainText('Dự kiến bảo trì lúc');
    await expect(notice).toContainText('còn 15 phút');
    for (const width of [390, 960, 1366]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await notice.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(button('Tùy chỉnh Cà phê sữa đá')).toBeVisible();
      if (width > 890) {
        await expectCheckoutInView();
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expectCheckoutInView();
        await page.evaluate(() => window.scrollTo(0, 0));
      }
    }
    for (const next of [
      undefined,
      'invalid',
      new Date(Date.now() + 3600000).toISOString(),
      new Date(Date.now() - 180000).toISOString(),
    ]) {
      at = next;
      await go('/ban-hang', 'Bán hàng');
      await expect(notice).toHaveCount(0);
    }
  } finally {
    await page.unroute(path);
    await page.setViewportSize({ width: 1366, height: 900 });
  }
});
test('POS thật, thay kích cỡ, tạo thành viên, trả lại tiền và in phiếu', async ({ browserName }) => {
  // The test server never points at a real printer. Simulate an unconfigured queue.
  const { shop } = await get<Context>('context');
  await post('settings', { ...shop, print_receipt: true });
  await go('/ban-hang', 'Bán hàng');
  await button('Tùy chỉnh Cà phê sữa đá').click();
  await dialog().getByRole('button', { name: /^L / }).click();
  await dialog()
    .getByRole('button', { name: /^Thêm cà phê/ })
    .click();
  await expect(dialog().getByRole('button', { name: /^Thêm · 50/ })).toBeVisible();
  await dialog()
    .getByRole('button', { name: /^Thêm cà phê/ })
    .click();
  await button('Ít đá', dialog()).click();
  await button('Tăng số lượng', dialog()).click();
  await dialog()
    .getByRole('button', { name: /^Thêm · 80/ })
    .click();
  await button('Thêm khách hàng').click();
  await button('Thêm khách', dialog()).click();
  await field('Tên khách', dialog()).fill('Bạn An');
  await field('Số điện thoại', dialog()).fill('0000000015');
  await button('Lưu & chọn', dialog()).click();
  await expect(page.getByText('Bạn An · 0 điểm')).toBeVisible();
  await button('Thu tiền').click();
  await expect(dialog().getByRole('heading', { name: 'Thanh toán' })).toBeVisible();
  await dialog().getByLabel('Tiền khách đưa').fill('100000');
  await expect(dialog().getByText(/20\.000/)).toBeVisible();
  await button('Xác nhận thu', dialog()).click();
  await expect(dialog().getByText('Đã thanh toán')).toBeVisible();
  await expect(dialog().getByText('+8')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-only')).toBeVisible();
  await expect(page.locator('.print-only')).toContainText('PHIẾU THANH TOÁN');
  // Printing to a PDF is available only in Chromium. All engines verify the print view above.
  if (browserName === 'chromium') {
    const pdf = await page.pdf({ format: 'A5' });
    expect(pdf.byteLength).toBeGreaterThan(2000);
  }
  await page.emulateMedia({ media: 'screen' });
  await button('Đóng', dialog()).click();
  await go('/pha-che', 'Quầy pha chế');
  await expect(page.getByText('Cà phê sữa đá · L')).toBeVisible();
  await expect(page.getByText('Ít đá')).toBeVisible();
  for (const label of ['Bắt đầu pha', 'Pha xong', 'Đã phục vụ']) await button(label).click();
  await expect(page.locator('.kitchen-card')).toHaveCount(0);
  const inv = await get<Inventory>('inventory');
  expect(inv.ingredients.find((i) => i.name === 'Cà phê hạt')!.qty).toBe(1948);
});
test('Không gửi lại phiếu thanh toán khi quản lý chưa xác nhận', async () => {
  await go('/cai-dat?tab=jobs', 'Cài đặt');
  const row = page.getByRole('row').filter({ hasText: 'Phiếu thanh toán' });
  await expect(row).toContainText('Chờ cấu hình');
  await button('Thử lại', row).click();
  await expect(dialog()).toContainText('Kiểm tra máy in');
  await expect(button('Xếp lại hàng đợi', dialog())).toBeVisible();
  await button('Quay lại', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  const jobs = await get<import('#shared/model').Job[]>('jobs');
  expect(jobs[0].attempts).toBe(0);
  expect(jobs[0].state).toBe('held');
  const { shop } = await get<Context>('context');
  await post('settings', { ...shop, print_receipt: false });
});
test('Khách điện thoại gọi QR, quầy duyệt và phục vụ, khách theo dõi', async ({ browser }) => {
  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
    baseURL: base,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    isMobile: true,
    hasTouch: true,
  });
  monitor(guest);
  await go('/ban', 'Bàn & đặt chỗ');
  await page.locator('.table-tile').filter({ hasText: 'Bàn 01' }).click();
  await button('Mã QR', dialog()).click();
  const link = await dialog().getByRole('link', { name: 'Mở thực đơn' }).getAttribute('href');
  expect(link).toContain('/goi-mon/');
  await expect(dialog().locator('img')).toBeVisible();
  await guest.goto(link!);
  await button('Thêm Bạc xỉu', guest).tap();
  await guest.getByRole('button', { name: /Giỏ hàng · 1 món/ }).tap();
  await guest.getByLabel('Tên bạn').fill('Khách QR');
  await guest.getByRole('button', { name: 'Gửi đơn · 1 món' }).tap();
  await expect(guest.getByRole('heading', { name: 'Chờ duyệt' })).toBeVisible();
  await expect(guest.getByRole('link', { name: 'Gọi thêm món' })).toBeVisible();
  for (const width of [320, 390]) {
    await guest.setViewportSize({ width, height: 844 });
    const logo = (await guest.locator('main > .brand').boundingBox())!;
    const ticket = (await guest.locator('main > section').boundingBox())!;
    expect(ticket.y).toBeGreaterThanOrEqual(logo.y + logo.height);
    expect(ticket.width).toBeGreaterThanOrEqual(width - 40);
    expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await go('/don-hang?status=pending', 'Đơn hàng');
  await page.locator('tr').filter({ hasText: 'Khách QR' }).click();
  await button('Duyệt đơn', dialog()).click();
  await expect(button('Bắt đầu pha', dialog())).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole('heading', { name: 'Chờ pha' })).toBeVisible();
  await go('/ban', 'Bàn & đặt chỗ');
  await button('Gọi nhân viên', guest).tap();
  await expect(button('Đã gọi nhân viên', guest)).toBeDisabled();
  const call = page.locator('.service-call');
  await expect(call).toContainText('Bàn 01 · Gọi nhân viên');
  await button('Đã hỗ trợ', call).click();
  await expect(call).toHaveCount(0);
  await button('Nhờ tính tiền', guest).tap();
  await expect(button('Đã nhờ tính tiền', guest)).toBeDisabled();
  await expect(call).toContainText('Bàn 01 · Nhờ tính tiền');
  expect(await guest.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
  await button('Xem đơn', call).click();
  await button('Thanh toán', dialog()).click();
  await button('Thẻ', dialog()).click();
  await dialog()
    .getByText(/Đã kiểm tra và nhận đủ/)
    .click();
  await button('Xác nhận thu', dialog()).click();
  for (const label of ['Bắt đầu pha', 'Pha xong', 'Đã phục vụ']) await button(label, dialog()).click();
  await guest.reload();
  await expect(guest.getByRole('heading', { name: 'Đã phục vụ' })).toBeVisible();
  await expect(guest.getByText('Đã thanh toán')).toBeVisible();
  await expect(button('Nhờ tính tiền', guest)).toHaveCount(0);
  expect((await get<Context>('context')).request_count).toBe(0);
  expect((await get<Context>('context')).active_orders).toBe(0);
  await guest.close();
});
test('Chỉnh thực đơn, tải ảnh, áp dụng khuyến mãi, thông tin quán và kiểm kê', async () => {
  await go('/thuc-don', 'Thực đơn');
  await button('Thêm món').click();
  await field('Tên món', dialog()).fill('Bánh bơ');
  await button('Chọn ảnh món', dialog()).click();
  await dialog()
    .locator('input[type=file]')
    .setInputFiles(join(process.cwd(), 'apps/web/public/photos/13.webp'));
  await expect(page.locator('.select-photo img')).toHaveAttribute('src', /^\/api\/photos\//);
  await button('Lưu món', dialog()).click();
  await expect(page.getByText('Bánh bơ', { exact: true })).toBeVisible();
  await go('/khach-hang', 'Khách hàng');
  await button('Khuyến mãi').click();
  await button('Tạo mã ưu đãi').click();
  await field('Mã ưu đãi', dialog()).fill('THU10');
  await button('Lưu mã', dialog()).click();
  await expect(page.getByText('THU10')).toBeVisible();
  await go('/ban-hang', 'Bán hàng');
  await button('Thêm Bánh bơ').click();
  await button('Ưu đãi & điểm').click();
  await dialog().locator('select').selectOption('THU10');
  await dialog()
    .getByRole('button', { name: /Áp dụng/ })
    .click();
  await button('Gửi pha chế').click();
  await expect(dialog().getByText(/28\.800/)).toBeVisible();
  await button('Hủy đơn', dialog()).click();
  await field('Lý do', dialog()).fill('Đổi yêu cầu');
  await button('Xác nhận hủy', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  await go('/cai-dat', 'Cài đặt');
  await field('Tên quán').fill('Quán kiểm thử');
  await button('Lưu cài đặt').click();
  await expect(page.locator('.shop-name')).toContainText('Quán kiểm thử');
  await go('/kho', 'Kho hàng');
  await page.locator('tr').filter({ hasText: 'Cà phê hạt' }).click();
  await button('Kiểm kê / Hao hụt', dialog()).click();
  await dialog()
    .getByLabel(/đếm được/)
    .fill('1947');
  await field('Lý do điều chỉnh', dialog()).fill('Tồn thực kiểm');
  await button('Ghi điều chỉnh', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  expect((await get<Inventory>('inventory')).ingredients.find((i) => i.name === 'Cà phê hạt')!.qty).toBe(
    1947,
  );
});
test('Nhân viên, thu chi, chốt ca và sổ báo cáo', async () => {
  await go('/nhan-vien', 'Nhân viên');
  await button('Thêm nhân viên').click();
  await field('Họ và tên', dialog()).fill('Thử Thu Ngân');
  await field('Tên đăng nhập', dialog()).fill('thungan');
  const email = 'thungan@example.test';
  await field('Email nhận mã xác minh', dialog()).fill(email);
  await button('Lưu nhân viên', dialog()).click();
  await expect(button('Sao chép lời mời', dialog())).toBeVisible();
  const invite = await field('Liên kết kích hoạt', dialog()).inputValue();
  await button('Đóng', dialog()).last().click();
  const staff = await context.browser()!.newPage({ viewport: { width: 390, height: 850 } });
  try {
    // Simulate opening an invite on a shared device with an existing session.
    const previous = await staff.request.post(base + '/api/auth/login', {
      data: { username: 'admin', password: process.env.TEST_OWNER_PASSWORD },
      headers: { 'X-Moc-App': '1', 'Idempotency-Key': randomUUID(), Origin: base },
    });
    expect(previous.ok()).toBe(true);
    await staff.goto(invite);
    await button('Đăng xuất và kích hoạt', staff).click();
    await expect(staff.getByLabel('Tên đăng nhập', { exact: false })).toHaveValue('thungan');
    await staff.locator('input[type=email]').fill(email);
    const password = randomUUID();
    await staff.getByLabel('Mật khẩu mới', { exact: true }).fill(password);
    await staff.getByLabel('Nhập lại mật khẩu', { exact: true }).fill(password);
    await button('Gửi mã xác thực', staff).click();
    const otp = staff.locator('[autocomplete=one-time-code]');
    await expect(otp).toBeVisible();
    await otp.fill(await mailCode(email, 'activate'));
    await button('Kích hoạt và đăng nhập', staff).click();
    await expect(otp).not.toBeVisible();
    await staff.reload();
    await expect(staff.locator('main h1')).toBeVisible();
    await expect(staff.locator('.login')).toHaveCount(0);
    const current = await staff.request.get(base + '/api/auth/session');
    expect((await current.json()).user.username).toBe('thungan');
    expect(await staff.evaluate(() => location.hash)).toBe('');
  } finally {
    await staff.close();
  }
  await expect(page.getByText('Thử Thu Ngân')).toBeVisible();
  await button('Chấm công vào').click();
  await button('Chấm công ra').click();
  await go('/so-quy', 'Sổ quỹ');
  await button('Lập phiếu').click();
  await field('Phân loại', dialog()).fill('Điện');
  await dialog().getByLabel('Số tiền').fill('15000');
  await field('Nội dung, chứng từ', dialog()).fill('Trả tiền điện');
  await button('Ghi sổ', dialog()).click();
  await expect(page.getByText('Trả tiền điện')).toBeVisible();
  await go('/ca', 'Ca làm việc');
  await button('Chốt ca').click();
  await dialog().getByLabel('Tiền mặt đếm thực tế').fill('565000');
  await expect(dialog().getByText('Đã khớp két tiền.')).toBeVisible();
  await button('Xác nhận chốt ca', dialog()).click();
  await expect(page.getByText('Chưa có ca bán hàng đang mở')).toBeVisible();
  await go('/bao-cao', 'Báo cáo kinh doanh');
  await expect(page.locator('.metric-number').first()).toContainText('115.000');
  const file = page.waitForEvent('download');
  await button('Xuất báo cáo').click();
  expect((await file).suggestedFilename()).toMatch(/^bao-cao-/);
});
test('Đọc hóa đơn XML cục bộ, đổi kg sang g, chống ghi hai lần và kiểm tra bản nháp', async () => {
  const xml =
    '<HDon xmlns="urn:test"><DLHDon><TTChung><KHMSHDon>2</KHMSHDon><KHHDon>C26TEST</KHHDon><SHDon>000019</SHDon><NLap>' +
    dateVN() +
    '</NLap><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><Ten>Nông trại thử</Ten><MST>0100000000</MST></NBan><DSHHDVu><HHDVu><TChat>1</TChat><THHDVu>Cà phê hạt</THHDVu><DVTinh>kg</DVTinh><SLuong>3</SLuong><ThTien>600000</ThTien></HHDVu></DSHHDVu><TToan><TgTTTBSo>648000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>';
  const stock = async () =>
    (await get<Inventory>('inventory')).ingredients.find((i) => i.name === 'Cà phê hạt')!.available;
  const before = await stock();
  await go('/kho?tab=receipts', 'Kho hàng');
  await button('Nhập XML').click();
  const upload = async (content: string) =>
    dialog()
      .getByLabel('Chọn tệp XML')
      .setInputFiles({ name: 'nhap.xml', mimeType: 'text/xml', buffer: Buffer.from(content) });
  await upload('<!DOCTYPE test>' + xml);
  await expect(dialog().getByText(/khai báo không hỗ trợ/)).toBeVisible();
  await upload(xml);
  await expect(dialog().getByText('3.000 g', { exact: true })).toBeVisible();
  await expect(dialog().getByLabel('Giá vốn cả lô (₫)')).toHaveValue('648000');
  await dialog().getByText('Đã kiểm tra nguyên liệu, đơn vị và tổng tiền.').click();
  await button('Lưu phiếu nháp từ XML', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  const saved = (await get<Inventory>('inventory')).purchases.find(
    (p) => p.invoice_ref === '0100000000:2C26TEST:19',
  );
  expect(saved?.state).toEqual('draft');
  expect(saved?.total).toEqual(648000);
  expect(saved?.lines[0].quantity).toEqual(3000);
  expect(await stock()).toBe(before);
  await button('Nhập XML').click();
  await upload(xml);
  await expect(dialog().getByText(/Hóa đơn đã có trong phiếu/)).toBeVisible();
  await button('Đóng', dialog()).click();
});
test('Khách tự đặt và hủy bàn trên điện thoại không có tài khoản', async ({ browser }) => {
  await go('/cai-dat', 'Cài đặt');
  await page.getByText('Cho khách đặt chỗ và tự chọn khung giờ còn bàn').click();
  await button('Lưu cài đặt').click();
  await expect.poll(async () => (await get<Context>('context')).shop.booking_enabled).toBeTruthy();
  const mobile = await browser.newPage({
    baseURL: base,
    viewport: { width: 390, height: 844 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  monitor(mobile);
  try {
    await mobile.goto('/dat-ban');
    const day = mobile.getByLabel('Ngày đến');
    const input = await day.elementHandle();
    await day.fill(addDays(dateVN(), 2));
    await button('10:00', mobile).click();
    await mobile.getByLabel('Số khách').selectOption('3');
    await expect(button('10:00', mobile)).toHaveAttribute('aria-pressed', 'false');
    expect(await input!.evaluate((el) => el.isConnected)).toBe(true);
    await button('10:00', mobile).click();
    await field('Tên của bạn', mobile).fill('Nguyễn Khách');
    await field('Số điện thoại', mobile).fill('0000111100');
    await button('Xác nhận đặt bàn lúc 10:00', mobile).click();
    await expect(mobile.getByText('Đã giữ bàn cho bạn')).toBeVisible();
    expect(await mobile.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
    await go('/ban', 'Bàn & đặt chỗ');
    await page.getByRole('button', { name: /Lịch đặt ·/ }).click();
    await expect(page.getByText(/Nguyễn Khách/)).toBeVisible();
    await button('Hủy đặt bàn', mobile).click();
    await button('Xác nhận hủy', mobile).click();
    await expect(mobile.getByRole('heading', { name: 'Đã hủy' })).toBeVisible();
    await expect(page.getByText('Đã hủy', { exact: true })).toBeVisible();
  } finally {
    await mobile.close();
  }
});
test('Chốt phiếu lương và kiểm tra sổ quỹ trên giao diện', async () => {
  const day = addDays(dateVN(), -1);
  const team = await get<import('#shared/model').Team>('team?start=' + day + '&end=' + day);
  const emp = team.staff.find((s) => s.username === 'thungan')!;
  await post('team/attendance', {
    staff_id: emp.id,
    clock_in: day + 'T06:00:00+07:00',
    clock_out: day + 'T10:00:00+07:00',
    note: 'Kiểm tra công',
  });
  await go('/nhan-vien', 'Nhân viên');
  await button('Bảng lương').click();
  const line = page.getByRole('row').filter({ hasText: 'Thử Thu Ngân' });
  await expect(line).toContainText('100.000');
  await button('Ghi trả lương', line).click();
  await expect(button('Ghi trả vào sổ quỹ', dialog())).toBeDisabled();
  await dialog().getByText('Đã đối chiếu bảng công và thực trả số tiền trên.').click();
  await button('Ghi trả vào sổ quỹ', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  await page.getByRole('button', { name: /Xem phiếu lương/ }).click();
  await expect(dialog()).toContainText('100.000');
  await expect(button('In phiếu lương', dialog())).toBeVisible();
  await button('Đóng', dialog()).click();
  await go('/so-quy', 'Sổ quỹ');
  await expect(page.getByText('Lương nhân viên', { exact: true })).toBeVisible();
});
test('So sánh hai phương án, lấy số từ báo cáo, kiểm tra hòa vốn và xuất CSV', async () => {
  await go('/bao-cao', 'Báo cáo kinh doanh');
  await button('Tính hòa vốn').click();
  await expect(heading('Tính hòa vốn')).toBeVisible();
  await button('Lấy số từ báo cáo').click();
  await expect(field('Đơn mỗi ngày')).toHaveValue('2');
  await expect(field('Thu thuần mỗi đơn (₫)')).toHaveValue('57500');
  await field('Tên phương án').fill('Mặt bằng A');
  await field('Đơn mỗi ngày').fill('80');
  await field('Thu thuần mỗi đơn (₫)').fill('45000');
  await field('Giá vốn mỗi đơn (₫)').fill('15000');
  await field('Chi khác mỗi đơn (₫)').fill('2000');
  await field('Thuê mặt bằng (₫)').fill('15000000');
  await field('Lương và phụ cấp (₫)').fill('24000000');
  await field('Cố định khác (₫)').fill('6000000');
  await field('Vốn ban đầu (₫)').fill('200000000');
  await expect(page.locator('.plan-main')).toHaveText('54 đơn/ngày');
  await expect(page.getByText('10 tháng', { exact: true })).toBeVisible();
  await button('Lưu phương án').click();
  await expect(page.getByRole('row').filter({ hasText: 'Mặt bằng A' })).toContainText('22.200.000');
  await button('Tạo bản sao').click();
  await field('Tên phương án').fill('Mặt bằng B');
  await field('Thuê mặt bằng (₫)').fill('30000000');
  await expect(page.locator('.plan-main')).toHaveText('72 đơn/ngày');
  await button('Lưu phương án').click();
  await expect(page.getByRole('row').filter({ hasText: 'Mặt bằng B' })).toContainText('7.200.000');
  await page.reload();
  await expect(field('Tên phương án')).toHaveValue('Mặt bằng B');
  const download = page.waitForEvent('download');
  await button('Xuất CSV').click();
  expect((await download).suggestedFilename()).toMatch(/^phuong-an/);
  await button('Xóa').click();
  await button('Xóa phương án', dialog()).click();
  await expect(page.getByRole('row').filter({ hasText: 'Mặt bằng B' })).toHaveCount(0);
  await expect(field('Tên phương án')).toHaveValue('Mặt bằng A');
});
test('Tất cả màn hình co dãn trên điện thoại và máy tính bảng', async () => {
  test.setTimeout(180000);
  for (const [width, height] of [
    [390, 844],
    [820, 1050],
    [1280, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (const path of [
      '/',
      '/ban-hang',
      '/don-hang',
      '/pha-che',
      '/ban',
      '/ca',
      '/thuc-don',
      '/kho',
      '/khach-hang',
      '/nhan-vien',
      '/so-quy',
      '/bao-cao',
      '/bao-cao?view=ke-hoach',
      '/cai-dat',
    ]) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('.wait')).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw, path + ' tại ' + width + ' px').toBeLessThanOrEqual(width + 1);
    }
  }
  expect(failures).toEqual([]);
});

test('Chủ quán cũ gắn email, đặt mật khẩu riêng rồi khôi phục không cần ứng dụng xác thực', async () => {
  const email = 'owner@example.test',
    password = randomUUID();
  await page.setViewportSize({ width: 1280, height: 920 });
  await go('/', 'Tổng quan');
  await button('Tài khoản').click();
  await button('Xác minh email và đặt mật khẩu', dialog()).click();
  await field('Mật khẩu hiện tại', dialog()).fill(process.env.TEST_OWNER_PASSWORD!);
  await dialog().locator('input[type=email]').fill(email);
  await field('Mật khẩu mới', dialog()).fill(password);
  await field('Nhập lại mật khẩu', dialog()).fill(password);
  await button('Gửi mã xác thực', dialog()).click();
  const code = page.locator('[autocomplete=one-time-code]');
  await expect(code).toBeVisible();
  await code.fill(await mailCode(email, 'bind'));
  await button('Xác minh và lưu mật khẩu', dialog()).click();
  await expect(dialog()).toHaveCount(0);
  await button('Tài khoản').click();
  await button('Đăng xuất', dialog()).click();
  await field('Email hoặc tên đăng nhập').fill(email);
  await field('Mật khẩu').fill(password);
  await page.getByRole('checkbox', { name: 'Ghi nhớ đăng nhập' }).check();
  await button('Đăng nhập').click();
  await expect(heading('Tổng quan')).toBeVisible();
  expect(
    (await context.cookies()).some((x) => x.name === 'moc_test' && x.expires > Date.now() / 1000),
  ).toBeTruthy();
  await button('Tài khoản').click();
  await button('Đăng xuất', dialog()).click();
  await button('Quên mật khẩu?').click();
  await page.locator('input[type=email]').fill(email);
  await button('Gửi mã xác thực').click();
  await expect(code).toBeVisible();
  await code.fill(await mailCode(email, 'reset'));
  const next = randomUUID();
  await field('Mật khẩu mới').fill(next);
  await field('Nhập lại mật khẩu').fill(next);
  await button('Xác minh và lưu mật khẩu').click();
  await expect(heading('Tổng quan')).toBeVisible();
});
