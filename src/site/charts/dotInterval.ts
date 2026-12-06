/**
 * dot-interval (from the valli team's results.html: the chart beside each metric on its Accuracy and Calibration
 * pages). One row per model, in the given order (best first): a dot at the value and a line over its 95% interval.
 * The axis spans the data, not zero, so close values can be told apart; valli's row is tinted. `ref` draws a dashed
 * line at a target value (e.g. 0.90 for the coverage of a 90% interval).
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, niceTicks, extent, lin, tick, delay, fit, betterLabel, type Better } from './core';

export type DotRow = { id: string; label: string; ours?: boolean; v: number; lo?: number | null; hi?: number | null; tip?: string[] };
export type DotIntervalSpec = {
  rows: DotRow[]; metric: string; better: Better; fmt?: (v: number) => string;
  /** a value the axis may not pass (e.g. 1 for ROC-AUC) */
  max?: number; min?: number;
  ref?: number;
};

export function dotInterval(host: HTMLElement, spec: DotIntervalSpec): Chart<DotIntervalSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick;
    const W = width, RH = narrow ? 22 : 21, L = narrow ? 112 : 180, R = narrow ? 52 : 70, Tp = 22, H = Tp + s.rows.length * RH + 26;
    const svg = svgIn(el, W, H, anim, `${s.metric}, one row per model with its 95% interval`);
    let [a, b] = extent([...s.rows.flatMap((r) => [r.v, r.lo, r.hi]), s.ref], 0.05);
    if (s.max != null) b = Math.min(b, s.max);
    if (s.min != null) a = Math.max(a, s.min);
    const X = lin(a, b, L, W - R);
    for (const t of niceTicks(a, b, narrow ? 4 : 6)) {
      S('line', { x1: X(t), x2: X(t), y1: Tp - 4, y2: H - 22, stroke: THEME.grid }, svg);
      T(svg, X(t), H - 7, tick(t), { 'text-anchor': 'middle', 'font-size': 10.5 });
    }
    if (s.ref != null) S('line', { x1: X(s.ref), x2: X(s.ref), y1: Tp - 4, y2: H - 22, stroke: THEME.mid, 'stroke-dasharray': '4 3' }, svg);
    T(svg, L, 11, betterLabel(s.better, f), { 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.ink, 'letter-spacing': 0.4 });
    s.rows.forEach((r, i) => {
      const y = Tp + i * RH, cy = y + RH / 2, c = r.ours ? THEME.ours : THEME.other;
      if (r.ours) S('rect', { x: 0, y, width: W, height: RH, fill: THEME.oursBg }, svg);
      fit(T(svg, L - 10, cy + 4, r.label, { 'text-anchor': 'end', 'font-family': THEME.sans, 'font-size': narrow ? 12 : 13, 'font-weight': r.ours ? 700 : 400, fill: r.ours ? THEME.ours : THEME.ink }), L - 14);
      const g = delay(S('g', { class: 'fade' }, svg), 0.05 + i * 0.015);
      if (r.lo != null && r.hi != null && r.hi > r.lo) S('line', { x1: X(r.lo), x2: X(r.hi), y1: cy, y2: cy, stroke: r.ours ? THEME.ours : THEME.otherDark, 'stroke-width': r.ours ? 2 : 1.3 }, g);
      S('circle', { cx: X(r.v), cy, r: r.ours ? 5.5 : 4.5, fill: c, stroke: r.ours ? THEME.panel : THEME.otherDark, 'stroke-width': r.ours ? 2 : 0.8 }, g);
      T(g, Math.max(X(r.v), r.hi != null ? X(r.hi) : 0) + 8, cy + 4, f(r.v), { 'font-size': 10.5, fill: r.ours ? THEME.ours : THEME.mid, 'font-weight': r.ours ? 600 : 400 });
      tip.on(S('rect', { x: 0, y, width: W, height: RH, fill: 'transparent' }, svg), {
        title: r.label, lines: [`${s.metric} ${f(r.v)}${r.lo != null && r.hi != null && r.hi > r.lo ? ` (95%: ${f(r.lo)} to ${f(r.hi)})` : ''}`, ...(r.tip ?? [])],
      });
    });
  });
}
