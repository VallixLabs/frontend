/**
 * slope-chart (new). Every model at two settings (e.g. 32 and 1,024 labelled rows), joined by a line: who rises and who
 * falls between them. Works for places (lower is better: drawn at the top) or for a score. valli and named comparators
 * are coloured and labelled on both sides; the rest are grey with their names on hover.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, extent, lin, legend, palette, delay, tick } from './core';

export type SlopeRow = { id: string; label: string; ours?: boolean; highlight?: boolean; a: number | null; b: number | null };
export type SlopeChartSpec = { left: string; right: string; rows: SlopeRow[]; better: 'higher' | 'lower'; fmt?: (v: number) => string; metric: string; height?: number };

export function slopeChart(host: HTMLElement, spec: SlopeChartSpec): Chart<SlopeChartSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick, cols = palette(s.rows), top = s.rows.filter((r) => r.ours || r.highlight);
    legend(el, [...top.map((r) => ({ label: r.label, color: cols[s.rows.indexOf(r)], width: r.ours ? 3.2 : 2.4 })), { label: 'every other model (hover a line)', color: THEME.other, width: 1.4 }]);
    const W = Math.min(width, 760), H = s.height ?? 440, side = narrow ? 92 : 170, xa = side, xb = W - side, Tp = 34, B = 14;
    const svg = svgIn(el, W, H, anim, `${s.metric}: ${s.left} against ${s.right}`);
    svg.style.maxWidth = W + 'px';
    let [y0, y1] = extent(s.rows.flatMap((r) => [r.a, r.b]), 0.04);
    if (s.better === 'lower') [y0, y1] = [y1, y0];
    const Y = lin(y0, y1, H - B, Tp);
    for (const [x, t] of [[xa, s.left], [xb, s.right]] as const) {
      S('line', { x1: x, x2: x, y1: Tp - 8, y2: H - B, stroke: THEME.rule }, svg);
      T(svg, x, 14, t.toUpperCase(), { 'text-anchor': 'middle', 'font-family': THEME.sans, 'font-weight': 700, 'font-size': 10, 'letter-spacing': 1.3, fill: THEME.ink });
    }
    const order = [...s.rows].sort((p, q) => ((p.ours || p.highlight) ? 1 : 0) - ((q.ours || q.highlight) ? 1 : 0));
    const labL: { y: number; name: string; value: string; bold: boolean }[] = [], labR: typeof labL = [];
    order.forEach((r, k) => {
      if (r.a == null || r.b == null) return;
      const hl = r.ours || r.highlight, c = cols[s.rows.indexOf(r)];
      const g = delay(S('g', { class: 'fade' }, svg), hl ? 0.4 : 0.05 + k * 0.01);
      const line = S('line', { x1: xa, y1: Y(r.a), x2: xb, y2: Y(r.b), stroke: c, 'stroke-width': r.ours ? 3.2 : hl ? 2.2 : 1.3, opacity: hl ? 1 : 0.75, class: 'hl' }, g);
      for (const [x, v] of [[xa, r.a], [xb, r.b]] as const) S('circle', { cx: x, cy: Y(v), r: hl ? 4.5 : 3, fill: c, stroke: THEME.panel, 'stroke-width': hl ? 2 : 1 }, g);
      const hit = S('line', { x1: xa, y1: Y(r.a), x2: xb, y2: Y(r.b), stroke: 'transparent', 'stroke-width': 10 }, svg);
      tip.on(hit, { title: r.label, lines: [`${s.left}: ${f(r.a)}`, `${s.right}: ${f(r.b)}`] });
      if (!hl) {
        hit.addEventListener('mouseenter', () => { line.setAttribute('stroke', THEME.ink); line.setAttribute('opacity', '1'); });
        hit.addEventListener('mouseleave', () => { line.setAttribute('stroke', THEME.other); line.setAttribute('opacity', '0.75'); });
      } else {
        labL.push({ y: Y(r.a), name: r.label, value: f(r.a), bold: !!r.ours });
        labR.push({ y: Y(r.b), name: r.label, value: f(r.b), bold: !!r.ours });
      }
    });
    for (const [labs, x, anchor] of [[labL, xa - 10, 'end'], [labR, xb + 10, 'start']] as const) {
      labs.sort((p, q) => p.y - q.y);
      for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 15) labs[i].y = labs[i - 1].y + 15;
      for (const lb of labs) {
        // the value always shows; a name too long for the side is shortened (in full in the legend and tooltip)
        const say = (n: string) => (anchor === 'end' ? `${n} ${lb.value}` : `${lb.value} ${n}`);
        const t = delay(T(svg, x, lb.y + 4, say(lb.name), { 'text-anchor': anchor, 'font-family': THEME.sans, 'font-size': narrow ? 11 : 12.5, 'font-weight': lb.bold ? 700 : 500, fill: THEME.ink, class: 'fade' }), 0.7);
        for (let n = lb.name.length; n > 3 && t.getComputedTextLength() > side - 14;) t.textContent = say(lb.name.slice(0, --n) + '…');
      }
    }
  });
}
