/**
 * bump-chart (new). Places across the numbers of labelled rows: 1st at the top, one line per model, so it shows who
 * overtakes whom as the context grows. valli green, named comparators in the series colours, everyone else grey (hover
 * a line for its name). Highlighted lines end in a label with their last place.
 */
import { THEME } from './theme';
import { type Chart, S, T, svgIn, mount, log2s, legend, palette, axisTitle, drawIn, delay, ordinal, keepTick } from './core';

export type BumpSeries = {
  id: string; label: string; ours?: boolean; highlight?: boolean; places: (number | null)[];
  /** extra tooltip lines per x (e.g. the value behind the place) */
  tips?: (string[] | null)[];
};
export type BumpChartSpec = {
  xs: number[]; xLabel: string; series: BumpSeries[]; xFmt?: (x: number) => string; others?: string; height?: number;
  /** how many models were placed at each x ("3rd of 28"); by default the most places anywhere */
  counts?: number[];
};

export function bumpChart(host: HTMLElement, spec: BumpChartSpec): Chart<BumpChartSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const xf = s.xFmt ?? ((x: number) => x.toLocaleString('en-US'));
    const cols = palette(s.series), top = s.series.filter((x) => x.ours || x.highlight);
    legend(el, [...top.map((x) => ({ label: x.label, color: cols[s.series.indexOf(x)], width: x.ours ? 3.2 : 2.4 })), { label: s.others ?? 'every other model (hover a line)', color: THEME.other, width: 1.4 }]);
    const n = Math.max(...s.series.flatMap((x) => x.places.filter((p): p is number => p != null)));
    const W = width, H = s.height ?? Math.max(300, Math.min(520, 14 * n + 70)), L = narrow ? 34 : 44, R = narrow ? 110 : 170, Tp = 14, B = 44;
    const svg = svgIn(el, W, H, anim, `Places by ${s.xLabel}`);
    const X = log2s(s.xs[0], s.xs[s.xs.length - 1], L, W - R), Y = (p: number) => Tp + ((p - 1) / Math.max(1, n - 1)) * (H - Tp - B);
    for (const p of [1, 5, 10, 15, 20, 25, 30, 40, 50].filter((p) => p <= n)) {
      S('line', { x1: L, x2: W - R, y1: Y(p), y2: Y(p), stroke: THEME.grid }, svg);
      T(svg, L - 8, Y(p) + 4, ordinal(p), { 'text-anchor': 'end', 'font-size': 10 });
    }
    s.xs.forEach((x, i) => keepTick(i, s.xs.length, narrow) && T(svg, X(x), H - B + 18, xf(x), { 'text-anchor': 'middle', 'font-size': narrow ? 10 : 11 }));
    axisTitle(svg, (L + W - R) / 2, H - 6, s.xLabel);
    const seg = (x: BumpSeries) => {
      const out: string[] = []; let pen = false;
      x.places.forEach((p, i) => { if (p == null) { pen = false; return; } out.push(`${pen ? 'L' : 'M'}${X(s.xs[i]).toFixed(1)},${Y(p).toFixed(1)}`); pen = true; });
      return out.join('');
    };
    s.series.forEach((x) => {
      if (x.ours || x.highlight) return;
      const d = seg(x); if (!d) return;
      const line = S('path', { d, fill: 'none', stroke: THEME.other, 'stroke-width': 1.3, 'stroke-opacity': 0.7, class: 'hl fade' }, svg);
      const hit = S('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 10 }, svg);
      tip.on(hit, () => ({ title: x.label, lines: [x.places.map((p, i) => `${xf(s.xs[i])}: ${p ?? '–'}`).join(' · ')] }));
      hit.addEventListener('mouseenter', () => { line.setAttribute('stroke', THEME.ink); line.setAttribute('stroke-opacity', '1'); });
      hit.addEventListener('mouseleave', () => { line.setAttribute('stroke', THEME.other); line.setAttribute('stroke-opacity', '0.7'); });
    });
    const labels: { y: number; ey: number; ex: number; text: string; c: string; ours: boolean }[] = [];
    [...top].sort((a, b) => (a.ours ? 1 : 0) - (b.ours ? 1 : 0)).forEach((x, k) => {
      const c = cols[s.series.indexOf(x)], d = seg(x); if (!d) return;
      drawIn(S('path', { d, fill: 'none', stroke: c, 'stroke-width': x.ours ? 3.2 : 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg), anim, 0.2 + k * 0.1);
      x.places.forEach((p, i) => {
        if (p == null) return;
        delay(S('circle', { cx: X(s.xs[i]), cy: Y(p), r: x.ours ? 5 : 4, fill: c, stroke: THEME.panel, 'stroke-width': 2, class: 'fade' }, svg), 0.5 + i * 0.04);
        tip.on(S('circle', { cx: X(s.xs[i]), cy: Y(p), r: 11, fill: 'transparent' }, svg), { title: x.label, lines: [`${ordinal(p)} of ${s.counts?.[i] ?? n} at ${xf(s.xs[i])} ${s.xLabel}`, ...(x.tips?.[i] ?? [])] });
      });
      const li = x.places.map((p, i) => [p, i] as const).filter(([p]) => p != null).pop();
      if (li) labels.push({ y: Y(li[0]!), ey: Y(li[0]!), ex: X(s.xs[li[1]]), text: `${x.label} · ${ordinal(li[0]!)}`, c, ours: !!x.ours });
    });
    labels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15;
    for (const lb of labels) {
      const g = delay(S('g', { class: 'fade' }, svg), 0.9);
      if (Math.abs(lb.y - lb.ey) > 3) S('path', { d: `M${lb.ex + 7} ${lb.ey}L${W - R + 8} ${lb.y}`, stroke: THEME.faint, fill: 'none' }, g);
      T(g, W - R + 12, lb.y + 4, lb.text, { 'font-family': THEME.sans, 'font-size': narrow ? 11 : 12.5, 'font-weight': lb.ours ? 700 : 500, fill: THEME.ink });
    }
  });
}
