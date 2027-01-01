/* global document */
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { schema } from './catalog.mjs';
import { layout } from './layout.mjs';
import { route, validate } from './routes.mjs';
import { documents } from './documents.mjs';

const folder = 'docs/database/erd/';
const args = process.argv.slice(2);
for (const arg of args)
  assert.ok(['--refresh', '--check', '--check-db'].includes(arg), 'Tham số không hợp lệ ' + arg);
const check = args.includes('--check') || args.includes('--check-db');
assert.ok(!check || !args.includes('--refresh'), 'Không ghi khi đang kiểm tra.');
const map = route(layout(await schema()));
const geometry = validate(map);
const files = documents(map);
const { width, height, groups, cards, edges } = map;
const columns = cards.reduce((n, t) => n + t.columns.length, 0);
console.log(
  groups.length +
    ' nhóm · ' +
    cards.length +
    ' bảng · ' +
    columns +
    ' cột · ' +
    edges.length +
    ' khóa ngoại · ' +
    geometry.ports +
    ' điểm nối',
);
if (check) {
  for (const [name, source] of Object.entries(files)) {
    assert.ok(
      readFileSync(folder + name, 'utf8') === source,
      'Cần chạy npm run erd để cập nhật ' + name,
    );
  }
  const png = readFileSync(folder + 'Moc-Cafe.png');
  assert.equal(png.readUInt32BE(16), width * 2);
  assert.equal(png.readUInt32BE(20), height * 2);
  const pdf = readFileSync(folder + 'Moc-Cafe.pdf').toString('latin1');
  assert.ok(pdf.startsWith('%PDF-') && pdf.match(/\/Type \/Page\b/g)?.length === 1, 'Cần PDF một trang');
  console.log(
    'Các tệp ERD và migration khớp nhau.' +
      (args.includes('--check-db') ? ' Đã đối chiếu với PostgreSQL.' : ''),
  );
} else {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    const style =
      '*{margin:0;padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}svg{display:block}@page{size:' +
      width +
      'px ' +
      height +
      'px;margin:0}';
    await page.setContent(
      '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Mộc Café · ERD PostgreSQL</title><style>' +
        style +
        '</style><body>' +
        files['Moc-Cafe.svg'] +
        '</body></html>',
    );
    assert.equal(await page.locator('[data-field]').count(), columns);
    assert.equal(await page.locator('[data-edge]').count(), edges.length);
    assert.deepEqual(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-field]'))
          .filter((f) => {
            const [name, type] = Array.from(f.querySelectorAll(':scope > text')).map((t) => t.getBBox());
            return name.x + name.width + 5 > type.x;
          })
          .map((f) => f.dataset.field),
      ),
      [],
      'Tên và kiểu dữ liệu chồng nhau',
    );
    const png = await page.screenshot({ type: 'png' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: false });
    // Strip run-dependent metadata without changing PDF object offsets.
    const bytes = pdf
      .toString('latin1')
      .replace(/\/(CreationDate|ModDate)\s*\(D:[^)]*\)/g, (s) => ' '.repeat(s.length));
    assert.equal(bytes.match(/\/Type \/Page\b/g)?.length, 1, 'PDF phải có đúng một trang');
    mkdirSync(folder, { recursive: true });
    for (const [name, source] of Object.entries(files)) writeFileSync(folder + name, source);
    writeFileSync(folder + 'Moc-Cafe.png', png);
    writeFileSync(folder + 'Moc-Cafe.pdf', Buffer.from(bytes, 'latin1'));
    console.log('Đã xuất HTML, SVG, PDF, PNG, draw.io và DBML vào ' + folder);
  } finally {
    await browser.close();
  }
}
