import { head } from './layout.mjs';

export function esc(v) {
  return String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
export function blend(hex, v) {
  const shade = (color) =>
    Math.round(255 * (1 - v) + parseInt(color, 16) * v)
      .toString(16)
      .padStart(2, '0');
  return '#' + hex.slice(1).match(/../g).map(shade).join('');
}
const sans = 'Arial, DejaVu Sans, sans-serif',
  mono = 'Consolas, DejaVu Sans Mono, monospace';
const ink = '#173330',
  muted = '#526575',
  paper = '#ffffff';
const rect = (x, y, w, h, fill, r = 0, line = 'none', sw = 1) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  fill +
  '" stroke="' +
  line +
  '" stroke-width="' +
  sw +
  '"/>';
function text(x, y, value, size = 14, color = ink, weight = 400, anchor = 'start', font = sans) {
  return (
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    color +
    '" font-family="' +
    font +
    '" font-size="' +
    size +
    '" font-weight="' +
    weight +
    '" text-anchor="' +
    anchor +
    '">' +
    esc(value) +
    '</text>'
  );
}
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
const path = (d, color, sw = 2, attrs = '') =>
  '<path fill="none" stroke="' +
  color +
  '" stroke-width="' +
  sw +
  '" stroke-linejoin="round" stroke-linecap="round" d="' +
  d +
  '" ' +
  attrs +
  '/>';
function glyph(x, y, code) {
  const [fill, color] = {
    PK: ['#ffefc4', '#7e4d06'],
    FK: ['#dfebff', '#1b4c90'],
    UQ: ['#efe6fc', '#6139a0'],
  }[code];
  return rect(x, y - 7.5, 21, 15, fill, 3) + text(x + 10.5, y + 3.4, code, 9.8, color, 700, 'middle');
}
export function fieldCodes(c) {
  return [c.pk ? 'PK' : '', c.fk ? 'FK' : '', c.uq ? 'UQ' : ''].filter(Boolean);
}
function card(t) {
  let html =
    '<g class="entity" data-entity="' +
    t.name +
    '" data-zone="' +
    t.group +
    '"><title>' +
    esc(t.name + ' · ' + t.caption) +
    '</title>';
  const { x, y, w, h, color } = t;
  html += rect(x, y + 3, w, h, '#00192b0b', 9);
  html += rect(x, y, w, h, paper, 9, blend(color, 0.44), 1.3);
  html += rect(x, y, w, head, color, 8) + rect(x, y + head - 9, w, 9, color);
  html +=
    rect(x + 14, y + 12, 16, 15, 'none', 2, '#ffffff', 1.4) +
    path('M' + (x + 14) + ' ' + (y + 17) + 'h16 M' + (x + 20) + ' ' + (y + 18) + 'v9', '#fff', 1.3);
  html += text(x + 41, y + 26, t.name, 17.2, '#ffffff', 700, 'start', mono);
  html += text(x + w - 14, y + 25, t.columns.length + ' cột', 12.3, blend(color, 0.18), 500, 'end');
  for (const [index, c] of t.columns.entries()) {
    const cy = c.cy,
      codes = fieldCodes(c);
    const attr = t.name + '.' + c.name;
    html +=
      '<g class="field" data-field="' +
      attr +
      '"><title>' +
      esc(
        attr +
          ' · ' +
          c.type +
          (c.nullable ? ' · NULL' : ' · NOT NULL') +
          (c.fk ? ' → ' + c.fk.table + '.' + c.fk.name : ''),
      ) +
      '</title>';
    html += rect(x + 1, c.y, w - 2, c.h, c.pk ? '#fffaf0' : c.fk ? '#f2f7fe' : 'transparent');
    if (index) html += path('M' + (x + 1) + ' ' + c.y + 'h' + (w - 2), '#e6ebef', 0.85);
    for (const [j, code] of codes.entries()) html += glyph(x + 8 + j * 23, cy, code);
    html += text(
      x + (c.name === 'email_verified_at' ? 32 : 58),
      cy + 4.8,
      c.name,
      13.5,
      c.fk ? '#194a80' : '#1c3037',
      c.fk || c.pk ? 700 : 400,
      'start',
      mono,
    );
    html += text(
      x + w - 12,
      cy + 4.35,
      c.type + (c.nullable ? ' ?' : ''),
      12.7,
      c.nullable ? '#595c78' : muted,
      400,
      'end',
      mono,
    );
    html += '</g>';
  }
  return html + '</g>';
}
function endpoint(x, y, dir, type, color) {
  let out = '';
  const offset = (n) => x + dir * n;
  const bar = (n) => path('M' + offset(n) + ' ' + (y - 5.6) + 'v11.2', color, 1.9);
  if (type === 'many')
    out += path(
      'M' +
        offset(0.5) +
        ' ' +
        (y - 6) +
        ' L' +
        offset(13) +
        ' ' +
        y +
        ' L' +
        offset(0.5) +
        ' ' +
        (y + 6),
      color,
      1.9,
    );
  else out += bar(6);
  if (type === 'one') out += bar(13);
  else
    out +=
      '<circle cx="' +
      offset(type === 'many' ? 19 : 15.5) +
      '" cy="' +
      y +
      '" r="4.1" fill="#fff" stroke="' +
      color +
      '" stroke-width="1.85"/>';
  return out;
}
export const bundle = (e) => e.parent + '.' + e.target + (e.optional ? '?' : '!');
export const relationTitle = (e) =>
  e.id +
  ' → ' +
  e.parent +
  '.' +
  e.target +
  '  ·  ' +
  (e.one ? '0..1' : '0..N') +
  ' ↔ ' +
  (e.optional ? '0..1' : '1');
function junctions(edges) {
  const vertices = new Map();
  for (const e of edges) for (const p of e.points.slice(1, -1)) vertices.set(p.join(','), p);
  const answer = [];
  for (const [x, y] of vertices.values()) {
    const dirs = new Set();
    for (const e of edges)
      for (let i = 1; i < e.points.length; i++) {
        const [a, b] = e.points[i - 1],
          [c, d] = e.points[i];
        if (x < Math.min(a, c) || x > Math.max(a, c) || y < Math.min(b, d) || y > Math.max(b, d))
          continue;
        if (Math.min(a, c) < x) dirs.add('l');
        if (Math.max(a, c) > x) dirs.add('r');
        if (Math.min(b, d) < y) dirs.add('u');
        if (Math.max(b, d) > y) dirs.add('d');
      }
    if (dirs.size >= 3) answer.push([x, y]);
  }
  return answer;
}
export function drawEdge(e, kind) {
  const [x, y] = e.points[0],
    [a, b] = e.points.at(-1);
  const color = e.color;
  const title = '<title>' + esc(relationTitle(e)) + '</title>';
  const d = 'M' + e.points.map((p) => p.join(' ')).join(' L');
  if (kind === 'halo') return path(d, '#ffffff', 6.6);
  if (kind === 'line')
    return '<g data-edge="' + e.id + '">' + title + path(d, color, 2.15, 'class="connector"') + '</g>';
  if (kind === 'hit')
    return path(d, 'transparent', 12, 'pointer-events="stroke" data-hit="' + e.id + '"');
  const start = endpoint(x, y, e.sides[0] === 'L' ? -1 : 1, e.one ? 'optional' : 'many', color);
  const end = endpoint(a, b, e.sides[1] === 'L' ? -1 : 1, e.optional ? 'optional' : 'one', color);
  return '<g data-tip="' + e.id + '">' + title + start + end + '</g>';
}
function connectors(edges) {
  let html = '<g class="routing">';
  for (const group of Map.groupBy(edges, bundle).values()) {
    html += '<g class="bundle">';
    for (const e of group) html += drawEdge(e, 'halo');
    for (const e of group) html += drawEdge(e, 'line');
    for (const [x, y] of junctions(group)) html += dot(x, y, 3.55, group[0].color);
    html += '</g>';
  }
  for (const e of edges) html += drawEdge(e, 'marks');
  return html + '</g>';
}
function zone(g) {
  const { x, y, w, h, color, fill } = g;
  return (
    '<g data-area="' +
    g.id +
    '">' +
    rect(x, y, w, h, fill, 23, blend(color, 0.27), 1.6) +
    rect(x + 54, y + 21, 41, 33, color, 9) +
    text(x + 74.5, y + 44, g.no, 17, paper, 700, 'middle', mono) +
    text(x + 109, y + 46, g.name, 23.5, color, 700) +
    text(x + w - 60, y + 45, g.members.length + ' bảng', 16.5, color, 600, 'end') +
    '</g>'
  );
}
function legend() {
  const x = 1932,
    y = 2272,
    w = 860,
    h = 298;
  let s = rect(x, y, w, h, paper, 21, '#c9d8d6', 1.6);
  s += text(x + 36, y + 44, 'Cách đọc sơ đồ', 24, ink, 700);
  const keys = [
    ['PK', 'Khóa chính'],
    ['FK', 'Khóa ngoại'],
    ['UQ', 'Duy nhất'],
    ['?', 'Cho phép NULL'],
  ];
  keys.forEach(([key, name], i) => {
    const left = x + 36 + i * 193;
    s +=
      key === '?'
        ? text(left + 9, y + 90, '?', 20, ink, 700, 'middle', mono)
        : '<g transform="translate(' +
          left +
          ' ' +
          (y + 84) +
          ') scale(1.28)">' +
          glyph(0, 0, key) +
          '</g>';
    s += text(left + 36, y + 90, name, 17, ink, 500);
  });
  s += path('M' + (x + 36) + ' ' + (y + 117) + 'h784', '#d9e3e1', 1.4);
  const types = [
    ['one', 'Đúng một', '1'],
    ['optional', 'Không hoặc một', '0..1'],
    ['many', 'Không hoặc nhiều', '0..N'],
  ];
  types.forEach(([type, name, number], i) => {
    const left = x + 36 + i * 264,
      center = y + 155;
    s +=
      path('M' + left + ' ' + center + 'h79', '#1b5048', 2.2) +
      endpoint(left, center, 1, type, '#1b5048') +
      text(left + 96, center + 6, number, 17, ink, 700, 'start', mono) +
      text(left, center + 36, name, 16, muted, 500);
  });
  s += text(
    x + 36,
    y + 237,
    'Mỗi đường nối một cột FK với cột được tham chiếu. Dấu chấm biểu thị nhánh chung.',
    15.6,
    muted,
  );
  s += text(
    x + 36,
    y + 265,
    'Chỉ vẽ ràng buộc của PostgreSQL. Liên kết trong JSONB và các view được tách riêng.',
    15.6,
    muted,
  );
  return '<g id="notation">' + s + '</g>';
}
function heading(map) {
  const { width: w, cards, edges, version } = map;
  const count = cards.reduce((n, t) => n + t.columns.length, 0);
  const shade = '#0c503d';
  let h =
    rect(36, 32, 76, 76, shade, 17) +
    path(
      'M55 60 H85 V73 Q85 85 70 85 Q55 85 55 73 Z M85 63 H89 Q99 69 89 76 H85 M51 91 H94 M66 53 Q61 48 66 43 M77 53 Q72 48 77 43',
      '#f3ffdf',
      3.1,
    );
  h += text(134, 66, 'Mộc Café   /   Sơ đồ thực thể và quan hệ', 36, ink, 700);
  h += text(
    136,
    100,
    'ERD vật lý   ·   PostgreSQL   /   public   ·   Migration ' + version + '   ·   Ký hiệu Crow’s Foot',
    18,
    muted,
    500,
  );
  const cells = [
    [cards.length, 'bảng'],
    [count, 'cột'],
    [edges.length, 'khóa ngoại'],
    [map.groups.length, 'nhóm nghiệp vụ'],
  ];
  for (const [i, [number, label]] of cells.entries()) {
    const left = w - 888 + i * 211;
    h +=
      path('M' + left + ' 43 V99', '#bfd2ce', 1.4) +
      text(left + 28, 78, number, 34, shade, 700, 'start', mono) +
      text(left + 29, 104, label, 16.6, muted, 500);
  }
  return '<g id="titleblock">' + h + '</g>';
}
export function artwork(map) {
  const { width: w, height: h } = map;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" id="physical-erd" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" role="img" aria-labelledby="erd-title erd-desc">' +
    '<title id="erd-title">Mộc Café · ERD PostgreSQL</title><desc id="erd-desc">Các bảng chia theo nghiệp vụ. Mỗi quan hệ nối trực tiếp từ ô khóa ngoại đến ô khóa chính.</desc>' +
    rect(0, 0, w, h, '#fafbfc') +
    heading(map) +
    map.groups.map(zone).join('') +
    legend() +
    map.cards.map(card).join('') +
    connectors(map.edges) +
    '</svg>'
  );
}
