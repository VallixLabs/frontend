/**
 * bar-interval (the site's own Accuracy and Calibration bars). One horizontal bar per model, from zero, in the given
 * order (best first), with a thin whisker over its 95% interval and the value at the end. valli green, the rest grey.
 * Bars start at zero, so lengths compare honestly; use dot-interval when the values are too close to tell apart.
 * `target` draws a dashed line at an ideal value.
 */
import { THEME } from './theme';
import { type Chart, type Better, S, T, svgIn, mount, niceTicks, lin, tick, delay, fit, barPath, betterLabel, legend } from './core';

export type BarRow = { id: string; label: string; ours?: boolean; v: number; lo?: number | null; hi?: number | null; tip?: string[] };
export type BarIntervalSpec = { rows: BarRow[]; metric: string; better: Better; fmt?: (v: number) => string; axisFmt?: (v: number) => string };

export function barInterval(host: HTMLElement, spec: BarIntervalSpec): Chart<BarIntervalSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick, af = s.axisFmt ?? tick;
    legend(el, [{ label: 'valli', color: THEME.ours, kind: 'rect' }, { label: 'other models', color: THEME.other, kind: 'rect' }, { label: '95% interval', color: THEME.ink, width: 1.2 }]);
    const W = width, RH = narrow ? 21 : 24, BH = Math.min(14, RH * 0.6), L = narrow ? 112 : 190, R = narrow ? 52 : 66, Tp = 24, H = Tp + s.rows.length * RH + 28;
    const svg = svgIn(el, W, H, anim, `${s.metric}, one bar per model`);
    const tgt = typeof s.better === 'object' ? s.better.target : null;
    const vals = [...s.rows.flatMap((r) => [r.v, r.lo, r.hi]), tgt, 0].filter((v): v is number => v != null && Number.isFinite(v));
    const ticks = niceTicks(Math.min(...vals), Math.max(...vals), narrow ? 4 : 6);
    const a = Math.min(ticks[0], ...vals), b = Math.max(ticks[ticks.length - 1], ...vals), X = lin(a, b, L, W - R), z = X(0);
    for (const t of ticks) {
      S('line', { x1: X(t), x2: X(t), y1: Tp - 6, y2: H - 24, stroke: Math.abs(t) < 1e-12 ? THEME.ink : THEME.grid }, svg);
      T(svg, X(t), H - 8, af(t), { 'text-anchor': 'middle', 'font-size': narrow ? 10 : 11 });
    }
    if (tgt != null) S('line', { x1: X(tgt), x2: X(tgt), y1: Tp - 6, y2: H - 24, stroke: THEME.ink, 'stroke-dasharray': '4 3' }, svg);
    T(svg, L, 12, betterLabel(s.better, f), { 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.ink, 'letter-spacing': 0.4 });
    s.rows.forEach((r, k) => {
      const y = Tp + k * RH, cy = y + RH / 2, x = X(r.v);
      fit(T(svg, L - 10, cy + 4, r.label, { 'text-anchor': 'end', 'font-family': THEME.sans, 'font-size': narrow ? 12 : 13.5, 'font-weight': r.ours ? 700 : 400, fill: r.ours ? THEME.ours : THEME.ink }), L - 14);
      delay(S('path', { d: barPath(z, x, cy - BH / 2, BH), fill: r.ours ? THEME.ours : THEME.other, class: 'grow' + (r.v < 0 ? ' neg' : '') }, svg), 0.05 + k * 0.018);
      if (r.lo != null && r.hi != null && r.hi > r.lo) {
        const g = delay(S('g', { class: 'fade', stroke: THEME.ink, 'stroke-width': 1.1, opacity: 0.75 }, svg), 0.5 + k * 0.018);
        S('line', { x1: X(r.lo), x2: X(r.hi), y1: cy, y2: cy }, g); S('line', { x1: X(r.lo), x2: X(r.lo), y1: cy - 4, y2: cy + 4 }, g); S('line', { x1: X(r.hi), x2: X(r.hi), y1: cy - 4, y2: cy + 4 }, g);
      }
      delay(T(svg, Math.max(x, r.hi != null ? X(r.hi) : x, z) + 6, cy + 4, f(r.v), { 'font-size': narrow ? 10.5 : 11.5, fill: r.ours ? THEME.ours : THEME.mid, 'font-weight': r.ours ? 600 : 400, class: 'fade' }), 0.5 + k * 0.018);
      tip.on(S('rect', { x: 0, y, width: W, height: RH, fill: 'transparent' }, svg), {
        title: r.label, lines: [`${s.metric} ${f(r.v)}${r.lo != null && r.hi != null && r.hi > r.lo ? ` (95%: ${f(r.lo)} to ${f(r.hi)})` : ''}`, ...(r.tip ?? [])],
      });
    });
  });
}
