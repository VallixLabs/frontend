/**
 * interval-band (new). A few models (at most four) across the numbers of labelled rows, each a line with its 95%
 * interval as a light band, so it shows where a lead is clear of the noise and where the bands overlap. Hover anywhere:
 * a hairline snaps to the nearest x and the tooltip lists every model there.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, niceTicks, extent, log2s, lin, tick, legend, palette, axisTitle, drawIn, delay, keepTick } from './core';

export type BandSeries = { id: string; label: string; ours?: boolean; values: (number | null)[]; lo: (number | null)[]; hi: (number | null)[] };
export type IntervalBandSpec = { xs: number[]; xLabel: string; yLabel: string; series: BandSeries[]; fmt?: (v: number) => string; xFmt?: (x: number) => string; height?: number };

export function intervalBand(host: HTMLElement, spec: IntervalBandSpec): Chart<IntervalBandSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick, xf = s.xFmt ?? ((x: number) => x.toLocaleString('en-US'));
    const ser = s.series.slice(0, 4).map((x) => ({ ...x, highlight: !x.ours })), cols = palette(ser);
    legend(el, [...ser.map((x, i) => ({ label: x.label, color: cols[i], width: x.ours ? 3.2 : 2.2 })), { label: 'band = 95% interval', color: 'rgba(20,20,20,.12)', kind: 'rect' as const }]);
    const W = width, H = s.height ?? Math.round(Math.max(260, Math.min(380, W * 0.45))), L = narrow ? 46 : 60, R = 16, Tp = 12, B = 46;
    const svg = svgIn(el, W, H, anim, `${s.yLabel} by ${s.xLabel}, with 95% intervals`);
    const [y0, y1] = extent(ser.flatMap((x) => [...x.lo, ...x.hi, ...x.values]), 0.06);
    const X = log2s(s.xs[0], s.xs[s.xs.length - 1], L, W - R), Y = lin(y0, y1, H - B, Tp);
    for (const t of niceTicks(y0, y1, 5)) {
      S('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: THEME.grid }, svg);
      T(svg, L - 8, Y(t) + 4, tick(t), { 'text-anchor': 'end', 'font-size': 10.5 });
    }
    s.xs.forEach((x, i) => keepTick(i, s.xs.length, narrow) && T(svg, X(x), H - B + 17, xf(x), { 'text-anchor': 'middle', 'font-size': narrow ? 10 : 11 }));
    S('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: THEME.mid }, svg);
    axisTitle(svg, (L + W - R) / 2, H - 6, s.xLabel);
    axisTitle(svg, 0, 0, s.yLabel, { transform: `translate(${narrow ? 9 : 12} ${(Tp + H - B) / 2}) rotate(-90)` });
    const draw = ser.map((x, i) => [x, cols[i]] as const).sort((a, b) => (a[0].ours ? 1 : 0) - (b[0].ours ? 1 : 0));
    draw.forEach(([x, c], k) => {
      const idx = s.xs.map((_, i) => i).filter((i) => x.lo[i] != null && x.hi[i] != null);
      if (idx.length > 1) delay(S('path', { d: idx.map((i, j) => `${j ? 'L' : 'M'}${X(s.xs[i])},${Y(x.hi[i]!)}`).join('') + idx.slice().reverse().map((i) => `L${X(s.xs[i])},${Y(x.lo[i]!)}`).join('') + 'Z', fill: c, 'fill-opacity': x.ours ? 0.14 : 0.1, class: 'fade' }, svg), 0.1 + k * 0.1);
    });
    draw.forEach(([x, c], k) => {
      const idx = s.xs.map((_, i) => i).filter((i) => x.values[i] != null);
      drawIn(S('path', { d: idx.map((i, j) => `${j ? 'L' : 'M'}${X(s.xs[i]).toFixed(1)},${Y(x.values[i]!).toFixed(1)}`).join(''), fill: 'none', stroke: c, 'stroke-width': x.ours ? 3 : 2, 'stroke-linejoin': 'round' }, svg), anim, 0.2 + k * 0.1);
      idx.forEach((i) => delay(S('circle', { cx: X(s.xs[i]), cy: Y(x.values[i]!), r: x.ours ? 4.5 : 4, fill: c, stroke: THEME.panel, 'stroke-width': 2, class: 'fade' }, svg), 0.6 + i * 0.04));
    });
    // crosshair: the nearest x, every series' value and interval there
    const hair = S('line', { y1: Tp, y2: H - B, stroke: THEME.ink, 'stroke-width': 1, opacity: 0 }, svg);
    const over = S('rect', { x: L, y: Tp, width: W - R - L, height: H - B - Tp, fill: 'transparent' }, svg);
    over.addEventListener('mousemove', (ev) => {
      const r = svg.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * W;
      let i = 0; s.xs.forEach((x, j) => { if (Math.abs(X(x) - px) < Math.abs(X(s.xs[i]) - px)) i = j; });
      hair.setAttribute('x1', String(X(s.xs[i]))); hair.setAttribute('x2', String(X(s.xs[i]))); hair.setAttribute('opacity', '0.35');
      tip.show(ev, { title: `${xf(s.xs[i])} ${s.xLabel}`, lines: ser.map((x) => `${x.label}: ${x.values[i] == null ? '–' : f(x.values[i]!)}${x.lo[i] != null && x.hi[i] != null ? ` (${f(x.lo[i]!)} to ${f(x.hi[i]!)})` : ''}`) });
    });
    over.addEventListener('mouseleave', () => { hair.setAttribute('opacity', '0'); tip.hide(); });
  });
}
