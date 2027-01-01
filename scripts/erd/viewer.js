// Shared by the offline viewer and the embedded, fixed-height version.
(() => {
  const byId = (id) => document.getElementById(id);
  const { cards, edges, groups, width, height, fields } = JSON.parse(byId('metadata').textContent);
  const board = byId('board'),
    svg = byId('physical-erd'),
    areas = byId('areas'),
    tables = byId('tables'),
    links = byId('links');
  const isInline = byId('moc-erd').dataset.mode === 'inline';
  const byName = new Map(cards.map((t) => [t.name, t]));
  const byEdge = new Map(edges.map((e) => [e.id, e]));
  const byGroup = new Map(groups.map((g) => [g.id, g]));
  const entity = (name) => svg.querySelector('[data-entity="' + name + '"]');
  const line = (e) => svg.querySelector('[data-edge="' + e.id + '"]');
  const field = (id) => svg.querySelector('[data-field="' + id + '"]');
  const whole = { x: 0, y: 0, w: width, h: height };
  const maxScale = 3.5;
  let zoom = 1,
    cx = width / 2,
    cy = height / 2,
    fitted = whole,
    selected = '',
    selection = '',
    activeGroup = '';
  const svgNode = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    return node;
  };
  const active = svgNode('g', { class: 'active-lines' }),
    hit = svgNode('g', { 'aria-hidden': 'true' });
  svg.append(active, hit);
  for (const e of edges) {
    const path = svgNode('path', {
      d: line(e).querySelector('path').getAttribute('d'),
      fill: 'none',
      stroke: 'transparent',
      'stroke-width': 14,
      'pointer-events': 'stroke',
      'data-hit': e.id,
    });
    path.append(line(e).querySelector('title').cloneNode(true));
    hit.append(path);
  }
  // Larger names at low magnification keep the underlying field geometry intact.
  function largeName(parent, x, y, text, size, limit, color) {
    const g = svgNode('g', { class: 'overview' });
    const label = svgNode('text', {
      x,
      y,
      fill: color,
      'font-size': size,
      'font-weight': 700,
      'font-family': 'Arial, sans-serif',
      'text-anchor': 'middle',
    });
    label.textContent = text;
    g.append(label);
    parent.append(g);
    g.style.display = 'inline';
    const length = label.getComputedTextLength();
    if (length > limit) label.setAttribute('font-size', Math.floor((size * limit) / length));
    g.style.removeProperty('display');
  }
  areas.add(new Option('Tất cả ' + groups.length + ' nhóm', ''));
  tables.add(new Option('Chọn bảng (' + cards.length + ')', ''));
  for (const g of groups) {
    areas.add(new Option(g.no + ' · ' + g.name, g.id));
    const opt = document.createElement('optgroup');
    opt.label = g.name;
    for (const name of [...g.members].sort()) opt.append(new Option(name, name));
    tables.append(opt);
    // The central gutter carries cross-domain FKs through four of the headers.
    const zone = svg.querySelector('[data-area="' + g.id + '"]');
    const short = { inventory: 'Kho hàng', system: 'Hệ thống' }[g.id] ?? g.name.split(' & ')[0];
    largeName(zone, g.x + 216, g.y + 50, short, 48, 328, g.color);
    largeName(zone, g.x + 644, g.y + 49, g.members.length + ' bảng', 37, 280, g.color);
  }
  for (const t of cards)
    largeName(entity(t.name), t.x + t.w / 2, t.y + 32, t.name, 36, t.w - 14, '#fff');
  function minZoom() {
    return Math.min(board.clientWidth / width, board.clientHeight / height);
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function draw() {
    zoom = clamp(zoom, minZoom(), maxScale);
    const w = board.clientWidth / zoom,
      h = board.clientHeight / zoom;
    cx = w >= width ? width / 2 : clamp(cx, w / 2, width - w / 2);
    cy = h >= height ? height / 2 : clamp(cy, h / 2, height - h / 2);
    svg.setAttribute('viewBox', [cx - w / 2, cy - h / 2, w, h].join(' '));
    svg.classList.toggle('small', zoom < 0.5);
    byId('scale').textContent = Math.round(zoom * 100) + '%';
    byId('out').disabled = zoom <= minZoom() + 0.0001;
    byId('in').disabled = zoom >= maxScale;
  }
  function frame(box) {
    fitted = box;
    cx = box.x + box.w / 2;
    cy = box.y + box.h / 2;
    zoom = Math.min(board.clientWidth / box.w, board.clientHeight / box.h, box.limit ?? maxScale);
    draw();
  }
  function near(t, pad, limit) {
    return { x: t.x - pad, y: t.y - pad, w: t.w + 2 * pad, h: t.h + 2 * pad, limit };
  }
  function scale(factor, x = board.clientWidth / 2, y = board.clientHeight / 2) {
    fitted = null;
    const next = clamp(zoom * factor, minZoom(), maxScale);
    cx += (x - board.clientWidth / 2) * (1 / zoom - 1 / next);
    cy += (y - board.clientHeight / 2) * (1 / zoom - 1 / next);
    zoom = next;
    draw();
  }
  function highlight(related, name) {
    active.replaceChildren();
    const names = new Set([name, ...related.flatMap((e) => [e.child, e.parent])]);
    for (const t of cards) {
      const node = entity(t.name);
      node.classList.toggle('dim', Boolean(name) && !names.has(t.name));
      node.classList.toggle('active', name === t.name);
    }
    for (const n of svg.querySelectorAll('.focus-field')) n.classList.remove('focus-field');
    svg.querySelector('.routing').style.opacity = name ? '.12' : '1';
    for (const e of related) {
      const d = line(e);
      const halo = d.querySelector('path').cloneNode();
      halo.setAttribute('stroke', 'white');
      halo.setAttribute('stroke-width', '8');
      halo.classList.remove('connector');
      active.append(halo);
      active.append(d.cloneNode(true));
      const marks = svg.querySelector('[data-tip="' + e.id + '"]');
      active.append(marks.cloneNode(true));
      field(e.id).classList.add('focus-field');
      field(e.parent + '.' + e.target).classList.add('focus-field');
    }
  }
  function selectGroup(id = '') {
    activeGroup = id;
    selected = selection = '';
    areas.value = id;
    tables.value = '';
    links.hidden = true;
    byId('instructions').hidden = false;
    const g = byGroup.get(id);
    highlight([], '');
    byId('status').textContent = g
      ? g.name + ' · ' + g.members.length + ' bảng'
      : cards.length + ' bảng · ' + fields + ' cột · ' + edges.length + ' khóa ngoại';
    frame(g ? near(g, 12, 1.45) : whole);
  }
  function selectTable(name, edgeId = '', branch = null) {
    const t = byName.get(name);
    if (!t) return selectGroup(activeGroup);
    selected = name;
    selection = edgeId;
    areas.value = activeGroup = t.group;
    tables.value = t.name;
    const refs = branch ?? edges.filter((e) => e.child === name || e.parent === name);
    const chosen = byEdge.get(edgeId);
    const summary = branch
      ? 'Chọn 1 trong ' + branch.length + ' khóa ngoại'
      : refs.length + ' quan hệ của ' + name;
    links.replaceChildren(new Option(summary, ''));
    for (const e of refs) links.add(new Option(e.id + ' → ' + e.parent + '.' + e.target, e.id));
    links.value = edgeId;
    links.hidden = !refs.length;
    byId('instructions').hidden = true;
    const outgoing = refs.filter((e) => e.child === name).length;
    const caption =
      t.caption +
      ' · ' +
      t.count +
      ' cột · ' +
      outgoing +
      ' FK đi · ' +
      (refs.length - outgoing) +
      ' FK đến';
    byId('status').textContent = chosen
      ? (chosen.one ? '0..1' : '0..N') +
        ' ↔ ' +
        (chosen.optional ? '0..1' : '1') +
        ' · ' +
        (chosen.optional ? 'FK cho phép NULL' : 'FK bắt buộc') +
        (chosen.one ? ' · Duy nhất' : '')
      : branch
        ? branch.length + ' khóa ngoại cùng trỏ tới ' + name + '.' + branch[0].target
        : caption;
    highlight(chosen ? [chosen] : refs, name);
    if (!chosen) return frame(near(t, 42, 1.55));
    const from = field(chosen.id).getBBox(),
      to = field(chosen.parent + '.' + chosen.target).getBBox();
    const x = Math.min(from.x, to.x, ...chosen.points.map((p) => p[0]));
    const y = Math.min(from.y, to.y, ...chosen.points.map((p) => p[1]));
    const w = Math.max(from.x + from.width, to.x + to.width, ...chosen.points.map((p) => p[0])) - x;
    const h = Math.max(from.y + from.height, to.y + to.height, ...chosen.points.map((p) => p[1])) - y;
    frame(near({ x, y, w, h }, 62, 1.5));
  }
  function reset() {
    selectGroup();
  }
  byId('fit').onclick = reset;
  byId('in').onclick = () => scale(1.5);
  byId('out').onclick = () => scale(1 / 1.5);
  areas.onchange = () => selectGroup(areas.value);
  tables.onchange = () => selectTable(tables.value);
  links.onchange = () => selectTable(selected, links.value);

  function inspect(target, event) {
    const id =
      target.closest('[data-hit]')?.dataset.hit ?? target.closest('[data-field]')?.dataset.field;
    const fk = byEdge.get(id);
    if (fk && target.closest('[data-hit]')) {
      // A shared lane can belong to several foreign keys. Let the reader
      // choose a branch instead of opening whichever path was painted last.
      const branch = document
        .elementsFromPoint(event.clientX, event.clientY)
        .map((el) => byEdge.get(el.dataset.hit))
        .filter(
          (e) => e && e.parent === fk.parent && e.target === fk.target && e.optional === fk.optional,
        );
      if (branch.length > 1) return selectTable(fk.parent, '', branch);
    }
    if (fk) return selectTable(fk.child, id);
    const name = target.closest('[data-entity]')?.dataset.entity;
    if (name) return selectTable(name);
    const area = target.closest('[data-area]')?.dataset.area;
    if (area) return selectGroup(area);
    if (target.closest('#notation')) {
      reset();
      frame(near({ x: 1932, y: 2272, w: 860, h: 298 }, 20, 1.5));
    } else reset();
  }
  const fingers = new Map();
  let tap = null;
  const local = (event) => {
    const b = board.getBoundingClientRect();
    return { x: event.clientX - b.left, y: event.clientY - b.top };
  };
  function gesture() {
    const [a, b] = fingers.values();
    if (!b) return { ...a, distance: 0 };
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  board.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const p = local(event);
    fingers.set(event.pointerId, p);
    board.setPointerCapture(event.pointerId);
    tap = fingers.size === 1 ? { ...p, target: event.target } : null;
  });
  board.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    const prev = gesture(),
      p = local(event);
    if (tap && Math.hypot(p.x - tap.x, p.y - tap.y) < 4) return;
    tap = null;
    fitted = null;
    board.classList.add('dragging');
    fingers.set(event.pointerId, p);
    const cur = gesture();
    if (prev.distance && cur.distance) scale(cur.distance / prev.distance, prev.x, prev.y);
    cx -= (cur.x - prev.x) / zoom;
    cy -= (cur.y - prev.y) / zoom;
    draw();
  });
  function release(event) {
    if (!fingers.delete(event.pointerId)) return;
    if (!fingers.size) board.classList.remove('dragging');
    if (tap && event.type === 'pointerup') inspect(tap.target, event);
    tap = null;
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    board.addEventListener(type, release);
  board.addEventListener(
    'wheel',
    (event) => {
      if (isInline && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const p = local(event);
      scale(Math.exp(-clamp(event.deltaY, -160, 160) * 0.0025), p.x, p.y);
    },
    { passive: false },
  );
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement)
      return;
    if (event.key === 'Escape' || event.key === '0') reset();
    if (event.key === '+' || event.key === '=') scale(1.4);
    if (event.key === '-') scale(1 / 1.4);
  });
  new ResizeObserver(() => (fitted ? frame(fitted) : draw())).observe(board);
  const hash = new URLSearchParams(location.hash.slice(1));
  const initial = hash.get('table'),
    zone = hash.get('group');
  if (byName.has(initial)) selectTable(initial);
  else selectGroup(byGroup.has(zone) ? zone : '');
  let last;
  window.addEventListener('beforeprint', () => {
    last = { selected, selection, activeGroup, fitted, cx, cy, zoom };
    highlight([], '');
    svg.classList.remove('small');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  });
  window.addEventListener('afterprint', () => {
    if (!last) return;
    if (last.selected) selectTable(last.selected, last.selection);
    else selectGroup(last.activeGroup);
    ({ cx, cy, zoom, fitted } = last);
    draw();
    last = null;
  });
})();
