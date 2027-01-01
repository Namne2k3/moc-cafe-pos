import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextOrderState } from '#shared/order-state';
import type { Promotion } from '#shared/model';
import { priceCart } from '../apps/web/src/features/pos/lib/price-cart';
import { preparePayment, cashSuggestions } from '../apps/web/src/features/orders/lib/payment';

const promo: Promotion = {
  id: 'p',
  code: 'MOC',
  kind: 'percent',
  value: 20,
  min_total: 50000,
  max_discount: 15000,
  starts_on: '2026-01-01',
  ends_on: '2026-12-31',
  quota: 3,
  uses: 1,
  active: true,
};
const cart = {
  promos: [promo],
  today: '2026-02-01',
  promo: 'MOC',
  subtotal: 100000,
  points: 100,
  balance: 90,
  pointValue: 1000,
};
const payment = {
  due: 65000,
  pay: 'cash',
  cash: 100000,
  first: 25000,
  second: 'transfer',
  confirmed: false,
  reason: '',
  sepay: false,
  manage: false,
} as const;

test('Ưu đãi bị giới hạn trước khi đổi điểm và số tiền phải trả không âm', () => {
  const priced = priceCart(cart);
  assert.equal(priced.used, 85);
  assert.equal(priced.total, 0);
  assert.equal(priceCart({ ...cart, balance: 4 }).total, 81000);
  assert.equal(priceCart({ ...cart, pointValue: 0 }).total, 85000);
});

test('Không cấp ưu đãi khi hết lượt, ngoài thời hạn hoặc dưới mức tối thiểu', () => {
  assert.equal(priceCart({ ...cart, promos: [{ ...promo, uses: 3 }] }).offer, undefined);
  assert.equal(priceCart({ ...cart, today: '2027-01-01' }).offer, undefined);
  assert.equal(priceCart({ ...cart, subtotal: 49999 }).offer, undefined);
});

test('Tính tiền thừa một lần và gợi ý tiền mặt không trùng', () => {
  const result = preparePayment(payment);
  assert.equal(result.change, 35000);
  assert.deepEqual(result.parts, [{ method: 'cash', amount: 65000, tendered: 100000 }]);
  assert.equal(preparePayment({ ...payment, cash: 64000 }).disabled, true);
  assert.deepEqual(cashSuggestions(65000), [65000, 70000, 80000, 100000, 200000, 500000, 1000000]);
});

test('Tách tiền mặt và chuyển khoản tuân theo chế độ đối soát SePay', () => {
  const split = { ...payment, pay: 'split', confirmed: true, sepay: true } as const;
  assert.equal(preparePayment(split).disabled, true);
  assert.equal(preparePayment({ ...split, manage: true }).disabled, true);
  const valid = preparePayment({ ...split, manage: true, reason: 'Đã đối soát' });
  assert.equal(valid.disabled, false);
  assert.deepEqual(valid.parts, [
    { method: 'cash', amount: 25000, tendered: 25000 },
    { method: 'transfer', amount: 40000 },
  ]);
  assert.equal(preparePayment({ ...split, sepay: false, first: 65000 }).disabled, true);
});

test('Luồng pha chế dừng ở đơn đã phục vụ hoặc đã hủy', () => {
  assert.deepEqual(nextOrderState, {
    pending: 'queued',
    queued: 'making',
    making: 'ready',
    ready: 'served',
    served: null,
    cancelled: null,
  });
});
