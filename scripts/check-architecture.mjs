import { globSync, readFileSync } from 'node:fs';
import { checkArchitecture } from './architecture/rules.mjs';

const roots = ['apps/api/src', 'apps/web/src', 'packages/shared/src'];
const sources = new Map();
for (const root of roots) {
  const files = globSync('**/*.{ts,tsx}', { cwd: root });
  if (!files.length) throw Error('Không tìm thấy mã nguồn trong ' + root);
  for (const file of files) {
    const path = root + '/' + file.replaceAll('\\', '/');
    sources.set(path, readFileSync(path, 'utf8'));
  }
}
const errors = checkArchitecture(sources);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Đúng cấu trúc module và chiều phụ thuộc trên ' + sources.size + ' tệp.');
}
