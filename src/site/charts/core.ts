/**
 * What every chart in the library is built from: mounting and redrawing at the host's width, the tooltip, SVG and text
 * helpers (text always goes in as text, never as HTML: model and table names come from data files), scales, round
 * ticks, number formats and the legend.
 */
import { THEME, ensureStyle } from './theme';

/** A chart drawn into a host element. `update` redraws it with a new spec; `destroy` removes it. */
export type Chart<S> = { update(spec: S): void; destroy(): void };
/** Tooltip content: a bold first line, then plain lines. */
export type Tip = { title: string; lines?: string[] };
/** Which way a measure improves: up, down, or towards a target (e.g. 0.90 for the coverage of a 90% interval). */
export type Better = 'higher' | 'lower' | { target: number };

export type Ctx = {
  /** the element to draw into (emptied before every draw) */
  el: HTMLDivElement;
  /** its width in CSS pixels */
  width: number;
  /** under 560 px: phones */
  narrow: boolean;
  /** true on the first draw of a spec (play the intro), false on redraws after a resize */
  anim: boolean;
  tip: { show(ev: MouseEvent, t: Tip): void; hide(): void; on(target: Element, t: Tip | (() => Tip)): void };
};

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mounts a chart: draws it at the host's width, redraws when the width changes, and gives it one tooltip. */
export function mount<S>(host: HTMLElement, spec: S, draw: (ctx: Ctx, spec: S) => void): Chart<S> {
  ensureStyle();
  const root = document.createElement('div');
  root.className = 'vxc';
  const el = document.createElement('div');
  const tipEl = document.createElement('div');
  tipEl.className = 'vxc-tip';
  root.append(el, tipEl);
  host.appendChild(root);
  const tip: Ctx['tip'] = {
    show(ev, t) {
      tipEl.replaceChildren();
      const b = document.createElement('b'); b.textContent = t.title; tipEl.appendChild(b);
      for (const line of t.lines ?? []) { tipEl.appendChild(document.createElement('br')); tipEl.appendChild(document.createTextNode(line)); }
      const r = root.getBoundingClientRect(), w = tipEl.offsetWidth;
      const x = Math.max(w / 2 + 4, Math.min(r.width - w / 2 - 4, ev.clientX - r.left));
      tipEl.style.left = x + 'px'; tipEl.style.top = (ev.clientY - r.top) + 'px'; tipEl.style.opacity = '1';
    },
    hide() { tipEl.style.opacity = '0'; },
    on(target, t) {
      target.addEventListener('mousemove', (ev) => tip.show(ev as MouseEvent, typeof t === 'function' ? t() : t));
      target.addEventListener('mouseleave', () => tip.hide());
    },
  };
  let cur = spec, lastW = 0, fresh = true;
  const render = () => {
    el.replaceChildren(); tip.hide();
    const width = Math.max(260, root.clientWidth || 640);
    lastW = width;
    draw({ el, width, narrow: width < 560, anim: fresh && !still(), tip }, cur);
    fresh = false;
  };
  render();
  const ro = new ResizeObserver(() => { if (Math.abs((root.clientWidth || 0) - lastW) > 16) render(); });
  ro.observe(root);
  return { update(s) { cur = s; fresh = true; render(); }, destroy() { ro.disconnect(); root.remove(); } };
}

/* ---------------- SVG ---------------- */
const NS = 'http://www.w3.org/2000/svg';
export type Attrs = Record<string, string | number | null | undefined>;
/** An SVG element with these attributes, appended to `parent`. */
export function S<K extends keyof SVGElementTagNameMap>(tag: K, a: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const k in a) if (a[k] != null) e.setAttribute(k, String(a[k]));
  if (parent) parent.appendChild(e);
  return e;
}
/** SVG text (set as text, never parsed). */
export function T(parent: Element, x: number, y: number, s: string, a: Attrs = {}): SVGTextElement {
  const e = S('text', { x, y, 'font-family': THEME.mono, 'font-size': 11.5, fill: THEME.mid, ...a }, parent);
  e.textContent = s;
  return e;
}
/** A new `<svg>` of this size in `el`, revealed after two frames when `anim` (children with .fade/.grow/.draw animate). */
export function svgIn(el: Element, w: number, h: number, anim: boolean, label?: string): SVGSVGElement {
  const svg = S('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, el);
  if (anim) requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.add('go')));
  else svg.classList.add('go');
  return svg;
}
/** Delays an element's intro transition. */
export const delay = <E extends Element>(e: E, s: number): E => { (e as unknown as HTMLElement).style.transitionDelay = s + 's'; return e; };
/** Makes a path draw itself in (stroke-dash), when the svg gets `.go`. */
export function drawIn(p: SVGPathElement, anim: boolean, s = 0) {
  if (!anim) return;
  const len = p.getTotalLength?.() || 2000;
  p.style.strokeDasharray = `${len}`; p.style.strokeDashoffset = `${len}`; p.classList.add('draw'); delay(p, s);
  requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = '0'; }));
}
/** Shortens an SVG text until it fits `max` px, adding "…" (the full text stays in the tooltip). */
export function fit(t: SVGTextElement, max: number) {
  const full = t.textContent ?? '';
  for (let n = full.length; n > 4 && t.getComputedTextLength() > max;) t.textContent = full.slice(0, --n) + '…';
}
/** A horizontal bar from x0 to x1 with a 4 px rounded data end and a square baseline end. */
export function barPath(x0: number, x1: number, y: number, h: number): string {
  const r = Math.min(4, Math.abs(x1 - x0), h / 2), s = x1 >= x0 ? 1 : -1;
  if (Math.abs(x1 - x0) < 0.5) return `M${x0} ${y}h${s * 0.5}v${h}h${-s * 0.5}z`;
  return `M${x0} ${y}H${x1 - s * r}Q${x1} ${y} ${x1} ${y + r}V${y + h - r}Q${x1} ${y + h} ${x1 - s * r} ${y + h}H${x0}Z`;
}

/* ---------------- scales and ticks ---------------- */
export const lin = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / ((d1 - d0) || 1)) * (r1 - r0);
export const log2s = (d0: number, d1: number, r0: number, r1: number) => { const f = lin(Math.log2(d0), Math.log2(d1), r0, r1); return (v: number) => f(Math.log2(v)); };
/** About `n` round ticks covering [a, b]. */
export function niceTicks(a: number, b: number, n = 5): number[] {
  const step0 = (b - a) / Math.max(1, n), mag = Math.pow(10, Math.floor(Math.log10(step0 || 1))), f = step0 / mag;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out: number[] = [];
  for (let t = Math.ceil(a / step - 1e-9) * step; t <= b + step * 1e-9; t += step) out.push(+t.toPrecision(10));
  return out;
}
/** [lo, hi] of the finite values, padded by `pad` of the span. */
export function extent(vals: (number | null | undefined)[], pad = 0.06): [number, number] {
  const v = vals.filter((x): x is number => x != null && Number.isFinite(x));
  let a = Math.min(...v), b = Math.max(...v);
  if (!v.length) { a = 0; b = 1; }
  const p = (b - a) * pad || Math.abs(a) * 0.05 || 0.5;
  return [a - p, b + p];
}

/* ---------------- numbers ---------------- */
const en = (v: number) => v.toLocaleString('en-US');
/** A tick label: thousands separated, at most three significant digits below 100. */
export const tick = (t: number) => (Math.abs(t) >= 100 ? en(Math.round(t)) : String(+t.toPrecision(3)));
export const fmt = {
  int: (v: number) => en(Math.round(v)),
  f2: (v: number) => v.toFixed(2),
  f3: (v: number) => v.toFixed(3),
  pct: (v: number) => (v * 100).toFixed(1) + '%',
  pct0: (v: number) => Math.round(v * 100) + '%',
  signed: (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '±') + en(Math.abs(Math.round(v))),
};
export const ordinal = (n: number) => { const v = n % 100; return n + ((v > 10 && v < 14) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] || 'th'); };
/** Sort key so that the best value comes first. */
export const bestFirst = (b: Better, v: number) => (b === 'higher' ? -v : b === 'lower' ? v : Math.abs(v - b.target));
export const betterLabel = (b: Better, f: (v: number) => string = String) => (b === 'higher' ? 'higher is better →' : b === 'lower' ? '← lower is better' : `closest to ${f(b.target)} is best`);

/* ---------------- legend ---------------- */
export type LegendItem = { label: string; color: string; kind?: 'line' | 'dash' | 'dot' | 'rect'; width?: number };
/** A legend row (HTML) above a chart. Keys mirror the marks: a short line for lines, a square for bars, a dot for dots. */
export function legend(el: Element, items: LegendItem[]) {
  const box = document.createElement('div');
  box.className = 'vxc-legend';
  for (const it of items) {
    const sp = document.createElement('span'), k = it.kind ?? 'line';
    const svg = S('svg', { width: k === 'dot' || k === 'rect' ? 12 : 26, height: 12, viewBox: k === 'dot' || k === 'rect' ? '0 0 12 12' : '0 0 26 12' }, sp);
    if (k === 'dot') S('circle', { cx: 6, cy: 6, r: 4.5, fill: it.color }, svg);
    else if (k === 'rect') S('rect', { x: 0, y: 0, width: 12, height: 12, rx: 2, fill: it.color }, svg);
    else S('line', { x1: 1, y1: 6, x2: 25, y2: 6, stroke: it.color, 'stroke-width': it.width ?? 2.4, 'stroke-dasharray': k === 'dash' ? '4 3' : null, 'stroke-linecap': 'round' }, svg);
    sp.appendChild(document.createTextNode(it.label));
    box.appendChild(sp);
  }
  el.appendChild(box);
}

/** The colour of a series: valli green, the n-th named comparator, or the grey of everything else. */
export function colorOf(s: { ours?: boolean; highlight?: boolean }, nthHighlight: number): string {
  if (s.ours) return THEME.ours;
  if (s.highlight) return THEME.series[nthHighlight] ?? THEME.otherDark;
  return THEME.other;
}
/** Colours for a list of series: comparators take the series colours in list order (colour follows the entity). */
export function palette<T extends { ours?: boolean; highlight?: boolean }>(list: T[]): string[] {
  let n = 0;
  return list.map((s) => colorOf(s, s.highlight && !s.ours ? n++ : -1));
}

/** Which x labels to print: all of them, or on phones every other one counted back from the last (so the last stays). */
export const keepTick = (i: number, n: number, narrow: boolean) => !narrow || (n - 1 - i) % 2 === 0;

/** Axis title, small capitals as on the site's charts. */
export function axisTitle(parent: Element, x: number, y: number, s: string, a: Attrs = {}) {
  return T(parent, x, y, s.toUpperCase(), { 'font-family': THEME.sans, 'font-weight': 700, 'font-size': 10, 'letter-spacing': 1.3, fill: THEME.ink, 'text-anchor': 'middle', ...a });
}
