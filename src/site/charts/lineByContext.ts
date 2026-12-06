/**
 * line-by-context (from the valli team's results.html: "Elo by context", and the metric-by-context chart on its Accuracy
 * and Calibration pages). One line per model across the numbers of labelled rows (log2 x axis). valli is the thick green
 * line with its points; comparators named with `highlight` get the series colours; every other model is a thin grey
 * line whose name shows on hover. Highlighted lines carry a label at their right end.
 */
import { THEME } from './theme';
import { type Chart, type Tip, S, T, svgIn, mount, niceTicks, extent, log2s, lin, tick, legend, palette, axisTitle, drawIn, delay, keepTick } from './core';

export type LineSeries = {
  id: string; label: string; ours?: boolean; highlight?: boolean;
  /** one value per x (null: no result there) */
  values: (number | null)[];
  /** extra tooltip lines per x, under the value */
  tips?: (string[] | null)[];
};
export type LineByContextSpec = {
  xs: number[]; xLabel: string; yLabel: string; series: LineSeries[];
  fmt?: (v: number) => string; xFmt?: (x: number) => string;
  /** log2 x (default) or linear */
  xLog?: boolean;
  /** legend text for the grey lines */
  others?: string;
  height?: number;
  /** fixed y range; by default the data's, padded */
  yDomain?: [number, number];
};

export function lineByContext(host: HTMLElement, spec: LineByContextSpec): Chart<LineByContextSpec> {
  return mount(host, spec, ({ el, width, narrow, anim, tip }, s) => {
    const f = s.fmt ?? tick, xf = s.xFmt ?? ((x: number) => x.toLocaleString('en-US'));
    const cols = palette(s.series), top = s.series.filter((x) => x.ours || x.highlight);
    legend(el, [...top.map((x) => ({ label: x.label, color: cols[s.series.indexOf(x)], width: x.ours ? 3.2 : 2.4 })),
      ...(s.series.length > top.length ? [{ label: s.others ?? 'every other model (hover a line)', color: THEME.other, width: 1.4 }] : [])]);
    const W = width, H = s.height ?? Math.round(Math.max(260, Math.min(400, W * 0.5)));
    const L = narrow ? 44 : 58, R = narrow ? 92 : 140, Tp = 12, B = 46;
    const svg = svgIn(el, W, H, anim, `${s.yLabel} by ${s.xLabel}`);
    const [y0, y1] = s.yDomain ?? extent(s.series.flatMap((x) => x.values), 0.08);
    const X = (s.xLog ?? true) ? log2s(s.xs[0], s.xs[s.xs.length - 1], L, W - R) : lin(s.xs[0], s.xs[s.xs.length - 1], L, W - R);
    const Y = lin(y0, y1, H - B, Tp);
    for (const t of niceTicks(y0, y1, narrow ? 4 : 5)) {
      S('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: THEME.grid }, svg);
      T(svg, L - 8, Y(t) + 4, tick(t), { 'text-anchor': 'end', 'font-size': narrow ? 10 : 11 });
    }
    s.xs.forEach((x, i) => { if (keepTick(i, s.xs.length, narrow)) T(svg, X(x), H - B + 17, xf(x), { 'text-anchor': 'middle', 'font-size': narrow ? 10 : 11 }); });
    S('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: THEME.mid }, svg);
    axisTitle(svg, (L + W - R) / 2, H - 6, s.xLabel);
    axisTitle(svg, 0, 0, s.yLabel, { transform: `translate(${narrow ? 9 : 12} ${(Tp + H - B) / 2}) rotate(-90)` });

    const pts = (x: LineSeries) => s.xs.map((xv, i) => [xv, x.values[i], i] as const).filter((p): p is readonly [number, number, number] => p[1] != null && Number.isFinite(p[1]));
    const path = (p: ReturnType<typeof pts>) => p.map(([x, y], j) => `${j ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('');
    // grey lines first, each with a wide invisible hit line; hovering one darkens it
    s.series.forEach((x, k) => {
      if (x.ours || x.highlight) return;
      const p = pts(x); if (!p.length) return;
      const d = path(p);
      const line = S('path', { d, fill: 'none', stroke: THEME.other, 'stroke-width': 1.3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-opacity': 0.8, class: 'hl fade' }, svg);
      delay(line, 0.1 + k * 0.01);
      const hit = S('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 12 }, svg);
      tip.on(hit, { title: x.label });
      hit.addEventListener('mouseenter', () => { line.setAttribute('stroke', THEME.ink); line.setAttribute('stroke-opacity', '1'); });
      hit.addEventListener('mouseleave', () => { line.setAttribute('stroke', THEME.other); line.setAttribute('stroke-opacity', '0.8'); });
    });
    // highlighted lines (valli last, on top), with points and end labels
    const labels: { y: number; ey: number; ex: number; text: string; color: string; ours: boolean }[] = [];
    [...top].sort((a, b) => (a.ours ? 1 : 0) - (b.ours ? 1 : 0)).forEach((x, k) => {
      const p = pts(x); if (!p.length) return;
      const c = cols[s.series.indexOf(x)];
      drawIn(S('path', { d: path(p), fill: 'none', stroke: c, 'stroke-width': x.ours ? 3 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg), anim, 0.2 + k * 0.1);
      p.forEach(([xv, yv, i]) => {
        delay(S('circle', { cx: X(xv), cy: Y(yv), r: x.ours ? 4.5 : 4, fill: c, stroke: THEME.panel, 'stroke-width': 2, class: 'fade' }, svg), 0.5 + k * 0.1 + i * 0.04);
        const t: Tip = { title: x.label, lines: [`${xf(xv)} ${s.xLabel}: ${f(yv)}`, ...(x.tips?.[i] ?? [])] };
        tip.on(S('circle', { cx: X(xv), cy: Y(yv), r: 12, fill: 'transparent' }, svg), t);
      });
      const [lx, ly] = p[p.length - 1];
      labels.push({ y: Y(ly), ey: Y(ly), ex: X(lx), text: x.label, color: c, ours: !!x.ours });
    });
    // end labels: in value order, pushed apart where they would touch, with a leader line when moved
    labels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15;
    for (const lb of labels) {
      const g = S('g', { class: 'fade' }, svg); delay(g, 0.9);
      if (Math.abs(lb.y - lb.ey) > 3) S('path', { d: `M${lb.ex + 6} ${lb.ey}L${W - R + 10} ${lb.y}`, stroke: THEME.faint, fill: 'none' }, g);
      S('line', { x1: W - R + 12, x2: W - R + 22, y1: lb.y, y2: lb.y, stroke: lb.color, 'stroke-width': lb.ours ? 3 : 2, 'stroke-linecap': 'round' }, g);
      T(g, W - R + 27, lb.y + 4, lb.text, { 'font-family': THEME.sans, 'font-size': narrow ? 11 : 12.5, 'font-weight': lb.ours ? 700 : 500, fill: THEME.ink });
    }
  });
}
