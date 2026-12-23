// グラフ。画面（SVG）とPDF（canvas）で同じ描き方を使う。ペンの色は名前で渡す。
const INKS = { ink: '#1f2b46', sub: '#5a6782', line: '#dfe5ee', soft: '#eef2f7', bg: '#ffffff', main: '#5a45b8', m0: '#dc9c00', m1: '#3a9ad9', m2: '#5a45b8', m3: '#e8648a', red: '#c4301c', zone: '#c9ead6', ok: '#1f7048', low: '#1f63a8' };

function svgPen() {
  const out = [], f = n => +n.toFixed(1), c = n => n ? `var(--c-${n})` : 'none';
  const safe = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
  return {
    out,
    rect: (x, y, w, h, col, r = 0) => out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${r}" fill="${c(col)}"/>`),
    line: (pts, col, w = 1, { dash = '', close = false, fill = '', alpha = 1 } = {}) => out.push(`<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('')}${close ? 'Z' : ''}" fill="${c(fill)}" fill-opacity="${alpha}" stroke="${c(col)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash}"/>`),
    dot: (x, y, r, col, ring = 'bg') => out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c(col)}" stroke="${c(ring)}" stroke-width="2"/>`),
    text: (x, y, s, { size = 13, at = 'start', bold = false, col = 'sub' } = {}) => out.push(`<text x="${f(x)}" y="${f(y)}" text-anchor="${at}" style="font-size:${size}px;font-weight:${bold ? 800 : 500};fill:${c(col)}">${safe(s)}</text>`)
  };
}

const niceStep = (span, n) => { const p = 10 ** Math.floor(Math.log10(span / n)); return [1, 2, 5, 10].map(k => k * p).find(s => span / s <= n); };
const Charts = {
  // 積み上げ棒。bars: [{ label, parts: [朝, 昼, 夕, 間], goal }]。記録のない日は parts: null。
  stack(pen, W, H, bars, goal, size = 13) {
    const L = 42, R = 4, T = 22, B = 24, max = Math.max(goal * 1.2, ...bars.map(b => b.parts ? b.parts.reduce((a, c) => a + c, 0) : 0)) * 1.03;
    const Y = v => T + (1 - v / max) * (H - T - B), step = niceStep(max, 4), slot = (W - L - R) / bars.length, w = Math.min(34, slot * (bars.length > 14 ? .74 : .62));
    for (let v = 0; v <= max; v += step) { pen.line([[L, Y(v)], [W - R, Y(v)]], 'line'); pen.text(L - 6, Y(v) + size * .35, v.toLocaleString('ja-JP'), { at: 'end', size }); }
    const every = Math.ceil(size * 3.4 / slot);
    bars.forEach((b, i) => {
      const x = L + slot * i + (slot - w) / 2; let base = 0;
      if (b.parts) b.parts.forEach((v, m) => { if (v > 0) { const top = Y(base + v), h = Y(base) - top; pen.rect(x, top, w, Math.max(1, h - (base ? 1.5 : 0)), 'm' + m, Math.min(3, h / 2)); base += v; } });
      if ((bars.length - 1 - i) % every === 0) pen.text(x + w / 2, H - 6, b.label, { at: 'middle', size });
    });
    pen.line([[L, Y(goal)], [W - R, Y(goal)]], 'red', 2, { dash: '6 5' });
    pen.text(W - R, 13, `目標 ${Math.round(goal).toLocaleString('ja-JP')}kcal`, { at: 'end', bold: true, col: 'red', size });
    return { at: x => Math.max(0, Math.min(bars.length - 1, Math.floor((x - L) / slot))) };
  },
  // レーダー。axes: [{ name, v }]。v は目安に対する割合(1 = 目安)。1.5で頭打ち。
  radar(pen, W, H, axes, prev, size = 13) {
    const cx = W / 2, cy = H / 2 + 2, r = Math.min(W / 2 - size * 5.6, H / 2 - size * 2.9), n = axes.length, top = 1.5;
    const P = (i, v) => { const a = -Math.PI / 2 + i / n * Math.PI * 2, k = Math.min(v, top) / top * r; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; };
    const ring = v => axes.map((_, i) => P(i, v));
    pen.line(ring(1), '', 0, { close: true, fill: 'zone', alpha: .45 });
    for (const v of [.5, 1.5]) pen.line(ring(v), 'line', 1, { close: true });
    axes.forEach((_, i) => pen.line([[cx, cy], P(i, top)], 'line'));
    pen.line(ring(1), 'ok', 2, { close: true, dash: '6 5' });
    if (prev) pen.line(prev.map((v, i) => P(i, v)), 'sub', 2, { close: true, dash: '2 5' });
    pen.line(axes.map((a, i) => P(i, a.v)), 'main', 2.5, { close: true, fill: 'main', alpha: .22 });
    axes.forEach((a, i) => {
      const [x, y] = P(i, a.v), [lx, ly] = P(i, top), dx = (lx - cx) / r, dy = (ly - cy) / r, at = dx > .2 ? 'start' : dx < -.2 ? 'end' : 'middle';
      pen.dot(x, y, 4.5, 'main');
      const tx = lx + dx * 9, ty = ly + dy * 14 + (dy < -.9 ? -size * .9 : dy > .9 ? size * .6 : 0);
      pen.text(tx, ty, a.name, { at, bold: true, col: 'ink', size }); pen.text(tx, ty + size * 1.2, Math.round(a.v * 100) + '%', { at, size });
    });
  },
  // 折れ線。pts: [{ x: 0〜1, v, raw? }]
  line(pen, W, H, pts, { lo, hi, goal, unit = '', labels = [], digits = 0, dots = true, size = 13 }) {
    const L = 42, R = 10, T = 20, B = 24, X = x => L + x * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), step = niceStep(hi - lo, 4);
    for (let v = Math.ceil(lo / step - 1e-6) * step; v <= hi + 1e-6; v += step) { pen.line([[L, Y(v)], [W - R, Y(v)]], 'line'); pen.text(L - 6, Y(v) + size * .35, step < 1 ? v.toFixed(1) : Math.round(v), { at: 'end', size }); }
    labels.forEach((s, i) => pen.text(X(i / (labels.length - 1 || 1)), H - 6, s, { at: i ? i === labels.length - 1 ? 'end' : 'middle' : 'start', size }));
    if (goal != null) { pen.line([[L, Y(goal)], [W - R, Y(goal)]], 'red', 2, { dash: '6 5' }); pen.text(W - R, Y(goal) - 7, `目標 ${goal.toFixed(digits)}${unit}`, { at: 'end', bold: true, col: 'red', size }); }
    if (pts.length > 1) pen.line(pts.map(p => [X(p.x), Y(p.v)]), 'main', 2.5);
    if (dots) pts.forEach(p => pen.dot(X(p.x), Y(p.raw ?? p.v), pts.length > 40 ? 2.5 : 4, 'main'));
    const end = pts.at(-1);
    if (end && goal == null && pts.length <= 12) pen.text(Math.min(X(end.x), W - R), Math.max(12, Y(end.v) - 11), end.v.toFixed(digits) + unit, { at: 'end', bold: true, col: 'ink', size });
    return { at: x => { const k = (x - L) / (W - L - R); return pts.reduce((a, p, i) => Math.abs(p.x - k) < Math.abs(pts[a].x - k) ? i : a, 0); } };
  },
  // 縦棒1系列。bars: [{ label, v, top }]。いちばん大きい棒に値を出す。
  bars(pen, W, H, bars, size = 13) {
    const T = 22, B = 24, max = Math.max(1, ...bars.map(b => b.v || 0)), slot = W / bars.length, w = Math.min(34, slot * .6);
    pen.line([[0, H - B], [W, H - B]], 'line');
    bars.forEach((b, i) => {
      const x = slot * i + slot / 2, h = (b.v || 0) / max * (H - T - B);
      if (h) { pen.rect(x - w / 2, H - B - h, w, h, 'main', Math.min(4, h / 2)); pen.text(x, H - B - h - 6, Math.round(b.v).toLocaleString('ja-JP'), { at: 'middle', bold: b.v === max, col: b.v === max ? 'ink' : 'sub', size }); }
      pen.text(x, H - 6, b.label, { at: 'middle', size });
    });
  },
  // 横棒。rows: [{ name, note, v, max, zone: [lo, hi] }]
  rows(pen, W, rows, size = 14) {
    const step = size * 3.3;
    rows.forEach((r, i) => {
      const y = i * step, by = y + size * 1.55, h = size * .8, X = v => Math.min(1, v / r.max) * W;
      pen.text(0, y + size, r.name, { bold: true, col: 'ink', size }); pen.text(W, y + size, r.note, { at: 'end', col: 'ink', size });
      pen.rect(0, by, W, h, 'soft', h / 2);
      if (r.zone) pen.rect(X(r.zone[0]), by, X(r.zone[1]) - X(r.zone[0]), h, 'zone');
      pen.rect(0, by + (r.zone ? h * .25 : 0), X(r.v), r.zone ? h * .5 : h, 'main', (r.zone ? h * .5 : h) / 2);
    });
    return rows.length * step;
  }
};
