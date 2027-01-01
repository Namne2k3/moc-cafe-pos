import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { referenceFrom, verifyWebhook } from './sepay';

test('Chỉ xác nhận đúng nội dung gốc SePay trong khoảng thời gian cho phép', () => {
  const stamp = '1780012345';
  const now = Number(stamp) * 1000;
  const secret = 'local-test-only';
  const raw = Buffer.from('{ "id": 42 }');
  const sig =
    'sha256=' +
    createHmac('sha256', secret)
      .update(stamp + '.')
      .update(raw)
      .digest('hex');
  assert.equal(verifyWebhook(secret, stamp, sig, raw, now), true);
  assert.equal(verifyWebhook(secret, stamp, sig, Buffer.from('{"id":42}'), now), false);
  assert.equal(verifyWebhook(secret, stamp, sig, raw, now + 301000), false);
  assert.equal(verifyWebhook(secret, stamp, sig, raw, now - 301000), false);
});

test('Nhiều mã đơn khác nhau trên một giao dịch bắt buộc đối soát thủ công', () => {
  const code = 'MC1234567890AB';
  assert.equal(referenceFrom(code, 'Ca sáng ' + code.toLowerCase()), code);
  assert.equal(referenceFrom(code, 'Thu đơn MC1234567890AC'), null);
  assert.equal(referenceFrom(null, 'Không có mã'), null);
});
