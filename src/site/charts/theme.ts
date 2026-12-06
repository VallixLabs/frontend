/**
 * The look every chart in the library shares: the site's colours and type (the Benchmarks page and the landing chart),
 * as one set of tokens, and the CSS of the chart parts, scoped under `.vxc`.
 *
 * Colour jobs:
 *   ours     valli: the site's green, always with a second cue (thicker line, bold label, row tint, legend)
 *   other    every other model: one grey, so valli is the only colour unless a chart names comparators
 *   series   comparators named in a chart (at most three), in this fixed order; checked with the dataviz palette
 *            validator together with `ours` (light, surface #f8f7f4, all pairs: CVD ΔE ≥ 9.7, normal-vision ΔE ≥ 18,
 *            contrast ≥ 3:1 on #f8f7f4, the same on the #f6f5f2 page; `ours` is below the chroma floor, hence the second cue)
 *   better / worse   the two poles of a diverging chart (valli ahead / behind), grey in between
 *   heat     one-hue sequential ramp, best = dark green, worst = pale green; cell text dark or light by the cell's brightness
 * The site has no dark mode, so there is no dark set.
 */
export const THEME = {
  // panel = the charts' own surface: the site's background, as the charts sit on it without boxes
  paper: '#f6f5f2', panel: '#f6f5f2', ink: '#141414', ink2: '#3e3c38', mid: '#6d6a64', faint: '#aaa69e',
  rule: '#dedbd4', grid: '#e8e6e0',
  ours: '#2e5c36', oursBg: 'rgba(46,92,54,.07)', other: '#b9b6ad', otherDark: '#8f8b84',
  series: ['#2d6fb7', '#cf7129', '#b0447e'],
  better: '#2e5c36', worse: '#a2553f', tie: '#cfccc4',
  sans: '"Source Sans 3", "Helvetica Neue", Arial, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace',
};

/** The heat ramp: f = 0 (best) dark green … f = 1 (worst) pale green, and the text colour that reads on it. */
export function heat(f: number): { bg: string; fg: string } {
  const a = [46, 92, 54], b = [233, 239, 226], t = Math.max(0, Math.min(1, f));
  const rgb = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const L = rgb.map((c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const lum = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
  return { bg: `rgb(${rgb.join(',')})`, fg: lum < 0.22 ? '#f6f5f2' : THEME.ink };
}

const CSS = `
.vxc{position:relative;font-family:${THEME.sans};color:${THEME.ink};-webkit-font-smoothing:antialiased}
.vxc *,.vxc *::before,.vxc *::after{box-sizing:border-box}
.vxc svg{display:block;width:100%;height:auto;overflow:visible}
.vxc-tip{position:absolute;pointer-events:none;background:${THEME.ink};color:#f4f2ee;font-family:${THEME.mono};font-size:11.5px;line-height:1.55;
  padding:8px 11px;border-radius:2px;white-space:nowrap;opacity:0;transition:opacity .12s;z-index:30;transform:translate(-50%,-100%);margin-top:-14px}
.vxc-tip b{font-family:${THEME.sans};font-weight:700;font-size:12.5px}
.vxc-legend{display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center;margin:0 0 10px;font-size:13px;color:${THEME.ink2}}
.vxc-legend span{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.vxc-legend svg{width:auto;display:inline-block;flex:none}
.vxc .fade{opacity:0;transition:opacity .55s ease}
.vxc .go .fade{opacity:1}
.vxc .grow{transform:scaleX(0);transform-box:fill-box;transform-origin:0 50%;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.vxc .grow.neg{transform-origin:100% 50%}
.vxc .growy{transform:scaleY(0);transform-box:fill-box;transform-origin:50% 100%;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.vxc .go .grow,.vxc .go .growy{transform:none}
.vxc .draw{transition:stroke-dashoffset 1.1s cubic-bezier(.3,.6,.2,1)}
.vxc .hl{transition:opacity .15s,stroke .15s}
@media (prefers-reduced-motion: reduce){.vxc .fade,.vxc .grow,.vxc .growy,.vxc .draw{transition:none}}
/* tables */
.vxc-tw{overflow-x:auto}
.vxc table{border-collapse:collapse;width:100%;font-size:14px}
.vxc th{font-family:${THEME.sans};font-weight:600;font-size:10px;letter-spacing:.11em;text-transform:uppercase;color:${THEME.mid};text-align:right;padding:10px 10px;
  border-bottom:1px solid ${THEME.ink};white-space:nowrap;user-select:none;background:${THEME.panel};vertical-align:bottom;line-height:1.25}
.vxc th small{display:block;font-size:9px;letter-spacing:.04em;text-transform:none;color:${THEME.faint};font-weight:500;margin-top:2px}
.vxc th[data-k]{cursor:pointer;transition:background-color .15s,color .15s}
.vxc th[data-k]:hover{background:rgba(46,92,54,.09);color:${THEME.ink}}
.vxc th[data-k]:focus-visible{outline:2px solid ${THEME.ours};outline-offset:-2px}
.vxc th.sorted{color:${THEME.ink}}
.vxc th.sorted b::after{content:" ↓"}
.vxc th.sorted.up b::after{content:" ↑"}
.vxc th b{font-weight:600}
.vxc td{padding:0 10px;height:34px;border-bottom:1px solid ${THEME.rule};text-align:right;white-space:nowrap;font-family:${THEME.mono};font-size:12px;font-variant-numeric:tabular-nums}
.vxc .l{text-align:left}
.vxc .c{text-align:center}
.vxc td.nm{font-family:${THEME.sans};font-size:14.5px}
.vxc td.nm small{display:block;font-size:10px;color:${THEME.mid};font-family:${THEME.mono};letter-spacing:.02em;line-height:1.2}
.vxc td.na{color:${THEME.faint}}
.vxc td.muted{font-family:${THEME.sans};font-size:12.5px;color:${THEME.mid}}
.vxc td.sc{background:rgba(20,20,20,.03)}
.vxc td.best{font-weight:700;color:${THEME.ink}}
.vxc td[data-t]{cursor:default}
.vxc tr.ours td{background:${THEME.oursBg};color:${THEME.ours};border-bottom-color:${THEME.ours}}
.vxc tr.ours td.nm{font-weight:700}
.vxc tr.ours td.nm::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:${THEME.ours};margin-right:8px;vertical-align:1px}
.vxc tr.ours td.best{font-weight:800}
.vxc td.heat{text-align:center;min-width:52px;cursor:pointer;border-bottom:2px solid ${THEME.panel};border-right:2px solid ${THEME.panel}}
.vxc td.heat.on{outline:2px solid ${THEME.ink};outline-offset:-2px}
.vxc td.heat small{opacity:.7;font-size:10px}
@media(max-width:700px){
  .vxc th,.vxc td{padding-left:6px;padding-right:6px}
  .vxc td.nm{font-size:13.5px;white-space:normal;min-width:110px;line-height:1.2;padding-top:6px;padding-bottom:6px}
  .vxc td.nm:first-child,.vxc th:first-child{position:sticky;left:0;z-index:1;background:${THEME.panel};box-shadow:1px 0 0 ${THEME.rule}}
  .vxc tr.ours td.nm:first-child{background:#eceee9}
}
/* small multiples */
.vxc-multi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:${THEME.rule};border:1px solid ${THEME.rule}}
.vxc-multi > div{background:${THEME.panel};min-width:0}
.vxc-multi .qh{font-weight:600;font-size:10px;letter-spacing:.14em;text-transform:uppercase;padding:12px 14px 0;display:flex;justify-content:space-between;gap:8px}
.vxc-multi .qh span{font-weight:500;letter-spacing:.04em;color:${THEME.mid};text-transform:none;font-size:11.5px;font-family:${THEME.mono}}
.vxc-multi .qh.ours{color:${THEME.ours}}
@media(max-width:900px){.vxc-multi{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.vxc-multi{grid-template-columns:1fr}}
`;

/** Puts the library's CSS in the page once. */
export function ensureStyle() {
  if (document.getElementById('vxc-style')) return;
  const st = document.createElement('style');
  st.id = 'vxc-style';
  st.textContent = CSS;
  document.head.appendChild(st);
}
