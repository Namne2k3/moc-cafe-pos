import { esc, fieldCodes, blend, relationTitle } from './artwork.mjs';
import { head } from './layout.mjs';

export function dbml(map) {
  const lines = [
    'Project MocCafe {',
    "  database_type: 'PostgreSQL'",
    "  Note: 'Mộc Café · public · Migration " + map.version + " · Quan hệ theo khóa ngoại PostgreSQL'",
    '}',
    '',
  ];
  for (const t of map.cards) {
    lines.push('Table ' + t.name + ' [headercolor: ' + t.color + '] {');
    for (const c of t.columns) {
      const settings = [];
      if (c.pk && t.pk.length === 1) settings.push('pk');
      settings.push(c.nullable ? 'null' : 'not null');
      if (c.uq) settings.push('unique');
      if (c.identity) settings.push('increment');
      if (c.default != null) settings.push('default: `' + c.default + '`');
      lines.push('  "' + c.name + '" ' + c.type + ' [' + settings.join(', ') + ']');
    }
    const multi = t.uniques.filter((u) => u.length > 1);
    if (multi.length || t.pk.length > 1) {
      lines.push('  indexes {');
      if (t.pk.length > 1) lines.push('    (' + t.pk.join(', ') + ') [pk]');
      for (const cols of multi) lines.push('    (' + cols.join(', ') + ') [unique]');
      lines.push('  }');
    }
    lines.push("  Note: '" + t.caption + "'", '}', '');
  }
  for (const g of map.groups) {
    lines.push(
      'TableGroup "' + g.name + '" [color: ' + g.color + '] {',
      ...g.members.map((name) => '  ' + name),
      '}',
      '',
    );
  }
  for (const e of map.edges) {
    const to = e.parent + '.' + e.target;
    // In a one-to-one DBML ref the second column is the FK.
    lines.push('Ref ' + e.name + ': ' + (e.one ? to + ' - ' + e.id : e.id + ' > ' + to));
  }
  return lines.join('\n') + '\n';
}

// Native diagrams.net cells. A column is the actual graph terminal, not a
// floating annotation on a screenshot. Inner connectors move with the group.
export function drawio(map) {
  const all = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<mxfile host="app.diagrams.net" type="device">',
    '<diagram id="moc-cafe-erd" name="ERD PostgreSQL">',
    '<mxGraphModel dx="0" dy="0" grid="1" gridSize="10" page="1" pageScale="1" pageWidth="' +
      map.width +
      '" pageHeight="' +
      map.height +
      '" background="#fafbfc" math="0" shadow="0">',
    '<root>',
    '<mxCell id="0"/>',
    '<mxCell id="1" parent="0"/>',
  ];
  const font = 'fontFamily=Arial;html=0;whiteSpace=nowrap;verticalAlign=middle;';
  const mono = 'fontFamily=DejaVu Sans Mono;';
  const ink = '#173330',
    muted = '#526575';
  function box(id, parent, x, y, w, h, style, label = '', terminal = false) {
    all.push(
      '<mxCell id="' +
        id +
        '" parent="' +
        parent +
        '" value="' +
        esc(label) +
        '" style="' +
        esc(style) +
        '" vertex="1"' +
        (terminal ? '' : ' connectable="0"') +
        '><mxGeometry x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        w +
        '" height="' +
        h +
        '" as="geometry"/></mxCell>',
    );
  }
  function label(id, parent, x, y, w, h, value, size, color = ink, more = '') {
    box(
      id,
      parent,
      x,
      y,
      w,
      h,
      'text;strokeColor=none;fillColor=none;align=left;spacing=0;' +
        font +
        'fontSize=' +
        size +
        ';fontColor=' +
        color +
        ';' +
        more,
      value,
    );
  }
  const groupById = new Map(map.groups.map((g) => [g.id, g]));
  const byName = new Map(map.cards.map((t) => [t.name, t]));
  const count = map.cards.reduce((n, t) => n + t.columns.length, 0);
  label(
    'title',
    '1',
    38,
    24,
    1460,
    57,
    'Mộc Café   /   Sơ đồ thực thể và quan hệ',
    37,
    ink,
    'fontStyle=1;',
  );
  label(
    'subtitle',
    '1',
    40,
    78,
    1480,
    30,
    'ERD vật lý   ·   PostgreSQL / public   ·   Migration ' + map.version + '   ·   Ký hiệu Crow’s Foot',
    20,
    muted,
  );
  label(
    'stats',
    '1',
    1640,
    32,
    1150,
    66,
    map.cards.length +
      ' bảng     ·     ' +
      count +
      ' cột     ·     ' +
      map.edges.length +
      ' khóa ngoại     ·     ' +
      map.groups.length +
      ' nhóm nghiệp vụ',
    23,
    '#0c503d',
    'align=right;fontStyle=1;',
  );
  for (const g of map.groups) {
    const zone = 'zone-' + g.id;
    box(
      zone,
      '1',
      g.x,
      g.y,
      g.w,
      g.h,
      'rounded=1;absoluteArcSize=1;arcSize=40;container=1;collapsible=0;recursiveResize=0;strokeWidth=1.5;fillColor=' +
        g.fill +
        ';strokeColor=' +
        blend(g.color, 0.29) +
        ';',
    );
    box(
      zone + '-number',
      zone,
      54,
      21,
      41,
      33,
      'rounded=1;' +
        font +
        'fillColor=' +
        g.color +
        ';strokeColor=none;fontSize=17;fontColor=#ffffff;fontStyle=1;align=center;',
      g.no,
    );
    label(zone + '-name', zone, 109, 14, 586, 46, g.name, 24, g.color, 'fontStyle=1;');
    label(
      zone + '-count',
      zone,
      678,
      18,
      122,
      40,
      g.members.length + ' bảng',
      17,
      g.color,
      'fontStyle=1;align=right;',
    );
  }
  for (const t of map.cards) {
    const g = groupById.get(t.group),
      id = 'table-' + t.name;
    box(
      id,
      'zone-' + g.id,
      t.x - g.x,
      t.y - g.y,
      t.w,
      t.h,
      'swimlane;horizontal=1;startSize=' +
        head +
        ';rounded=0;collapsible=0;container=1;recursiveResize=0;fillColor=' +
        g.color +
        ';swimlaneFillColor=#ffffff;strokeColor=' +
        g.color +
        ';strokeWidth=1.2;align=left;spacingLeft=14;' +
        font +
        mono +
        'fontStyle=1;fontColor=#ffffff;fontSize=18;',
      t.name,
    );
    label(
      id + '-count',
      id,
      t.w - 76,
      0,
      62,
      head,
      t.columns.length + ' cột',
      13,
      '#ffffff',
      'align=right;',
    );
    for (const c of t.columns) {
      const key = 'col-' + t.name + '.' + c.name,
        codes = fieldCodes(c);
      const fg = c.fk ? '#194a80' : '#1c3037',
        bg = c.pk ? '#fffaf0' : c.fk ? '#f2f7fe' : '#ffffff';
      box(
        key,
        id,
        0,
        c.y - t.y,
        t.w,
        c.h,
        'rounded=0;strokeColor=#e0e7ec;strokeWidth=0.6;fillColor=' +
          bg +
          ';align=left;spacing=0;spacingLeft=' +
          (c.name === 'email_verified_at' ? 32 : 58) +
          ';' +
          font +
          mono +
          'fontSize=13.5;fontColor=' +
          fg +
          ';fontStyle=' +
          (c.fk || c.pk ? '1' : '0') +
          ';',
        c.name,
        true,
      );
      label(
        'type-' + key,
        key,
        t.w - 146,
        0,
        136,
        c.h,
        c.type + (c.nullable ? ' ?' : ''),
        12.5,
        muted,
        'align=right;' + mono,
      );
      for (const [j, code] of codes.entries()) {
        const [bg, fg] = {
          PK: ['#ffefc4', '#7e4d06'],
          FK: ['#dfebff', '#1b4c90'],
          UQ: ['#efe6fc', '#6139a0'],
        }[code];
        box(
          'key-' + key + '-' + code,
          key,
          7 + j * 23,
          c.h / 2 - 8,
          21,
          16,
          'rounded=1;strokeColor=none;fillColor=' +
            bg +
            ';align=center;' +
            font +
            'fontSize=10;fontStyle=1;fontColor=' +
            fg +
            ';',
          code,
        );
      }
    }
  }
  const arrows =
    'edgeStyle=none;noEdgeStyle=1;rounded=0;jumpStyle=gap;jumpSize=7;startSize=10;endSize=10;startFill=0;endFill=0;strokeWidth=2.1;';
  for (const e of map.edges) {
    const from = byName.get(e.child),
      to = byName.get(e.parent);
    const g = from.group === to.group ? groupById.get(from.group) : null;
    const parent = g ? 'zone-' + g.id : '1';
    const bends = e.points
      .slice(1, -1)
      .map(([x, y]) => '<mxPoint x="' + (x - (g?.x || 0)) + '" y="' + (y - (g?.y || 0)) + '"/>')
      .join('');
    const style =
      arrows +
      'strokeColor=' +
      e.color +
      ';exitPerimeter=0;entryPerimeter=0;exitX=' +
      (e.sides[0] === 'L' ? 0 : 1) +
      ';exitY=0.5;entryX=' +
      (e.sides[1] === 'L' ? 0 : 1) +
      ';entryY=' +
      e.anchor +
      ';startArrow=' +
      (e.one ? 'ERzeroToOne' : 'ERzeroToMany') +
      ';endArrow=' +
      (e.optional ? 'ERzeroToOne' : 'ERmandOne') +
      ';';
    all.push(
      '<object id="fk-' +
        e.id +
        '" label="" tooltip="' +
        esc(relationTitle(e)) +
        '" constraint="' +
        e.name +
        '"><mxCell edge="1" parent="' +
        parent +
        '" source="col-' +
        e.id +
        '" target="col-' +
        e.parent +
        '.' +
        e.target +
        '" style="' +
        style +
        '"><mxGeometry relative="1" as="geometry"><Array as="points">' +
        bends +
        '</Array></mxGeometry></mxCell></object>',
    );
  }
  box(
    'legend',
    '1',
    1932,
    2272,
    860,
    298,
    'rounded=1;absoluteArcSize=1;arcSize=36;container=1;collapsible=0;fillColor=#ffffff;strokeColor=#c9d8d6;',
  );
  label('legend-title', 'legend', 36, 16, 790, 40, 'Cách đọc sơ đồ', 24, ink, 'fontStyle=1;');
  label(
    'legend-keys',
    'legend',
    36,
    60,
    790,
    44,
    'PK  Khóa chính     ·     FK  Khóa ngoại     ·     UQ  Duy nhất     ·     ?  Cho phép NULL',
    18,
    ink,
  );
  for (const [i, [type, number, desc]] of [
    ['ERmandOne', '1', 'Đúng một'],
    ['ERzeroToOne', '0..1', 'Không hoặc một'],
    ['ERzeroToMany', '0..N', 'Không hoặc nhiều'],
  ].entries()) {
    const x = 36 + i * 264;
    all.push(
      '<mxCell id="example-' +
        type +
        '" parent="legend" edge="1" style="' +
        arrows +
        'startArrow=' +
        type +
        ';endArrow=none;strokeColor=#1b5048;"><mxGeometry relative="1" as="geometry"><mxPoint x="' +
        x +
        '" y="148" as="sourcePoint"/><mxPoint x="' +
        (x + 79) +
        '" y="148" as="targetPoint"/></mxGeometry></mxCell>',
    );
    label('count-' + type, 'legend', x + 95, 129, 120, 36, number, 18, ink, 'fontStyle=1;' + mono);
    label('name-' + type, 'legend', x, 162, 236, 36, desc, 17, muted);
  }
  label(
    'legend-caption',
    'legend',
    36,
    208,
    790,
    34,
    'Mỗi đường nối một cột FK với cột được tham chiếu. Màu đường theo bảng đích.',
    16,
    muted,
  );
  label(
    'legend-note',
    'legend',
    36,
    242,
    790,
    34,
    'Chỉ vẽ ràng buộc của PostgreSQL. Liên kết trong JSONB và các view được tách riêng.',
    16,
    muted,
  );
  all.push('</root>', '</mxGraphModel>', '</diagram>', '</mxfile>');
  return all.join('\n') + '\n';
}
