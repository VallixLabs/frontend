/**
 * tradeoff-scatter (new). Every model at two measures at once (e.g. ROC-AUC against calibration error), with the best
 * corner marked, so a model that is accurate but over-confident stands apart from one that is both. valli green and
 * named comparators labelled; hover finds the nearest point.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, niceTicks, extent, lin, tick, legend, palette, axisTitle, delay } from './core';

export type ScatterPoint = { id: string; label: string; ours?: boolean; highlight?: boolean; x: number; y: number };
export type TradeoffScatterSpec = {
  points: ScatterPoint[]; xLabel: string; yLabel: string; xBetter: 'higher' | 'lower'; yBetter: 'higher' | 'lower';
  fmtX?: (v: number) => string; fmtY?: (v: number) => string; height?: number;
};

export function tradeoffScatter(host: HTMLElement, spec: TradeoffScatterSpec): Chart<TradeoffScatterSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const fx = s.fmtX ?? tick, fy = s.fmtY ?? tick, cols = palette(s.points), top = s.points.filter((p) => p.ours || p.highlight);
    legend(el, [...top.map((p) => ({ label: p.label, color: cols[s.points.indexOf(p)], kind: 'dot' as const })), { label: 'other models', color: THEME.other, kind: 'dot' }]);
    const W = width, H = s.height ?? Math.round(Math.max(300, Math.min(460, W * 0.55))), L = narrow ? 50 : 64, R = 20, Tp = 16, B = 48;
    const svg = svgIn(el, W, H, anim, `${s.yLabel} against ${s.xLabel}`);
    const [x0, x1] = extent(s.points.map((p) => p.x), 0.08), [y0, y1] = extent(s.points.map((p) => p.y), 0.08);
    const X = lin(x0, x1, L, W - R), Y = lin(y0, y1, H - B, Tp);
    for (const t of niceTicks(y0, y1, 5)) { S('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: THEME.grid }, svg); T(svg, L - 8, Y(t) + 4, tick(t), { 'text-anchor': 'end', 'font-size': 10.5 }); }
    for (const t of niceTicks(x0, x1, narrow ? 4 : 6)) { S('line', { x1: X(t), x2: X(t), y1: Tp, y2: H - B, stroke: THEME.grid }, svg); T(svg, X(t), H - B + 17, tick(t), { 'text-anchor': 'middle', 'font-size': 10.5 }); }
    S('path', { d: `M${L} ${Tp}V${H - B}H${W - R}`, fill: 'none', stroke: THEME.mid }, svg);
    axisTitle(svg, (L + W - R) / 2, H - 8, `${s.xLabel} (${s.xBetter} is better)`);
    axisTitle(svg, 0, 0, `${s.yLabel} (${s.yBetter} is better)`, { transform: `translate(${narrow ? 10 : 13} ${(Tp + H - B) / 2}) rotate(-90)` });
    // the best corner
    const cx = s.xBetter === 'higher' ? W - R - 8 : L + 8, cy = s.yBetter === 'higher' ? Tp + 8 : H - B - 8;
    const betterEl = T(svg, cx, cy + (s.yBetter === 'higher' ? 6 : -2), 'better', { 'text-anchor': s.xBetter === 'higher' ? 'end' : 'start', 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.mid });
    const pts = s.points.map((p, i) => ({ p, c: cols[i], px: X(p.x), py: Y(p.y), hl: !!(p.ours || p.highlight) })).sort((a, b) => (a.hl ? 1 : 0) - (b.hl ? 1 : 0) || (a.p.ours ? 1 : 0) - (b.p.ours ? 1 : 0));
    pts.forEach(({ p, c, px, py, hl }, k) => {
      delay(S('circle', { cx: px, cy: py, r: p.ours ? 6 : hl ? 5 : 4.5, fill: c, stroke: THEME.panel, 'stroke-width': 2, class: 'fade' }, svg), 0.05 + k * 0.015);
    });
    // labels for valli and the named models: each takes the first spot around its point that touches no other label
    // or point, or else the spot that overlaps least (farther spots get a leader line)
    type Box = { x: number; y: number; w: number; h: number };
    const bb0 = betterEl.getBBox();
    const taken: Box[] = [...pts.map((q) => ({ x: q.px - 6, y: q.py - 6, w: 12, h: 12 })), { x: bb0.x - 2, y: bb0.y - 2, w: bb0.width + 4, h: bb0.height + 4 }];
    // how badly a label box would sit: area over other labels and points, plus anything outside the plot
    const clash = (b: Box) => {
      const out = Math.max(0, L - b.x) + Math.max(0, b.x + b.w - (W - R)) + Math.max(0, Tp - b.y) + Math.max(0, b.y + b.h - (H - B));
      return out * 50 + taken.reduce((a, o) => a + Math.max(0, Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x)) * Math.max(0, Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y)), 0);
    };
    const SPOTS: [number, number, 'start' | 'end' | 'middle'][] = [[10, -8, 'start'], [10, 15, 'start'], [-10, -8, 'end'], [-10, 15, 'end'], [0, -14, 'middle'], [0, 25, 'middle'],
      [26, -24, 'start'], [26, 32, 'start'], [-26, -24, 'end'], [-26, 32, 'end'], [44, -40, 'start'], [-44, -40, 'end']];
    pts.filter((q) => q.hl).sort((a, b) => (b.p.ours ? 1 : 0) - (a.p.ours ? 1 : 0)).forEach((q) => {
      const t = T(svg, 0, 0, q.p.label, { 'font-family': THEME.sans, 'font-size': narrow ? 11 : 12.5, 'font-weight': q.p.ours ? 700 : 500, fill: THEME.ink, class: 'fade' });
      const bb = t.getBBox(), w = bb.width + 4, h = bb.height;
      let pick = 0, box: Box = { x: 0, y: 0, w, h }, worst = Infinity;
      for (let i = 0; i < SPOTS.length; i++) {
        const [dx, dy, a] = SPOTS[i], x = q.px + dx, b = { x: a === 'start' ? x : a === 'end' ? x - w : x - w / 2, y: q.py + dy - h * 0.78, w, h }, c = clash(b);
        if (c < worst) { worst = c; pick = i; box = b; }
        if (c === 0) break;
      }
      const [dx, dy, a] = SPOTS[pick];
      t.setAttribute('x', String(q.px + dx)); t.setAttribute('y', String(q.py + dy)); t.setAttribute('text-anchor', a);
      delay(t, 0.6);
      if (pick >= 6) {
        const ex = Math.max(box.x, Math.min(box.x + box.w, q.px)), ey = dy < 0 ? box.y + box.h : box.y;
        delay(S('line', { x1: q.px, y1: q.py, x2: ex, y2: ey, stroke: THEME.faint, class: 'fade' }, svg), 0.6);
      }
      taken.push(box);
    });
    // nearest point within 30 px
    const ring = S('circle', { r: 9, fill: 'none', stroke: THEME.ink, 'stroke-width': 1.2, opacity: 0 }, svg);
    const over = S('rect', { x: L, y: Tp, width: W - R - L, height: H - B - Tp, fill: 'transparent' }, svg);
    over.addEventListener('mousemove', (ev) => {
      const r = svg.getBoundingClientRect(), mx = ((ev.clientX - r.left) / r.width) * W, my = ((ev.clientY - r.top) / r.height) * H;
      let best = pts[0], d = Infinity;
      for (const q of pts) { const dd = Math.hypot(q.px - mx, q.py - my); if (dd < d) { d = dd; best = q; } }
      if (d > 30) { ring.setAttribute('opacity', '0'); tip.hide(); return; }
      ring.setAttribute('cx', String(best.px)); ring.setAttribute('cy', String(best.py)); ring.setAttribute('opacity', '1');
      tip.show(ev, { title: best.p.label, lines: [`${s.xLabel} ${fx(best.p.x)}`, `${s.yLabel} ${fy(best.p.y)}`] });
    });
    over.addEventListener('mouseleave', () => { ring.setAttribute('opacity', '0'); tip.hide(); });
  });
}
