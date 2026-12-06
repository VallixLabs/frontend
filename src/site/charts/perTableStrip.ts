/**
 * per-table-strip (new). One row per model; one dot per table at that model's score on it, and a dark tick at the
 * median. It shows the spread behind an average: a model can lead on the mean and still lose badly on some tables.
 * Hover a dot for its table.
 */
import { THEME } from './theme';
import { type Chart, type Better, S, T, svgIn, mount, niceTicks, extent, lin, tick, delay, fit, betterLabel, legend } from './core';

export type StripRow = { id: string; label: string; ours?: boolean; points: { v: number; label: string }[] };
export type PerTableStripSpec = { rows: StripRow[]; metric: string; better: Better; fmt?: (v: number) => string; unit?: string };

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function perTableStrip(host: HTMLElement, spec: PerTableStripSpec): Chart<PerTableStripSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick;
    legend(el, [{ label: `one ${s.unit ?? 'table'}`, color: THEME.otherDark, kind: 'dot' }, { label: 'median', color: THEME.ink, width: 2 }]);
    const W = width, RH = 30, L = narrow ? 104 : 170, R = 18, Tp = 22, H = Tp + s.rows.length * RH + 26;
    const svg = svgIn(el, W, H, anim, `${s.metric} on each ${s.unit ?? 'table'}, one row per model`);
    const [a, b] = extent(s.rows.flatMap((r) => r.points.map((p) => p.v)), 0.03), X = lin(a, b, L, W - R);
    for (const t of niceTicks(a, b, narrow ? 4 : 6)) {
      S('line', { x1: X(t), x2: X(t), y1: Tp - 4, y2: H - 22, stroke: THEME.grid }, svg);
      T(svg, X(t), H - 7, tick(t), { 'text-anchor': 'middle', 'font-size': 10.5 });
    }
    T(svg, L, 11, betterLabel(s.better, f), { 'font-family': THEME.sans, 'font-size': 11, 'font-weight': 600, fill: THEME.ink, 'letter-spacing': 0.4 });
    s.rows.forEach((r, k) => {
      const y = Tp + k * RH, cy = y + RH / 2, c = r.ours ? THEME.ours : THEME.otherDark;
      if (r.ours) S('rect', { x: 0, y, width: W, height: RH, fill: THEME.oursBg }, svg);
      S('line', { x1: L, x2: W - R, y1: y + RH, y2: y + RH, stroke: THEME.grid }, svg);
      fit(T(svg, L - 10, cy + 4, r.label, { 'text-anchor': 'end', 'font-family': THEME.sans, 'font-size': narrow ? 12 : 13, 'font-weight': r.ours ? 700 : 400, fill: r.ours ? THEME.ours : THEME.ink }), L - 14);
      const g = delay(S('g', { class: 'fade' }, svg), 0.05 + k * 0.05);
      r.points.forEach((p, j) => {
        const jy = cy + (((j * 37) % 11) - 5) * 0.9;   // a fixed small vertical spread, so equal scores stay visible
        S('circle', { cx: X(p.v), cy: jy, r: 3.6, fill: c, 'fill-opacity': 0.55, stroke: THEME.panel, 'stroke-width': 1 }, g);
        tip.on(S('circle', { cx: X(p.v), cy: jy, r: 8, fill: 'transparent' }, svg), { title: p.label, lines: [`${r.label}: ${s.metric} ${f(p.v)}`] });
      });
      if (r.points.length) {
        const m = median(r.points.map((p) => p.v));
        S('line', { x1: X(m), x2: X(m), y1: cy - 10, y2: cy + 10, stroke: r.ours ? THEME.ours : THEME.ink, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
        tip.on(S('rect', { x: X(m) - 4, y: cy - 11, width: 8, height: 22, fill: 'transparent' }, svg), { title: r.label, lines: [`median ${s.metric} ${f(m)} over ${r.points.length} ${s.unit ?? 'tables'}`] });
      }
    });
  });
}
