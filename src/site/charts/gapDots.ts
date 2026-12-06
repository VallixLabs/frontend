/**
 * gap-dots (from the valli team's results.html: the gap-to-the-best-released-model plot). One column per category
 * (e.g. number of labelled rows), a dot at the gap with its 95% interval when given, against a dashed zero line. Dots
 * on the good side of zero are green, on the bad side terracotta; which side is good is `better`.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, niceTicks, extent, lin, tick, legend, axisTitle, delay } from './core';

export type GapPoint = { label: string; v: number; lo?: number | null; hi?: number | null; tip?: string[] };
export type GapDotsSpec = {
  points: GapPoint[]; better: 'higher' | 'lower'; fmt?: (v: number) => string;
  xLabel: string; yLabel: string;
  /** legend words for the two sides, e.g. ["valli ahead", "valli behind"] */
  sides: [string, string];
  /** what the zero line means, e.g. "level with the best other model" */
  zero: string;
};

export function gapDots(host: HTMLElement, spec: GapDotsSpec): Chart<GapDotsSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick;
    legend(el, [{ label: s.sides[0], color: THEME.better, kind: 'dot' }, { label: s.sides[1], color: THEME.worse, kind: 'dot' }, { label: s.zero, color: THEME.mid, kind: 'dash', width: 1.3 }]);
    const W = width, H = Math.round(Math.max(220, Math.min(320, W * 0.38))), L = narrow ? 50 : 62, R = 16, Tp = 12, B = 44;
    const svg = svgIn(el, W, H, anim, s.yLabel);
    const [y0, y1] = extent([...s.points.flatMap((p) => [p.v, p.lo, p.hi]), 0], 0.1);
    const step = (W - L - R) / s.points.length, X = (i: number) => L + (i + 0.5) * step, Y = lin(y0, y1, H - B, Tp);
    for (const t of niceTicks(y0, y1, 5)) {
      S('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: THEME.grid }, svg);
      T(svg, L - 8, Y(t) + 4, f(t), { 'text-anchor': 'end', 'font-size': 10.5 });
    }
    S('line', { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: THEME.mid, 'stroke-dasharray': '4 3' }, svg);
    axisTitle(svg, (L + W - R) / 2, H - 6, s.xLabel);
    axisTitle(svg, 0, 0, s.yLabel, { transform: `translate(${narrow ? 9 : 12} ${(Tp + H - B) / 2}) rotate(-90)` });
    s.points.forEach((p, i) => {
      const good = s.better === 'higher' ? p.v > 0 : p.v < 0, c = p.v === 0 ? THEME.mid : good ? THEME.better : THEME.worse;
      T(svg, X(i), H - B + 17, p.label, { 'text-anchor': 'middle', 'font-size': narrow ? 10 : 11 });
      const g = delay(S('g', { class: 'fade' }, svg), 0.1 + i * 0.06);
      if (p.lo != null && p.hi != null) S('line', { x1: X(i), x2: X(i), y1: Y(p.lo), y2: Y(p.hi), stroke: c, 'stroke-width': 2 }, g);
      S('line', { x1: X(i), x2: X(i), y1: Y(0), y2: Y(p.v), stroke: c, 'stroke-width': 1, opacity: 0.35 }, g);
      S('circle', { cx: X(i), cy: Y(p.v), r: 5.5, fill: c, stroke: THEME.panel, 'stroke-width': 2 }, g);
      T(g, X(i) + (narrow ? 0 : 10), Y(p.v) + (narrow ? (p.v >= 0 ? -10 : 18) : 4), f(p.v), { 'font-size': 10.5, fill: THEME.ink2, 'text-anchor': narrow ? 'middle' : 'start' });
      tip.on(S('rect', { x: X(i) - step / 2, y: Tp, width: step, height: H - B - Tp, fill: 'transparent' }, svg), {
        title: p.label, lines: [`${s.yLabel}: ${f(p.v)}${p.lo != null && p.hi != null ? ` (95%: ${f(p.lo)} to ${f(p.hi)})` : ''}`, ...(p.tip ?? [])],
      });
    });
  });
}
