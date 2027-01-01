import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateVN,
  addDays,
  discountFor,
  lotCost,
  quote,
  roundQty,
  stockAdvice,
  shiftCash,
  normalizePhone,
  csv,
} from '#shared/domain';
import type { Product } from '#shared/model';
test('Ngày kinh doanh theo UTC+7 và năm nhuận', () => {
  assert.equal(dateVN('2025-12-31T17:00:00Z'), '2026-01-01');
  assert.equal(dateVN('2026-12-31T16:59:59Z'), '2026-12-31');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
});
test('Giá vốn theo lô không mất đồng nào khi chia nhiều lần', () => {
  for (const start of [1, 7, 10000, 912345678]) {
    let qty = 13.555,
      cost = start,
      total = 0;
    for (const take of [0.002, 0.007, 1.123, 3.952, 8.471]) {
      const value = lotCost(qty, cost, take);
      total += value;
      cost -= value;
      qty = roundQty(qty - take);
    }
    assert.equal(total, start);
    assert.equal(qty, 0);
  }
});
test('Gộp nguyên liệu của nhiều kích cỡ, không nhận giá từ client', () => {
  const p = {
    id: 'p',
    price: 32000,
    active: true,
    name: 'Phin',
    variants: [{ name: 'L', extra: 5000, factor: 125 }],
    recipe: [{ ingredient_id: 'coffee', quantity: 12.25 }],
  } as Product;
  const q = quote(
    [p],
    [
      { product_id: 'p', qty: 2, variant: 'L', note: '' },
      { product_id: 'p', qty: 1, variant: '', note: '' },
    ],
  );
  assert.equal(q.subtotal, 106000);
  assert.deepEqual(q.needs, [{ ingredient_id: 'coffee', quantity: 42.876 }]);
  assert.throws(() => quote([p], [{ product_id: 'p', qty: 1, variant: 'XL', note: '' }]), /Kích cỡ/);
});
test('Món thêm tính theo từng phần và gộp đúng định mức của nguyên liệu chung', () => {
  const product = {
    id: 'p',
    price: 30000,
    active: true,
    name: 'Cà phê',
    variants: [{ name: 'L', extra: 8000, factor: 125 }],
    recipe: [{ ingredient_id: 'coffee', quantity: 20 }],
    toppings: [
      { name: 'Thêm cà phê', extra: 10000, ingredient_id: 'coffee', quantity: 10 },
      { name: 'Kem', extra: 6000, ingredient_id: 'cream', quantity: 30 },
    ],
  } as Product;
  const line = { product_id: 'p', qty: 2, variant: 'L', extras: ['Kem', 'Thêm cà phê'], note: '' };
  const q = quote([product], [line]);
  assert.equal(q.subtotal, 108000);
  assert.deepEqual(q.needs, [
    { ingredient_id: 'coffee', quantity: 70 },
    { ingredient_id: 'cream', quantity: 60 },
  ]);
  assert.throws(() => quote([product], [{ ...line, extras: ['Kem', 'Kem'] }]), /bị lặp/);
  assert.throws(() => quote([product], [{ ...line, extras: ['Hạt'] }]), /thay đổi/);
});
test('Khuyến mãi, đổi số điện thoại và két', () => {
  assert.equal(discountFor({ value: 20, kind: 'percent', max_discount: 15000 }, 102000), 15000);
  assert.equal(discountFor({ value: 200000, kind: 'amount', max_discount: 0 }, 30000), 30000);
  assert.equal(shiftCash(500000, 300000, 40000, 28000), 812000);
  assert.equal(normalizePhone('+84 912-123-777'), '0912123777');
  assert.deepEqual(stockAdvice(23, 10, 50, 10, 3), { low: true, recommend: 47 });
});
test('CSV dùng BOM, thoát dấu nháy và ngăn công thức từ chuỗi', () => {
  assert.equal(csv([[' a"b', '=1+1', -2]]), '\uFEFF" a""b","\'=1+1",-2');
});
