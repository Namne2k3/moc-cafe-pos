import assert from 'node:assert/strict';

// Units are pixels on the master sheet. Each table is placed once.
// The gaps between columns are reserved for orthogonal connectors.
export const width = 2828,
  height = 2610,
  cardWidth = 312,
  head = 40,
  row = 22;
const x = [96, 524, 1044, 1472, 1992, 2420];
const zones = [
  [
    'crm',
    'Khách hàng & ưu đãi',
    '#7148a1',
    '#f4eefb',
    0,
    140,
    710,
    [
      ['promotions', 0, 298],
      ['customers', 1, 226],
      ['point_entries', 1, 482],
    ],
  ],
  [
    'sales',
    'Bán hàng & phục vụ',
    '#07684f',
    '#e6f5ee',
    0,
    750,
    1794,
    [
      ['cafe_tables', 0, 866],
      ['reservations', 0, 1134],
      ['service_requests', 0, 1528],
      ['orders', 1, 866],
    ],
  ],
  [
    'payment',
    'Thanh toán & chứng từ',
    '#165993',
    '#eaf3ff',
    0,
    1834,
    2570,
    [
      ['jobs', 0, 2000],
      ['payments', 1, 1934],
      ['bank_events', 1, 2262],
    ],
  ],
  [
    'shift',
    'Vận hành ca',
    '#126a80',
    '#e7f6fa',
    1,
    140,
    595,
    [
      ['shifts', 2, 272],
      ['routines', 3, 222],
      ['routine_checks', 3, 405],
    ],
  ],
  [
    'people',
    'Nhân sự & phân quyền',
    '#9d3f67',
    '#fcf0f5',
    1,
    635,
    1682,
    [
      ['staff', 2, 712],
      ['sessions', 2, 1080],
      ['schedules', 2, 1218],
      ['audit', 2, 1438],
      ['attendance', 3, 816],
      ['payouts', 3, 1168],
    ],
  ],
  [
    'inventory',
    'Mua hàng & kho',
    '#94551a',
    '#fdf4e2',
    1,
    1722,
    2570,
    [
      ['stock_moves', 2, 1802],
      ['lots', 2, 2100],
      ['suppliers', 2, 2378],
      ['purchases', 3, 1802],
      ['ingredients', 3, 2322],
    ],
  ],
  [
    'system',
    'Cấu hình & hệ thống',
    '#47576f',
    '#edf1f6',
    2,
    140,
    842,
    [
      ['commands', 4, 232],
      ['maintenance', 4, 462],
      ['schema_migrations', 4, 672],
      ['shop', 5, 232],
    ],
  ],
  [
    'finance',
    'Sổ quỹ & kế hoạch',
    '#46469d',
    '#eeeeff',
    2,
    882,
    1636,
    [
      ['business_plans', 4, 978],
      ['entries', 4, 1256],
      ['expense_rules', 5, 978],
      ['bills', 5, 1304],
    ],
  ],
  [
    'menu',
    'Thực đơn & công thức',
    '#9a442e',
    '#fff0e8',
    2,
    1676,
    2232,
    [
      ['recipes', 4, 1824],
      ['toppings', 4, 1976],
      ['products', 5, 1766],
      ['photos', 5, 2082],
    ],
  ],
];

export const captions = {
  attendance: 'Chấm công',
  audit: 'Nhật ký thao tác',
  bank_events: 'Giao dịch ngân hàng',
  bills: 'Các khoản phải trả',
  business_plans: 'Phương án kinh doanh',
  cafe_tables: 'Bàn tại quán',
  commands: 'Chống ghi trùng',
  customers: 'Thành viên',
  entries: 'Bút toán thu chi',
  expense_rules: 'Chi phí định kỳ',
  ingredients: 'Nguyên liệu',
  jobs: 'Hàng đợi in và hóa đơn',
  lots: 'Lô nguyên liệu',
  maintenance: 'Bảo trì và sao lưu',
  orders: 'Đơn bán hàng',
  payments: 'Thu và hoàn tiền',
  payouts: 'Phiếu lương',
  photos: 'Ảnh thực đơn',
  point_entries: 'Biến động điểm',
  products: 'Món trên thực đơn',
  promotions: 'Mã ưu đãi',
  purchases: 'Phiếu mua hàng',
  recipes: 'Định mức món',
  reservations: 'Lịch đặt bàn',
  routine_checks: 'Xác nhận việc trong ca',
  routines: 'Việc theo ca',
  schedules: 'Lịch làm việc',
  schema_migrations: 'Lịch sử lược đồ',
  service_requests: 'Yêu cầu của khách',
  sessions: 'Phiên đăng nhập',
  shifts: 'Ca bán hàng',
  shop: 'Tùy chọn của quán',
  staff: 'Tài khoản nhân viên',
  stock_moves: 'Biến động kho',
  suppliers: 'Nhà cung cấp',
  toppings: 'Món thêm',
};

export function layout({ tables, edges, version }) {
  const byName = new Map(tables.map((t) => [t.name, t]));
  const cards = [];
  const groups = zones.map(([id, name, color, fill, col, top, bottom, places], i) => {
    const group = {
      id,
      name,
      color,
      fill,
      x: 36 + 948 * col,
      y: top,
      w: 860,
      h: bottom - top,
      no: String(i + 1).padStart(2, '0'),
      members: places.map((p) => p[0]),
    };
    for (const [key, slot, y] of places) {
      const t = byName.get(key);
      assert.ok(t && captions[key], key);
      const mixed = new Set(edges.filter((e) => e.parent === key).map((e) => e.optional)).size > 1;
      let offset = head;
      const columns = t.columns.map((c) => {
        const h = c.pk && mixed ? 38 : row;
        const f = { ...c, y: y + offset, h, cy: y + offset + h / 2 };
        offset += h;
        return f;
      });
      cards.push({
        ...t,
        columns,
        x: x[slot],
        y,
        w: cardWidth,
        h: offset,
        group: id,
        color,
        caption: captions[key],
        mixed,
      });
    }
    return group;
  });
  assert.deepEqual(
    cards.map((c) => c.name).sort(),
    tables.map((t) => t.name).sort(),
    'Có bảng mới chưa được đặt hoặc bị đặt trùng.',
  );
  return { cards, edges, groups, version, width, height };
}
