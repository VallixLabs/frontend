/**
 * calibration-overlay (from the valli team's results.html: reliability curves and quantile calibration curves). valli
 * and up to three named models on one square plot against the dashed diagonal of perfect calibration.
 *   reliability  x = mean predicted confidence in a bin, y = observed accuracy (points carry the bin's share of predictions)
 *   quantile     x = nominal quantile level, y = observed share of true values below the predicted quantile
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, lin, legend, palette, axisTitle, drawIn, delay, fmt } from './core';

export type CalSeries = { id: string; label: string; ours?: boolean; points: { x: number; y: number; share?: number }[] };
export type CalibrationOverlaySpec = { kind: 'reliability' | 'quantile'; series: CalSeries[] };

export function calibrationOverlay(host: HTMLElement, spec: CalibrationOverlaySpec): Chart<CalibrationOverlaySpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const rel = s.kind === 'reliability';
    const ser = s.series.map((x) => ({ ...x, highlight: !x.ours })), cols = palette(ser);
    legend(el, [...s.series.map((x, i) => ({ label: x.label, color: cols[i], width: x.ours ? 3.2 : 2.2 })), { label: 'perfectly calibrated', color: THEME.mid, kind: 'dash' as const, width: 1.3 }]);
    const side = Math.min(width, 560), L = narrow ? 46 : 56, B = 46, Tp = 10, R = 12, P = side - L - R;
    const svg = svgIn(el, side, P + Tp + B, anim, rel ? 'Reliability curves' : 'Quantile calibration curves');
    svg.style.maxWidth = side + 'px';
    const X = lin(0, 1, L, L + P), Y = lin(0, 1, Tp + P, Tp);
    const ticks = rel ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.25, 0.5, 0.75, 1];
    for (const t of ticks) {
      S('line', { x1: L, x2: L + P, y1: Y(t), y2: Y(t), stroke: THEME.grid }, svg);
      S('line', { x1: X(t), x2: X(t), y1: Tp, y2: Tp + P, stroke: THEME.grid }, svg);
      T(svg, L - 7, Y(t) + 4, rel ? fmt.pct0(t) : String(t), { 'text-anchor': 'end', 'font-size': 10.5 });
      T(svg, X(t), Tp + P + 16, rel ? fmt.pct0(t) : String(t), { 'text-anchor': 'middle', 'font-size': 10.5 });
    }
    S('path', { d: `M${L} ${Tp}V${Tp + P}H${L + P}`, fill: 'none', stroke: THEME.mid }, svg);
    S('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), stroke: THEME.mid, 'stroke-dasharray': '4 4' }, svg);
    axisTitle(svg, L + P / 2, Tp + P + 38, rel ? 'Mean predicted confidence' : 'Nominal quantile level');
    axisTitle(svg, 0, 0, rel ? 'Observed accuracy' : 'Share of true values below', { transform: `translate(${narrow ? 10 : 13} ${Tp + P / 2}) rotate(-90)` });
    // valli drawn last, on top
    s.series.map((x, i) => [x, cols[i]] as const).sort((a, b) => (a[0].ours ? 1 : 0) - (b[0].ours ? 1 : 0)).forEach(([x, c], k) => {
      const p = x.points.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
      if (p.length > 1) drawIn(S('path', { d: p.map((q, j) => `${j ? 'L' : 'M'}${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join(''), fill: 'none', stroke: c, 'stroke-width': x.ours ? 3 : 2, 'stroke-linejoin': 'round' }, svg), anim, 0.15 + k * 0.12);
      p.forEach((q, j) => {
        delay(S('circle', { cx: X(q.x), cy: Y(q.y), r: x.ours ? 4.5 : 4, fill: c, stroke: THEME.panel, 'stroke-width': 2, class: 'fade' }, svg), 0.5 + k * 0.12 + j * 0.02);
        tip.on(S('circle', { cx: X(q.x), cy: Y(q.y), r: 11, fill: 'transparent' }, svg), {
          title: x.label,
          lines: rel ? [`confidence ${fmt.pct(q.x)} → accuracy ${fmt.pct(q.y)}`, ...(q.share != null ? [`${fmt.pct(q.share)} of predictions in this bin`] : [])]
            : [`${fmt.pct(q.y)} of true values below the predicted ${+(q.x * 100).toFixed(1)}% quantile`],
        });
      });
    });
  });
}
