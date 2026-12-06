/**
 * calibration-multiples (the site's own Calibration page). One small panel per model, side by side, each with its
 * curve against the dashed diagonal and a number beside the name (e.g. its ECE). Easier to read than one overlay when
 * more than four models are compared, and every panel has the same axes.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, lin, delay, drawIn, legend, fmt } from './core';

export type CalPanel = { id: string; label: string; ours?: boolean; score?: string; points: { x: number; y: number; share?: number }[] };
export type CalibrationMultiplesSpec = { kind: 'reliability' | 'quantile'; panels: CalPanel[] };

export function calibrationMultiples(host: HTMLElement, spec: CalibrationMultiplesSpec): Chart<CalibrationMultiplesSpec> {
  return mount(host, spec, ({ el, anim, tip }, s) => {
    const rel = s.kind === 'reliability';
    legend(el, [{ label: 'valli', color: THEME.ours, width: 2.8 }, { label: 'other models', color: THEME.ink, width: 1.6 }, { label: 'perfectly calibrated', color: THEME.ink, kind: 'dash', width: 1 }]);
    const grid = document.createElement('div'); grid.className = 'vxc-multi'; el.appendChild(grid);
    s.panels.forEach((p, k) => {
      const cell = document.createElement('div'), c = p.ours ? THEME.ours : THEME.ink;
      const qh = document.createElement('div'); qh.className = 'qh' + (p.ours ? ' ours' : ''); qh.textContent = p.label;
      if (p.score) { const sp = document.createElement('span'); sp.textContent = p.score; qh.appendChild(sp); }
      cell.appendChild(qh); grid.appendChild(cell);
      const svg = svgIn(cell, 260, 262, anim), x0 = 42, y0 = 12, Z = 200, X = lin(0, 1, x0, x0 + Z), Y = lin(0, 1, y0 + Z, y0);
      for (const v of [0, 0.25, 0.5, 0.75, 1]) {
        S('line', { x1: X(v), y1: y0, x2: X(v), y2: y0 + Z, stroke: THEME.grid, 'stroke-width': v % 0.5 ? 0.6 : 1 }, svg);
        S('line', { x1: x0, y1: Y(v), x2: x0 + Z, y2: Y(v), stroke: THEME.grid, 'stroke-width': v % 0.5 ? 0.6 : 1 }, svg);
        if (v % 0.5 === 0) { T(svg, X(v), y0 + Z + 15, fmt.pct0(v), { 'text-anchor': 'middle', 'font-size': 9 }); T(svg, x0 - 6, Y(v) + 3.5, fmt.pct0(v), { 'text-anchor': 'end', 'font-size': 9 }); }
      }
      T(svg, x0 + Z / 2, y0 + Z + 34, rel ? 'CONFIDENCE' : 'QUANTILE LEVEL', { 'text-anchor': 'middle', 'font-size': 8, 'letter-spacing': 1, fill: THEME.ink });
      T(svg, 0, 0, rel ? 'ACCURACY' : 'SHARE BELOW', { 'text-anchor': 'middle', 'font-size': 8, 'letter-spacing': 1, fill: THEME.ink, transform: `translate(11 ${y0 + Z / 2}) rotate(-90)` });
      S('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), stroke: THEME.ink, 'stroke-dasharray': '3 3' }, svg);
      if (p.points.length > 1) drawIn(S('path', { d: p.points.map((q, j) => `${j ? 'L' : 'M'}${X(q.x).toFixed(1)} ${Y(q.y).toFixed(1)}`).join(''), fill: 'none', stroke: c, 'stroke-width': p.ours ? 2.4 : 1.6, 'stroke-linejoin': 'round' }, svg), anim, 0.2 + k * 0.06);
      p.points.forEach((q, j) => {
        delay(S('circle', { cx: X(q.x), cy: Y(q.y), r: p.ours ? 3.6 : 3, fill: p.ours ? THEME.ours : THEME.panel, stroke: c, 'stroke-width': 1.3, class: 'fade' }, svg), 0.4 + k * 0.06 + j * 0.02);
        tip.on(S('circle', { cx: X(q.x), cy: Y(q.y), r: 9, fill: 'transparent' }, svg), {
          title: p.label,
          lines: rel ? [`confidence ${fmt.pct(q.x)} → accuracy ${fmt.pct(q.y)}`, ...(q.share != null ? [`${fmt.pct(q.share)} of predictions`] : [])] : [`${fmt.pct(q.y)} of true values below the ${+(q.x * 100).toFixed(1)}% quantile`],
        });
      });
      if (!p.points.length) T(svg, x0 + Z / 2, y0 + Z / 2, 'no curve', { 'text-anchor': 'middle', 'font-family': THEME.sans, 'font-size': 12 });
    });
  });
}
