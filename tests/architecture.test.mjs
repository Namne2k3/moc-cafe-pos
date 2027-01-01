import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkArchitecture } from '../scripts/architecture/rules.mjs';

const api = 'apps/api/src/modules/orders/';
const web = 'apps/web/src/features/orders/';
function check(files) {
  return checkArchitecture(new Map(Object.entries({ [api + 'orders.module.ts']: '', ...files })));
}

test('Controller, service và repository có chiều phụ thuộc riêng', () => {
  const errors = check({
    [api + 'orders.controller.ts']: "import { OrdersRepository } from './orders.repository';",
    [api + 'orders.service.ts']:
      "import { Request } from 'express'; const query = 'select * from orders';",
    [api + 'orders.repository.ts']: "import { OrdersService } from './orders.service';",
  });
  for (const reason of [
    'Controller phải đi qua service',
    'không phụ thuộc HTTP',
    'SQL nghiệp vụ',
    'không gọi ngược service',
  ])
    assert.ok(
      errors.some((error) => error.includes(reason)),
      reason,
    );
});

test('Phát hiện SQL trong template và module thiếu tệp đăng ký', () => {
  const errors = check({
    'apps/api/src/modules/stock/stock.service.ts': 'db.one(`SELECT * FROM items WHERE id = ${id}`)',
  });
  assert.equal(errors.length, 2);
  assert.match(errors.join('\n'), /SQL nghiệp vụ/);
  assert.match(errors.join('\n'), /Thiếu module/);
});

test('Tác vụ CLI dùng repository, riêng tầng database quản lý khởi tạo và migration', () => {
  const query = "db.run('UPDATE moc_ops.binding SET maintenance=true')";
  const errors = check({
    'apps/api/src/operations/manage.ts': query,
    'apps/api/src/operations/operations.repository.ts': query,
    'apps/api/src/database/initialize.ts': query,
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /operations\/manage\.ts/);
});

test('Phát hiện gọi HTTP trong JSX, nhập page khác và phụ thuộc ngược qua alias hoặc đường dẫn tương đối', () => {
  const errors = check({
    [web + 'pages/List.tsx']: "import '@/features/stock/pages/Form'; fetch('/api/orders');",
    'apps/web/src/shared/ui/Button.tsx': "import '../../features/orders/model';",
    'packages/shared/src/model.ts': "import type { ReactNode } from 'react';",
    [web + 'hooks/useData.ts']: "import('@/app/router');",
  });
  assert.equal(errors.length, 5);
});

test('Hook và component chỉ dùng hợp đồng từ API nghiệp vụ', () => {
  const errors = check({
    [web + 'hooks/useList.ts']: "import {api as load} from '@/shared/api/http';",
    [web + 'components/List.tsx']: "import {mutation} from '@/shared/api/mutation';",
    [web + 'lib/data.ts']: "globalThis.fetch('/api/orders');",
    [web + 'api/orders.api.ts']: "import {query} from '@/shared/api/query';",
  });
  assert.equal(errors.length, 3);
});

test('Bỏ qua import chỉ chứa kiểu và tải động khi dò vòng phụ thuộc lúc khởi tạo', () => {
  const files = {
    [web + 'a.ts']: "import './b';",
    [web + 'b.ts']: "import type { A } from './a'; import { type B } from './a'; import('./a');",
    [api + 'orders.repository.ts']: "const query = 'SELECT * FROM orders';",
  };
  assert.deepEqual(check(files), []);
  const errors = check({ ...files, [web + 'b.ts']: "export * from '@/features/orders/a';" });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Vòng phụ thuộc/);
});
