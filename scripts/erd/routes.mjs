import assert from 'node:assert/strict';

// Directions are relative to the child column, then the referenced key.
// Intermediate waypoints alternate between x and y. Shared lanes always
// lead to the same key with the same cardinality at the parent end.
const routes = {
  'point_entries.customer_id': ['LL', 490],
  'point_entries.order_id': ['LL', 464],
  'orders.shift_id': ['RL', 898],
  'orders.table_id': ['LR', 446],
  'orders.created_by': ['RL', 950],
  'orders.customer_id': ['RR', 870],
  'orders.promo_id': ['LR', 434],
  'reservations.table_id': ['LL', 66],
  'reservations.created_by': ['LL', 46, 815, 950],
  'service_requests.order_id': ['RL', 492],
  'service_requests.resolved_by': ['LL', 46, 815, 950],
  'jobs.order_id': ['RL', 492],
  'payments.order_id': ['LL', 492],
  'payments.shift_id': ['RL', 898],
  'payments.actor_id': ['RL', 950],
  'bank_events.order_id': ['LL', 464],
  'shifts.opened_by': ['LL', 1010],
  'shifts.closed_by': ['LL', 984],
  'routine_checks.routine_id': ['RR', 1820],
  'routine_checks.shift_id': ['LR', 1402],
  'routine_checks.actor_id': ['LR', 1432],
  'sessions.staff_id': ['RR', 1386],
  'schedules.staff_id': ['RR', 1386],
  'audit.actor_id': ['LL', 1010],
  'attendance.staff_id': ['LR', 1404],
  'attendance.payout_id': ['RR', 1820],
  'payouts.staff_id': ['LR', 1404],
  'payouts.entry_id': ['RL', 1876],
  'payouts.created_by': ['LR', 1404],
  'stock_moves.ingredient_id': ['RL', 1384],
  'stock_moves.lot_id': ['LL', 1010],
  'stock_moves.order_id': ['LR', 884],
  'stock_moves.actor_id': ['LL', 950],
  'lots.ingredient_id': ['RL', 1384],
  'lots.purchase_id': ['RL', 1424],
  'purchases.supplier_id': ['LR', 1444],
  'purchases.created_by': ['LR', 1404],
  'purchases.suggested_by_shift': ['RR', 1900, 564, 1384],
  'ingredients.supplier_id': ['LR', 1444],
  'business_plans.updated_by': ['LR', 1850],
  'entries.shift_id': ['LR', 1900, 564, 1384],
  'entries.actor_id': ['LR', 1850],
  'entries.purchase_id': ['LR', 1920],
  'entries.bill_id': ['RL', 2360],
  'bills.rule_id': ['RR', 2768],
  'recipes.product_id': ['RL', 2364],
  'recipes.ingredient_id': ['LR', 1864],
  'toppings.product_id': ['RL', 2364],
  'toppings.ingredient_id': ['LR', 1864],
};

function compact(points) {
  const result = [];
  for (const p of points) {
    let previous = result.at(-1);
    if (previous && previous[0] === p[0] && previous[1] === p[1]) continue;
    const earlier = result.at(-2);
    if (earlier && [0, 1].some((k) => p[k] === previous[k] && p[k] === earlier[k])) result.pop();
    result.push(p);
  }
  return result;
}
export function route(map) {
  assert.deepEqual(
    Object.keys(routes).sort(),
    map.edges.map((e) => e.id).sort(),
    'Đường nối và tập khóa ngoại không khớp.',
  );
  const cards = new Map(map.cards.map((c) => [c.name, c]));
  for (const edge of map.edges) {
    const [sides, ...steps] = routes[edge.id];
    const child = cards.get(edge.child),
      parent = cards.get(edge.parent);
    const c = child.columns.find((f) => f.name === edge.column),
      p = parent.columns.find((f) => f.name === edge.target);
    const start = [child.x + (sides[0] === 'L' ? 0 : child.w), c.cy];
    const end = [
      parent.x + (sides[1] === 'L' ? 0 : parent.w),
      p.cy + (parent.mixed ? (edge.optional ? 8 : -8) : 0),
    ];
    const path = [start];
    for (const [i, s] of steps.entries()) {
      const next = path.at(-1).slice();
      next[i % 2] = s;
      path.push(next);
    }
    path.push([path.at(-1)[0], end[1]], end);
    edge.points = compact(path);
    edge.color = parent.color;
    edge.sides = sides;
    edge.anchor = (end[1] - p.y) / p.h;
  }
  return map;
}

// Treat all table bodies and section labels as obstacles, including tables
// unrelated to the current FK. An intersection is a crossing, never a join.
export function validate(map) {
  const obstacles = map.cards.map((c) => ({ ...c, label: c.name }));
  const ports = new Set();
  for (const g of map.groups) {
    for (const c of map.cards.filter((c) => g.id === c.group)) {
      assert.ok(
        c.x >= g.x + 20 && c.y >= g.y + 68 && c.x + c.w <= g.x + g.w - 20 && c.y + c.h <= g.y + g.h - 18,
        c.name + ' ngoài nền',
      );
    }
    obstacles.push({ x: g.x + 47, y: g.y + 14, w: 330, h: 42, label: g.name });
  }
  obstacles.push({ x: 1932, y: 2272, w: 860, h: 298, label: 'Chú giải' });
  for (const [i, t] of map.cards.entries()) {
    for (const other of map.cards.slice(i + 1)) {
      assert.ok(
        t.x + t.w < other.x || t.x > other.x + other.w || t.y + t.h < other.y || t.y > other.y + other.h,
        t.name + ' / ' + other.name,
      );
    }
  }
  const segments = [];
  for (const e of map.edges) {
    const pts = e.points;
    for (const i of [0, pts.length - 1]) {
      const [x, y] = pts[i],
        v = pts[i === 0 ? 1 : i - 1];
      const dir = e.sides[i === 0 ? 0 : 1] === 'L' ? -1 : 1;
      assert.ok(y === v[1] && (v[0] - x) * dir >= 25, e.id + ' sai hướng cổng');
      ports.add(x + ',' + y);
    }
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i];
      assert.ok((a === c) !== (b === d), e.id + ' chéo');
      const l = Math.min(a, c),
        r = Math.max(a, c),
        t = Math.min(b, d),
        z = Math.max(b, d);
      for (const box of obstacles) {
        const pad =
          (box.label === e.child && i === 1) || (box.label === e.parent && i === pts.length - 1) ? 0 : 8;
        if (l < box.x + box.w + pad && r > box.x - pad && t < box.y + box.h + pad && z > box.y - pad)
          throw Error(e.id + ' chạm ' + box.label + ' ' + JSON.stringify(pts));
      }
      const key = e.parent + '.' + e.target + (e.optional ? '?' : '!');
      for (const s of segments) {
        if (s.key === key) continue;
        const overlap =
          a === c
            ? s.l === s.r && s.l === a && s.z > t && z > s.t
            : s.t === s.z && s.t === b && s.r > l && r > s.l;
        assert.ok(!overlap, e.id + ' chồng trên ' + s.id);
      }
      segments.push({ l, r, t, z, key, id: e.id });
    }
  }
  return { ports: ports.size, segments };
}
