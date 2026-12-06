/**
 * win-loss-bars (new). valli against each other model, one row each: on how many tables valli placed ahead (green, to
 * the right of the centre line), level (grey, on the line) or behind (terracotta, to the left). Rows in the given
 * order. Counts print at the bar ends; the tooltip has all three.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, lin, legend, delay, fit } from './core';

export type WinLossRow = { id: string; label: string; win: number; tie: number; loss: number };
export type WinLossSpec = { rows: WinLossRow[]; subject: string; unit: string };

export function winLossBars(host: HTMLElement, spec: WinLossSpec): Chart<WinLossSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    legend(el, [{ label: `${s.subject} ahead`, color: THEME.better, kind: 'rect' }, { label: 'level', color: THEME.tie, kind: 'rect' }, { label: `${s.subject} behind`, color: THEME.worse, kind: 'rect' }]);
    const W = width, RH = narrow ? 22 : 24, BH = 14, L = narrow ? 112 : 170, R = 34, Tp = 24, H = Tp + s.rows.length * RH + 10;
    const svg = svgIn(el, W, H, anim, `${s.subject} against each model: ${s.unit} ahead, level and behind`);
    const right = Math.max(1, ...s.rows.map((r) => r.win + r.tie / 2)), left = Math.max(right * 0.25, ...s.rows.map((r) => r.loss + r.tie / 2));
    const X = lin(-left, right, L + 30, W - R), z = X(0);
    T(svg, z, 12, 'level', { 'text-anchor': 'middle', 'font-family': THEME.sans, 'font-size': 10.5, fill: THEME.mid });
    T(svg, W - R, 12, `${s.subject} ahead →`, { 'text-anchor': 'end', 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.ink });
    T(svg, L + 30, 12, `← ${s.subject} behind`, { 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.ink });
    s.rows.forEach((r, k) => {
      const y = Tp + k * RH, cy = y + RH / 2, by = cy - BH / 2;
      fit(T(svg, L - 8, cy + 4, r.label, { 'text-anchor': 'end', 'font-family': THEME.sans, 'font-size': narrow ? 12 : 13, fill: THEME.ink }), L - 12);
      const tl = X(-r.tie / 2), tr = X(r.tie / 2), g = delay(S('g', { class: 'fade' }, svg), 0.05 + k * 0.02);
      // 2 px of surface between touching segments
      if (r.loss) S('rect', { x: X(-r.tie / 2 - r.loss), y: by, width: Math.max(1, tl - X(-r.tie / 2 - r.loss) - 1), height: BH, rx: 2, fill: THEME.worse }, g);
      if (r.tie) S('rect', { x: tl + 1, y: by, width: Math.max(1, tr - tl - 2), height: BH, fill: THEME.tie }, g);
      if (r.win) S('rect', { x: tr + 1, y: by, width: Math.max(1, X(r.tie / 2 + r.win) - tr - 1), height: BH, rx: 2, fill: THEME.better }, g);
      if (r.loss) T(g, X(-r.tie / 2 - r.loss) - 5, cy + 4, String(r.loss), { 'text-anchor': 'end', 'font-size': 10.5, fill: THEME.ink2 });
      if (r.win) T(g, X(r.tie / 2 + r.win) + 5, cy + 4, String(r.win), { 'font-size': 10.5, fill: THEME.ink2 });
      tip.on(S('rect', { x: 0, y, width: W, height: RH, fill: 'transparent' }, svg), {
        title: `${s.subject} against ${r.label}`, lines: [`ahead on ${r.win} ${s.unit}`, `level on ${r.tie}`, `behind on ${r.loss}`],
      });
    });
    S('line', { x1: z, x2: z, y1: Tp - 4, y2: H - 6, stroke: THEME.ink, 'stroke-width': 1 }, svg);
  });
}
