import { guestOrder, posOrder, settlement } from '#shared/contracts/checkout';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZodError } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

const id = '1090ac59-c117-46a8-a371-146ad38876c3';
const order = { items: [{ product_id: id, qty: 1 }], expected_total: 30000 };
test('Đơn tại quầy được chuẩn hóa trước khi gọi nghiệp vụ', () => {
  const dto = new ZodValidationPipe(posOrder).transform({
    ...order,
    service: 'takeaway',
    promo_code: '   moc  ',
  });
  assert.equal(dto.promo_code, 'MOC');
  assert.deepEqual(dto.items[0].extras, []);
  assert.equal(dto.buyer, null);
  assert.equal(dto.points_used, 0);
});

test('Đơn khách tự gọi không thể gán bàn, thu tiền hay chi điểm bằng trường của thu ngân', () => {
  const dto = new ZodValidationPipe(guestOrder).transform({
    ...order,
    table_id: id,
    customer_id: id,
    points_used: 10,
    checkout: [{ method: 'cash', amount: 30000 }],
  });
  assert.deepEqual(Object.keys(dto).sort(), ['expected_total', 'guest', 'items', 'note']);
});
test('Từ chối đơn rỗng và giá trị thanh toán âm', () => {
  assert.throws(() => new ZodValidationPipe(guestOrder).transform({ ...order, items: [] }), ZodError);
  assert.throws(
    () =>
      new ZodValidationPipe(settlement).transform({
        ids: [id],
        parts: [{ method: 'cash', amount: -1 }],
      }),
    ZodError,
  );
});
