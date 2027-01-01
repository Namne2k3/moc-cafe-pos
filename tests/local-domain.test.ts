import assert from 'node:assert/strict';
import test from 'node:test';
import { localAlias, localBase, tunnelOrigin } from '../apps/api/src/operations/local-domain';
import { manageSchema } from '../apps/api/src/operations/dto/manage.dto';

test('chỉ cấp tên thử trên loopback và giữ nguyên cổng đã được Agent cấp', () => {
  const base = 'http://hoa-som.localhost:17000';
  assert.equal(localAlias(base, 'pos.cafe.vn'), 'http://pos.cafe.vn.localhost:17000');
  assert.equal(localAlias(base, null), null);
  for (const url of [
    'https://hoa-som.localhost:17000',
    'https://shop.example.com',
    'http://127.0.0.1:17000',
    'http://localhost:17000',
    'http://store.localhost:4300',
    'http://store.localhost:28000',
    'http://store.localhost.untrusted.test:17000',
  ])
    assert.equal(localBase(url), null);
  for (const host of [
    'localhost',
    'cafe.vn',
    'pos.cafe.vn.',
    'pos.cafe.vn/abc',
    'pos.cafe.vn:17000',
    'abc.test.localhost',
    '*.cafe.vn',
    'https://pos.cafe.vn',
    'x.y.local',
    '192.0.2.1',
  ])
    assert.equal(localAlias(base, host), null);
});
test('lệnh đổi tên miền có cặp giá trị trước và sau, không cho truyền URL vào lệnh', () => {
  const input = manageSchema.shape.domain;
  assert.ok(input.safeParse({ previous: 'pos.cafe.test', next: null }).success);
  assert.ok(!input.safeParse({ next: 'pos.cafe.test' }).success);
  assert.ok(!input.safeParse({ previous: null, next: 'https://pos.cafe.test' }).success);
});

test('HTTPS thử nghiệm chỉ lấy mã của bản cài do Agent quản lý', () => {
  const base = 'http://hoa-som.localhost:17000';
  assert.equal(tunnelOrigin(base, 'demo.example', true), 'https://hoa-som.demo.example');
  assert.equal(tunnelOrigin(base, undefined, true), null);
  assert.throws(() => tunnelOrigin(base, 'demo.example', false));
  assert.throws(() => tunnelOrigin('https://cafe.example', 'demo.example', true));
  for (const zone of [
    'localhost',
    'demo.localhost',
    'demo.example/',
    'demo.example:443',
    'https://demo.example',
    'a@demo.example',
    'a..example',
    '*.demo.example',
    '127.0.0.1',
  ])
    assert.throws(() => tunnelOrigin(base, zone, true));
});
