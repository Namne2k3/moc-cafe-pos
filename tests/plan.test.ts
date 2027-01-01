import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectMonth, reportAssumptions, planLimits, type Assumptions } from '#shared/plan';

const sample: Assumptions = {
  days: 30,
  orders_per_day: 80,
  average_bill: 45000,
  average_cost: 15000,
  other_per_order: 2000,
  rent: 15000000,
  wages: 24000000,
  other_fixed: 6000000,
  investment: 200000000,
};
test('Tính đủ số đơn nguyên để bù chi phí, tách vốn đầu tư khỏi kết quả tháng', () => {
  const base = projectMonth(sample)!;
  assert.equal(base.margin, 28000);
  assert.equal(base.fixed, 45000000);
  assert.equal(base.minimum, 1608);
  assert.equal(base.daily, 54);
  assert.equal(base.sales, 108000000);
  assert.equal(base.variable, 40800000);
  assert.equal(base.balance, 22200000);
  assert.equal(base.months, 10);
  assert.deepEqual(
    base.sensitivity.map((s) => s.balance),
    [8760000, 22200000, 35640000],
  );
  assert.equal(projectMonth({ ...sample, investment: 0 })!.balance, base.balance);
  assert.equal(projectMonth({ ...sample, investment: 0 })!.months, null);
});
test('Không chia cho 0, không hứa hẹn hoàn vốn khi mỗi đơn gây lỗ', () => {
  const loss = projectMonth({ ...sample, average_bill: 14000 })!;
  assert.equal(loss.months, null);
  assert.equal(loss.daily, null);
  assert.equal(loss.minimum, null);
  assert.equal(loss.balance, -52200000);
  assert.equal(projectMonth({ ...sample, average_bill: 17000 })!.minimum, null);
  assert.equal(projectMonth({ ...sample, days: 0 }), null);
  assert.equal(projectMonth({ ...sample, orders_per_day: 1.5 }), null);
  assert.equal(projectMonth({ ...sample, average_cost: -1 }), null);
  assert.equal(projectMonth({ ...sample, rent: NaN }), null);
  assert.equal(projectMonth({ ...sample, days: 32 }), null);
  assert.ok(Number.isSafeInteger(projectMonth(planLimits)!.balance));
});
test('Bình quân chỉ lấy ngày có đơn, tính hoàn tiền trong doanh thu thuần và hao hụt vào giá vốn', () => {
  const current = { orders: 120, net: 4560000, cogs: 1530000, loss: 30000 };
  const daily = [{ orders: 0 }, { orders: 54 }, { orders: 66 }];
  assert.deepEqual(reportAssumptions({ current, daily }), {
    average_bill: 38000,
    average_cost: 13000,
    orders_per_day: 60,
    activeDays: 2,
  });
  assert.equal(reportAssumptions({ current: { ...current, orders: 0 }, daily }), null);
  assert.equal(reportAssumptions({ current: { ...current, net: -1 }, daily }), null);
  assert.equal(reportAssumptions({ current, daily: [] }), null);
});
