import { readFileSync } from 'node:fs';
import { artwork } from './artwork.mjs';
import { drawio, dbml } from './formats.mjs';

const screen = `
@media screen {
  #moc-erd {height:100dvh;min-height:510px;padding:14px 18px;}
  body {background:#f3f6f6;}
}
@media screen and (max-width:590px) {
  #moc-erd {padding:8px;min-height:570px;}
}
@media screen and (prefers-color-scheme:dark) {
  :root {color-scheme:dark;--foreground:#e0efeb;--muted-foreground:#c4d3d1;--card:#223332;--secondary:#334947;--border:#415554;}
  body {background:#142222;}
}`;
const embedded = `
#board {height:656px;}
#details {min-height:38px;}
@media (max-width:590px){#moc-erd #details{align-content:center; min-height:70px;}}
@media (max-width:590px) { #board {height:480px;} }
`;

export function viewer(map, svg, inline = false) {
  const { width, height, groups, edges } = map;
  const cards = map.cards.map(({ name, x, y, w, h, group, caption, columns }) => ({
    name,
    x,
    y,
    w,
    h,
    group,
    caption,
    count: columns.length,
  }));
  const fields = cards.reduce((n, t) => n + t.count, 0);
  const metadata = JSON.stringify({ width, height, groups, cards, fields, edges }).replaceAll(
    '<',
    '\\u003c',
  );
  const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
  return read('viewer.html')
    .replaceAll('@@WIDTH@@', String(width))
    .replaceAll('@@HEIGHT@@', String(height))
    .replace('@@SCREEN@@', () => (inline ? embedded : screen))
    .replace('@@MODE@@', inline ? 'inline' : 'file')
    .replace('@@SVG@@', () => svg)
    .replace('@@METADATA@@', () => metadata)
    .replace('@@SCRIPT@@', () => read('viewer.js'));
}
export function documents(map) {
  const svg = artwork(map);
  return {
    'Moc-Cafe.svg': svg + '\n',
    'Moc-Cafe.drawio': drawio(map),
    'Moc-Cafe.dbml': dbml(map),
    'index.html': viewer(map, svg),
  };
}
