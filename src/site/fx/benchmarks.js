// The Benchmarks page's content, after the design canvas's benchmarks.js: two products, each with its own pages.
//   valli    Leaderboard · Accuracy · Calibration   (the valli team's grid benchmark: ../benchdata.ts)
//   Anvayah  Leaderboard · Accuracy                 (table structure, Anvayah's out-of-sample benchmark: ../anvayahdata.ts)
// Every page has a Graph and a Table view. Benchmarks.tsx draws the product switch and the page tabs and calls
// setProduct() / show(); each page's selections go in `opt.ctrlHost`, which the page pins with the tabs.
// The numbers are the teams' files. Beyond choosing, sorting and formatting, the page computes only the "Mean" columns
// of the two Leaderboard tables: the plain mean of the row's numbers, shown only where the row has every one of them.

const GREEN = '#2e5c36', INK = '#141414', MID = '#6d6a64', PAPER = '#f6f5f2', AXIS = '#bdb9b2', GRID = '#e7e5e0', OTHER = '#bcb8b0';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace', SANS = '"Source Sans 3", system-ui, sans-serif';
const PICK = ['#2f6db5', '#d4782f', '#b4457f'];
const VALLI_PAGES = ['Leaderboard', 'Accuracy', 'Calibration'], ANV_PAGES = ['Leaderboard', 'Accuracy'];
const TASKN = { cls: 'Classification', reg: 'Regression' };
const TASKK = { both: 'all', cls: 'classification', reg: 'regression' };

// valli's measures (metric keys of metrics.csv). hi: higher is better; target: closest to it is best.
const METRICS = {
  acc: {
    cls: [{ k: 'auc', l: 'ROC-AUC', s: 'ROC-AUC', hi: true, d: 3 }, { k: 'accuracy', l: 'Accuracy', s: 'ACCURACY', hi: true, d: 3 }, { k: 'logloss', l: 'Log loss', s: 'LOG LOSS', hi: false, d: 3 }],
    reg: [{ k: 'rmse_n', l: 'RMSE / sd', s: 'RMSE / SD', hi: false, d: 3 }, { k: 'r2', l: 'R²', s: 'R²', hi: true, d: 3 }, { k: 'crps_n', l: 'CRPS / sd', s: 'CRPS / SD', hi: false, d: 3 }],
  },
  cal: {
    cls: [{ k: 'ece', l: 'ECE', s: 'ECE', hi: false, d: 3 }, { k: 'brier', l: 'Brier score', s: 'BRIER', hi: false, d: 3 }],
    reg: [{ k: 'cal_err', l: 'Quantile calibration error', s: 'CALIBRATION ERROR', hi: false, d: 3 }, { k: 'cov90', l: '90% interval coverage', s: '90% COVERAGE', target: 0.9, d: 3 }],
  },
};
const LB_METRICS = [{ k: 'elo', l: 'Elo', s: 'ELO', hi: true, d: 0 }, { k: 'avg_rank', l: 'Average rank', s: 'AVERAGE RANK', hi: false, d: 2 }];
// Anvayah's measures (anvayahdata.ts); only those the file holds are offered
const ANV_METRICS = [
  { k: 'grits_top', l: 'GriTS-Top', s: 'GRITS-TOP', hi: true, d: 3 }, { k: 'grits_con', l: 'GriTS-Con', s: 'GRITS-CON', hi: true, d: 3 },
  { k: 'cell', l: 'Cell accuracy', s: 'CELL ACCURACY', hi: true, d: 1, pct: true },
  { k: 'teds', l: 'TEDS', s: 'TEDS', hi: true, d: 3 }, { k: 'teds_s', l: 'TEDS-S', s: 'TEDS-S', hi: true, d: 3 },
  { k: 'exact', l: 'Exact tables', s: 'EXACT TABLES', hi: true, d: 1, pct: true }, { k: 'cols', l: 'Columns exact', s: 'COLUMNS EXACT', hi: true, d: 1, pct: true },
];
// sort key of a measure: smaller is better
const keyOf = M => M.target != null ? v => Math.abs(v - M.target) : M.hi ? v => -v : v => v;
const betterText = M => M.target != null ? `closest to ${M.target.toFixed(2)} is best` : M.hi ? 'higher is better' : 'lower is better';

/* ---------------------------------------------------------------- styles */
const CSS = `
.vxb{--paper:#f6f5f2;--card:#fbfaf8;--ink:#141414;--mid:#6d6a64;--faint:#9d9991;--rule:#e4e2dd;--line:#d7d4cd;--green:#2e5c36;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;--sans:"Source Sans 3",system-ui,sans-serif;color:var(--ink);font-family:var(--sans);-webkit-font-smoothing:antialiased}
.vxb *,.vxb *::before,.vxb *::after{box-sizing:border-box}
.vxb [hidden]{display:none!important}

/* control row */
.vxb .bx-ctrls{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:12px 16px}
.vxb .ctl{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-width:0}
.vxb .ctl-lab{padding-left:15px;font:600 9.5px/1 var(--sans);letter-spacing:.17em;text-transform:uppercase;color:#5d5a54;white-space:nowrap}
.vxb .pill{display:inline-flex;align-items:center;gap:9px;height:35px;max-width:100%;padding:0 13px 0 15px;border:1px solid var(--line);border-radius:999px;
  background:var(--card);color:var(--ink);font:500 14px/1 var(--sans);cursor:pointer;white-space:nowrap;transition:border-color .2s}
.vxb .pill > span{overflow:hidden;text-overflow:ellipsis}
.vxb .pill:hover{border-color:#a9a59e}
.vxb .pill[aria-expanded="true"]{border-color:var(--ink)}
.vxb .pill svg{flex:none;color:var(--mid)}
.vxb .segm{display:inline-flex;align-items:center;height:35px;padding:3px;border:1px solid var(--line);border-radius:999px;background:var(--card)}
.vxb .segm button{display:inline-flex;align-items:center;gap:7px;height:27px;padding:0 13px;border:0;border-radius:999px;background:none;color:var(--mid);
  font:500 14px/1 var(--sans);cursor:pointer;transition:background .2s,color .2s}
.vxb .segm button:hover{color:var(--ink)}
.vxb .segm button[aria-pressed="true"]{background:var(--ink);color:var(--paper);cursor:default}
.vxb .pill:focus-visible,.vxb .segm button:focus-visible,.vxb .dd-opt:focus-visible,.vxb table.bt th button:focus-visible{outline:2px solid var(--green);outline-offset:2px}

/* dropdown menu */
.vxb .dd{position:relative;max-width:100%}
.vxb .dd-menu{position:absolute;top:calc(100% + 6px);left:0;z-index:60;min-width:100%;width:max-content;max-width:min(320px,calc(100vw - 32px));padding:6px;
  background:#fdfcfa;border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 36px -14px rgba(20,20,20,.24),0 2px 6px rgba(20,20,20,.06);animation:vxdd .14s ease-out}
.vxb .dd-menu.right{left:auto;right:0}
.vxb .dd-menu.up{top:auto;bottom:calc(100% + 6px)}
@keyframes vxdd{from{opacity:0;transform:translateY(-4px)}}
.vxb .dd-list{max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:1px;overscroll-behavior:contain}
.vxb .dd-opt{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;border:0;border-radius:9px;background:none;text-align:left;
  font:400 14px/1.2 var(--sans);color:var(--ink);cursor:pointer}
.vxb .dd-opt:hover,.vxb .dd-opt:focus{background:#efede8;outline:none}
.vxb .dd-opt[aria-selected="true"]{font-weight:600}
.vxb .dd-opt .ck{margin-left:auto;padding-left:16px;color:var(--green);visibility:hidden;display:flex}
.vxb .dd-opt[aria-selected="true"] .ck{visibility:visible}
.vxb .dd-q{display:block;width:100%;height:34px;margin:0 0 6px;padding:0 10px;border:1px solid var(--line);border-radius:9px;background:var(--paper);
  font:400 14px var(--sans);color:var(--ink)}
.vxb .dd-q:focus{outline:none;border-color:var(--ink)}
.vxb .dd-empty{padding:8px 10px;font-size:13px;color:var(--mid)}
.vxb .sw{display:inline-block;width:10px;height:10px;border-radius:2px;flex:none}
@media (prefers-reduced-motion:reduce){.vxb .dd-menu{animation:none}.vxb .pill,.vxb .segm button{transition:none}}

/* slide content */
.vxb .bx-slide{padding-top:40px}
.vxb .bx-title{margin:0;font-size:21px;font-weight:600;line-height:1.3;letter-spacing:-.01em;text-wrap:balance}
.vxb .bx-legend{display:flex;flex-wrap:wrap;gap:8px 24px;margin:14px 0 0;font-size:13px;line-height:1.3;color:var(--ink)}
.vxb .bx-legend span{display:inline-flex;align-items:center;gap:9px}
.vxb .bx-legend i{display:inline-block;flex:none;width:26px;border-top:2.6px solid var(--green)}
.vxb .bx-legend i.o{border-top:1px solid #b5b1a9}
.vxb .bx-legend i.c{border-top-width:1.8px}
.vxb .bx-legend i.d{border-top:1.4px dashed var(--mid)}
.vxb .bx-legend i.bx-step-ln{border-top:1.6px solid #8f8b84}
.vxb .bx-legend i.gd,.vxb .bx-legend i.od,.vxb .bx-legend i.ring{width:10px;height:10px;border:0;border-radius:50%}
.vxb .bx-legend i.gd{background:var(--green)}
.vxb .bx-legend i.od{background:#b5b1aa;box-shadow:inset 0 0 0 1px #8f8b84}
.vxb .bx-legend i.ring{width:10px;height:10px;background:#fbfaf8;box-shadow:inset 0 0 0 1.3px var(--ink)}
.vxb .bx-metric{margin-top:22px}
.vxb .bx-chart{position:relative;margin-top:16px;min-width:0}
.vxb .bx-chart svg{display:block;overflow:visible;-webkit-user-select:none;user-select:none}
.vxb .bx-two{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:28px 48px;margin-top:20px;align-items:start}
.vxb .bx-two .bx-chart{margin-top:0}
.vxb .bx-side .bx-legend{margin:0 0 6px}
@media (max-width:960px){.vxb .bx-two{grid-template-columns:minmax(0,1fr)}.vxb .bx-side{order:-1}}
.vxb .bx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:44px 56px;margin-top:26px}
.vxb .bx-grid .bx-chart{margin-top:10px}
.vxb .bx-ph{margin:0;font-size:16px;font-weight:600;line-height:1.3}
.vxb .bx-ph span{margin-left:8px;font:400 11.5px var(--mono);color:var(--faint)}
@media (max-width:900px){.vxb .bx-grid{grid-template-columns:minmax(0,1fr)}}
.vxb .bx-sub{margin-top:70px}
.vxb .bx-picks{display:flex;flex-wrap:wrap;gap:12px 14px;margin-top:20px}
.vxb .bx-rel{max-width:560px}
.vxb .bx-loading{padding:40px 0;text-align:center;color:var(--mid);font-size:14.5px}
.vxb .bx-tip{position:absolute;left:0;top:0;z-index:6;pointer-events:none;padding:7px 10px;border-radius:7px;background:var(--ink);color:var(--paper);
  font:400 11.5px/1.5 var(--mono);white-space:nowrap;opacity:0;transform:translate(-50%,calc(-100% - 12px));transition:opacity .12s}
.vxb .bx-tip b{font:600 13px/1.4 var(--sans)}
.vxb .bx-tip.side{transform:translate(0,-50%)}
.vxb .bx-tip.side.flip{transform:translate(-100%,-50%)}

/* tables */
.vxb .bx-tw{margin-top:22px;overflow-x:auto;-webkit-overflow-scrolling:touch}
.vxb table.bt{width:100%;min-width:820px;border-collapse:collapse;font-size:14px}
.vxb table.bt.narrow{min-width:640px}
.vxb table.bt th{padding:0 10px 10px;border-bottom:1px solid var(--ink);font:600 10px/1.2 var(--sans);letter-spacing:.14em;text-transform:uppercase;
  color:var(--mid);text-align:right;white-space:nowrap;vertical-align:bottom}
.vxb table.bt th button{padding:0;border:0;background:none;font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;cursor:pointer}
.vxb table.bt th button:hover,.vxb table.bt th.on{color:var(--ink)}
.vxb table.bt th.emph{color:var(--ink)}
.vxb table.bt th.l,.vxb table.bt td.l{text-align:left}
.vxb table.bt .grp th{padding-bottom:6px;border-bottom:1px solid var(--rule);text-align:center;color:var(--faint)}
.vxb table.bt td{height:34px;padding:0 10px;border-bottom:1px solid var(--rule);text-align:right;white-space:nowrap;font:400 12px var(--mono)}
.vxb table.bt td.nm{font:400 14px var(--sans)}
.vxb table.bt td.rk{width:34px;color:var(--faint);font-size:11px}
.vxb table.bt td.emph{background:rgba(20,20,20,.03)}
.vxb table.bt td.na{color:var(--faint)}
.vxb table.bt tr.ours td{background:rgba(46,92,54,.08);color:var(--green);font-weight:600}
.vxb table.bt tbody tr:hover td{background:rgba(20,20,20,.035)}
.vxb table.bt tbody tr.ours:hover td{background:rgba(46,92,54,.12)}
.vxb table.bt .chip{display:inline-block;padding:3px 7px;border-radius:4px;background:var(--ink);color:var(--paper)}
.vxb table.bt tr.ours .chip{background:var(--green)}
.vxb table.bt .ci{margin-left:5px;font-size:10px;font-weight:400;color:var(--faint)}
.vxb table.bt .heat{display:inline-block;min-width:58px;padding:4px 7px;border-radius:4px;text-align:right}
.vxb table.bt .heat.best{color:var(--paper)}
@media (max-width:560px){.vxb .bx-slide{padding-top:30px}.vxb .bx-title{font-size:19px}.vxb .bx-sub{margin-top:54px}}
`;

/* ---------------------------------------------------------------- small helpers */
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtInt = v => Math.round(v).toLocaleString('en-US');
const fmtVal = (v, d) => d === 0 ? fmtInt(v) : v.toFixed(d);
function niceStep(span, n) { const raw = (span || 1) / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
function fmtTick(v, step) { const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)); return d === 0 ? fmtInt(v) : String(+v.toFixed(d)); }
const fmtFor = M => M.pct ? v => (v * 100).toFixed(M.d) + '%' : v => fmtVal(v, M.d);
const tickFor = M => M.pct ? (v, step) => fmtTick(v * 100, step * 100) + '%' : fmtTick;
const fmtParams = v => v >= 1e9 ? +(v / 1e9).toPrecision(2) + 'B' : +(v / 1e6).toPrecision(3) + 'M';
let measureCtx = null;
function fitText(text, px, weight, maxW) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = `${weight} ${px}px "Source Sans 3", system-ui, sans-serif`;
  if (measureCtx.measureText(text).width <= maxW) return text;
  let t = text; while (t.length > 1 && measureCtx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}
const still = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const NS = 'http://www.w3.org/2000/svg';
function S(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function T(parent, x, y, text, attrs = {}) { const e = S('text', Object.assign({ x, y, 'font-family': MONO, 'font-size': 11, fill: MID }, attrs), parent); e.textContent = text; return e; }
const LAB = { 'font-family': SANS, 'font-weight': 600, 'font-size': 9.5, 'letter-spacing': 1.6, fill: INK };
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(c)); });
  return e;
}

const IC = {
  graph: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12.5h11"/><path d="M2.5 9.6l3-3.3 2.4 1.9 4.1-4.8"/></svg>',
  table: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="1.5" y="2.5" width="11" height="9" rx="1.2"/><path d="M1.5 5.5h11M1.5 8.5h11M5.5 2.5v11"/></svg>',
  chev: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.6l3 3 3-3"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.3l2.3 2.3 4.7-5"/></svg>',
};

/* ---------------------------------------------------------------- dropdown + toggle */
let openDD = null;
const outside = e => { if (openDD && !openDD.wrap.contains(e.target)) openDD.close(false); };

function dropdown(cfg) {
  const wrap = el('div', { class: 'dd' }), btn = el('button', { type: 'button', class: 'pill dd-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' });
  let value = cfg.value, menu = null;
  const paint = () => {
    const o = cfg.options.find(o => o.v === value); btn.replaceChildren();
    if (cfg.swatch) btn.append(el('i', { class: 'sw', style: 'background:' + cfg.swatch }));
    btn.append(el('span', {}, o ? o.l : '—')); btn.insertAdjacentHTML('beforeend', IC.chev);
    if (cfg.aria) btn.setAttribute('aria-label', cfg.aria + ': ' + (o ? o.l : 'none'));
  };
  const me = { wrap, close };
  const visible = () => menu ? [...menu.querySelectorAll('.dd-opt')].filter(b => !b.hidden) : [];
  function open() {
    if (openDD && openDD !== me) openDD.close(false);
    menu = el('div', { class: 'dd-menu' });
    const list = el('div', { class: 'dd-list', role: 'listbox', 'aria-label': cfg.aria || 'Options' }), empty = el('div', { class: 'dd-empty', hidden: true }, 'No match');
    let q = null;
    if (cfg.search) {
      q = el('input', { class: 'dd-q', type: 'text', placeholder: 'Find a model', 'aria-label': 'Find a model', autocomplete: 'off' });
      q.addEventListener('input', () => { const s = q.value.trim().toLowerCase(); let any = false;
        list.querySelectorAll('.dd-opt').forEach(b => { const hit = !s || b.dataset.l.toLowerCase().includes(s); b.hidden = !hit; any = any || hit; }); empty.hidden = any; });
      q.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); const o = visible()[0]; if (o) o.focus(); } else if (e.key === 'Enter') { const o = visible()[0]; if (o) { e.preventDefault(); o.click(); } } });
      menu.append(q);
    }
    cfg.options.forEach(o => {
      const b = el('button', { type: 'button', class: 'dd-opt', role: 'option', 'aria-selected': String(o.v === value), 'data-l': o.l });
      if (o.swatch) b.append(el('i', { class: 'sw', style: 'background:' + o.swatch }));
      b.append(el('span', {}, o.l), el('span', { class: 'ck', html: IC.check }));
      b.addEventListener('click', () => { const changed = o.v !== value; value = o.v; paint(); close(true); if (changed) cfg.onChange(o.v); });
      list.append(b);
    });
    list.append(empty); menu.append(list); wrap.append(menu);
    const r = menu.getBoundingClientRect();
    if (r.right > innerWidth - 8) menu.classList.add('right');
    if (r.bottom > innerHeight - 8 && wrap.getBoundingClientRect().top > r.height + 90) menu.classList.add('up');
    menu.addEventListener('keydown', e => {
      const os = visible(), i = os.indexOf(document.activeElement);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation();
      if (e.key === 'ArrowDown') { e.preventDefault(); (os[i + 1] || os[0])?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0 && q) q.focus(); else (os[i - 1] || os[os.length - 1])?.focus(); }
      else if (e.key === 'Home' && document.activeElement !== q) { e.preventDefault(); os[0]?.focus(); }
      else if (e.key === 'End' && document.activeElement !== q) { e.preventDefault(); os[os.length - 1]?.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    btn.setAttribute('aria-expanded', 'true'); openDD = me;
    const sel = list.querySelector('[aria-selected="true"]');
    if (sel) list.scrollTop = Math.max(0, sel.offsetTop - list.clientHeight / 2 + sel.offsetHeight / 2);
    if (q) q.focus({ preventScroll: true }); else (sel || visible()[0])?.focus({ preventScroll: true });
  }
  function close(refocus) { if (!menu) return; menu.remove(); menu = null; btn.setAttribute('aria-expanded', 'false'); if (openDD === me) openDD = null; if (refocus) btn.focus({ preventScroll: true }); }
  btn.addEventListener('click', () => menu ? close(false) : open());
  btn.addEventListener('keydown', e => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !menu) { e.preventDefault(); open(); } });
  paint(); wrap.append(btn);
  return wrap;
}

function segmented(opts, value, onChange, aria) {
  const box = el('div', { class: 'segm', role: 'group', 'aria-label': aria });
  opts.forEach(o => { const b = el('button', { type: 'button', 'aria-pressed': String(o.v === value), html: o.icon + '<span>' + esc(o.l) + '</span>' });
    b.addEventListener('click', () => { if (o.v !== value) onChange(o.v); }); box.append(b); });
  return box;
}
const ctl = (label, node, fk, extra) => el('div', { class: 'ctl' + (extra ? ' ' + extra : ''), 'data-fk': fk }, el('span', { class: 'ctl-lab', 'aria-hidden': 'true' }, label), node);
function legend(items) {
  return el('div', { class: 'bx-legend' }, items.map(([kind, label, color]) => el('span', {},
    el('i', { class: kind === 'v' ? null : kind, style: color ? 'border-top-color:' + color : null }), label)));
}
function tipIn(box) {
  const t = el('div', { class: 'bx-tip', 'aria-hidden': 'true' }); box.append(t);
  return {
    show(html, x, y, side) {
      t.innerHTML = html; t.classList.toggle('side', side != null); t.style.opacity = 1; const w = t.offsetWidth, bw = box.clientWidth;
      if (side != null) { const fits = x + w <= bw + 40; t.classList.toggle('flip', !fits); t.style.left = (fits ? x : side) + 'px'; }
      else t.style.left = clamp(x, w / 2 + 2, Math.max(w / 2 + 2, bw - w / 2 - 2)) + 'px';
      t.style.top = y + 'px';
    },
    hide() { t.style.opacity = 0; },
  };
}
function drawIn(path, ms, delay) {
  if (still()) return; const L = path.getTotalLength(); if (!L) return;
  path.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: ms, delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
}
function fadeIn(node, ms, delay) { if (!still()) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, easing: 'ease-out', fill: 'backwards' }); }

/* ---------------------------------------------------------------- charts */
// Value against labelled rows: every model in grey, ours in green with a label at its end.
function lineChart(box, o) {
  box.querySelectorAll('svg,.bx-tip').forEach(n => n.remove());
  const C = o.contexts, W = Math.max(260, Math.floor(box.clientWidth)), narrow = W < 560, H = o.height;
  const m = { l: narrow ? 62 : 66, r: narrow ? 54 : 70, t: 12, b: 58 }, pw = W - m.l - m.r, ph = H - m.t - m.b, n = C.length;
  const all = o.series.flatMap(s => s.values).filter(v => v != null).concat(o.ref != null ? [o.ref] : []);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .06 || Math.abs(hi) * .1 || 1; lo -= pad; hi += pad;
  const step = niceStep(hi - lo, narrow ? 3 : 4);
  const xs = j => m.l + (n === 1 ? pw / 2 : j * pw / (n - 1));
  const ys = v => { const f = (v - lo) / (hi - lo); return o.invert ? m.t + f * ph : m.t + ph - f * ph; };
  const pathD = vals => { let d = '', pen = false; vals.forEach((v, j) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + xs(j).toFixed(1) + ' ' + ys(v).toFixed(1); pen = true; }); return d; };
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, box);
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9; k++) {
    const v = k * step, y = ys(v); S('line', { x1: m.l, x2: m.l + pw, y1: y, y2: y, stroke: GRID }, svg);
    T(svg, m.l - 12, y + 4, fmtTick(v, step), { 'text-anchor': 'end' });
  }
  if (o.ref != null) S('line', { x1: m.l, x2: m.l + pw, y1: ys(o.ref), y2: ys(o.ref), stroke: MID, 'stroke-dasharray': '3 3' }, svg);
  if (o.mark != null) S('line', { x1: xs(o.mark), x2: xs(o.mark), y1: m.t, y2: m.t + ph, stroke: '#c9c6bf', 'stroke-dasharray': '2 3' }, svg);
  S('line', { x1: m.l, x2: m.l + pw, y1: m.t + ph + .5, y2: m.t + ph + .5, stroke: AXIS }, svg);
  C.forEach((c, j) => T(svg, xs(j), m.t + ph + 21, fmtInt(c), { 'text-anchor': 'middle' }));
  T(svg, m.l + pw / 2, H - 9, 'LABELLED ROWS (CONTEXT)', Object.assign({ 'text-anchor': 'middle' }, LAB));
  T(svg, 0, 0, o.yTitle, Object.assign({ 'text-anchor': 'middle', transform: `translate(8 ${m.t + ph / 2}) rotate(-90)` }, LAB));
  const gO = S('g', { fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg), gH = S('g', { fill: 'none' }), byId = {};
  o.series.forEach(s => { byId[s.id] = s; if (s.id === o.ours) return; const d = pathD(s.values); if (d) S('path', { d, stroke: OTHER, 'stroke-width': 1, 'stroke-opacity': .85 }, gO); });
  svg.appendChild(gH);
  const os = byId[o.ours], gV = S('g', {}, svg);
  let lastJ = -1;
  if (os) {
    const p = S('path', { d: pathD(os.values), fill: 'none', stroke: GREEN, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gV);
    const dots = S('g', {}, gV);
    os.values.forEach((v, j) => { if (v == null) return; lastJ = j; S('circle', { cx: xs(j), cy: ys(v), r: 4, fill: GREEN, stroke: PAPER, 'stroke-width': 1.5 }, dots); });
    let endG = null;
    if (lastJ >= 0) { const x = xs(lastJ) + 10, y = ys(os.values[lastJ]); endG = S('g', {}, gV);
      S('line', { x1: x, x2: x + 11, y1: y, y2: y, stroke: GREEN, 'stroke-width': 2.4 }, endG);
      T(endG, x + 16, y + 4.5, os.name, { 'font-family': SANS, 'font-size': 13, 'font-weight': 600, fill: GREEN, stroke: PAPER, 'stroke-width': 4, 'paint-order': 'stroke' }); }
    if (o.anim) { fadeIn(gO, 500, 0); drawIn(p, 1000, 120); fadeIn(dots, 400, 700); if (endG) fadeIn(endG, 400, 1000); }
  }
  const tip = tipIn(box);
  function highlight(id, label) {
    gH.replaceChildren();
    if (!id || id === o.ours || !byId[id]) return;
    const s = byId[id], d = pathD(s.values); if (!d) return;
    S('path', { d, stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, gH);
    if (label) { let j = -1; s.values.forEach((v, k) => { if (v != null) j = k; });
      if (j >= 0) T(gH, xs(j) + 10, ys(s.values[j]) + (os && j === lastJ && Math.abs(ys(s.values[j]) - ys(os.values[lastJ])) < 14 ? 18 : 4), s.name, { 'font-family': SANS, 'font-size': 12.5, 'font-weight': 600, fill: INK, stroke: PAPER, 'stroke-width': 4, 'paint-order': 'stroke' }); }
  }
  const ov = S('rect', { x: m.l - 6, y: m.t, width: pw + 12, height: ph, fill: 'transparent' }, svg);
  ov.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, j = clamp(Math.round((px - m.l) / (pw / Math.max(1, n - 1))), 0, n - 1);
    let best = null, bd = 1e9;
    o.series.forEach(s => { const v = s.values[j]; if (v == null) return; const dd = Math.abs(ys(v) - py) - (s.id === o.ours ? 4 : 0); if (dd < bd) { bd = dd; best = s; } });
    if (!best) return;
    highlight(best.id, false);
    S('line', { x1: xs(j), x2: xs(j), y1: m.t, y2: m.t + ph, stroke: INK, 'stroke-opacity': .18 }, gH);
    S('circle', { cx: xs(j), cy: ys(best.values[j]), r: 4, fill: best.id === o.ours ? GREEN : INK, stroke: PAPER, 'stroke-width': 1.5 }, gH);
    tip.show(`<b>${esc(best.name)}</b><br>${fmtInt(C[j])} rows · ${o.fmt(best.values[j])}`, xs(j), ys(best.values[j]));
    if (o.onHover) o.onHover(best.id);
  });
  ov.addEventListener('pointerleave', () => { highlight(null); tip.hide(); if (o.onHover) o.onHover(null); });
  return { highlight };
}

// One row per model, best first: its value with the 95% interval where the source gives one.
function forest(box, o) {
  box.querySelectorAll('svg,.bx-tip,.bx-loading').forEach(n => n.remove());
  const rows = o.rows, W = Math.max(280, Math.floor(box.clientWidth)), narrow = W < 520;
  if (!rows.length) { box.append(el('p', { class: 'bx-loading' }, 'No results here.')); return { highlight() {} }; }
  const nameW = narrow ? 124 : 170, x0 = nameW + (narrow ? 14 : 20), x1 = W - (narrow ? 50 : 60), top = 30, rh = 21, H = top + rows.length * rh + 30;
  const lo0 = Math.min(...rows.map(r => r.lo), o.ref ?? Infinity), hi0 = Math.max(...rows.map(r => r.hi), o.ref ?? -Infinity), step = niceStep(hi0 - lo0, narrow ? 3 : 5);
  const lo = Math.floor(lo0 / step + 1e-9) * step, hi = Math.ceil(hi0 / step - 1e-9) * step;
  const xs = v => x0 + (v - lo) / (hi - lo || 1) * (x1 - x0);
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, box);
  const gB = S('g', {}, svg), hover = S('rect', { x: 0, y: 0, width: W, height: rh, fill: INK, 'fill-opacity': .045, visibility: 'hidden' }, svg);
  for (let k = 0; lo + k * step <= hi + 1e-9 && k < 40; k++) {
    const v = lo + k * step, x = xs(v); S('line', { x1: x, x2: x, y1: top - 6, y2: top + rows.length * rh + 4, stroke: '#e6e4df' }, svg);
    T(svg, x, H - 9, (o.fmtTick || fmtTick)(v, step), { 'text-anchor': 'middle', 'font-size': 10.5 });
  }
  if (o.ref != null) S('line', { x1: xs(o.ref), x2: xs(o.ref), y1: top - 6, y2: top + rows.length * rh + 4, stroke: MID, 'stroke-dasharray': '3 3' }, svg);
  T(svg, x0 - 8, 14, o.header, { 'font-family': SANS, 'font-size': 11.5, 'font-weight': 600, fill: INK });
  const ys = i => top + i * rh + rh / 2, rowEls = {};
  rows.forEach((r, i) => {
    const y = ys(i), g = S('g', {}, svg);
    if (r.ours) S('rect', { x: 0, y: y - rh / 2, width: W, height: rh, fill: GREEN, 'fill-opacity': .09 }, gB);
    T(g, nameW, y + 4.5, fitText(r.name, 13, r.ours ? 600 : 400, nameW - 4), { 'text-anchor': 'end', 'font-family': SANS, 'font-size': 13, fill: r.ours ? GREEN : INK, 'font-weight': r.ours ? 600 : 400 });
    if (r.hi > r.lo) S('line', { x1: xs(r.lo), x2: xs(r.hi), y1: y, y2: y, stroke: r.ours ? GREEN : '#9d9991', 'stroke-width': r.ours ? 1.8 : 1 }, g);
    if (r.marks) r.marks.forEach(v => { if (v != null) S('circle', { cx: xs(v), cy: y, r: 2.7, fill: PAPER, stroke: r.ours ? GREEN : '#8f8b84', 'stroke-width': 1.1 }, g); });
    S('circle', { cx: xs(r.mean), cy: y, r: r.ours ? 4.8 : 4.2, fill: r.ours ? GREEN : '#b5b1aa', stroke: r.ours ? GREEN : '#8f8b84', 'stroke-width': 1 }, g);
    T(g, Math.max(xs(r.hi), xs(r.mean) + 5) + 7, y + 4, o.fmt(r.mean), { fill: r.ours ? GREEN : MID, 'font-weight': r.ours ? 600 : 400 });
    rowEls[r.id] = i;
    if (o.anim) fadeIn(g, 380, Math.min(i, 30) * 14);
  });
  const tip = tipIn(box);
  const hit = S('rect', { x: 0, y: top, width: W, height: rows.length * rh, fill: 'transparent' }, svg);
  const setRow = i => { if (i == null) { hover.setAttribute('visibility', 'hidden'); return; } hover.setAttribute('y', ys(i) - rh / 2); hover.setAttribute('visibility', 'visible'); };
  hit.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), i = clamp(Math.floor((e.clientY - r.top - top) / rh), 0, rows.length - 1), row = rows[i];
    setRow(i);
    tip.show(o.tip ? o.tip(row) : `<b>${esc(row.name)}</b><br>${o.fmt(row.mean)}${row.hi > row.lo ? ` · 95% ${o.fmt(row.lo)} to ${o.fmt(row.hi)}` : ''}`, Math.max(xs(row.hi), xs(row.mean)) + 56, ys(i), xs(row.lo) - 12);
    if (o.onHover) o.onHover(row.id);
  });
  hit.addEventListener('pointerleave', () => { setRow(null); tip.hide(); if (o.onHover) o.onHover(null); });
  return { highlight(id) { setRow(id != null && id in rowEls ? rowEls[id] : null); } };
}

// One column per benchmark, one dot per system; ours in green. Hovering a dot shows that system on every benchmark.
function stripChart(box, o) {
  box.querySelectorAll('svg,.bx-tip').forEach(n => n.remove());
  const W = Math.max(260, Math.floor(box.clientWidth)), narrow = W < 480, H = o.height, n = o.cols.length, ours = o.series.find(s => s.id === o.ours);
  const m = { l: narrow ? 58 : 64, r: narrow || !ours ? 14 : Math.max(20, 14 + ours.name.length * 7.4), t: narrow ? 24 : 12, b: 58 }, pw = W - m.l - m.r, ph = H - m.t - m.b, cw = pw / n;
  const all = o.series.flatMap(s => s.values).filter(v => v != null);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .08 || .05; lo -= pad; hi += pad;
  const step = niceStep(hi - lo, narrow ? 3 : 4), tick = o.fmtTick || fmtTick;
  const cx = j => m.l + (j + .5) * cw, ys = v => m.t + ph - (v - lo) / (hi - lo) * ph;
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, box);
  if (o.mark != null) S('rect', { x: cx(o.mark) - cw / 2 + 6, y: m.t, width: cw - 12, height: ph, rx: 8, fill: INK, 'fill-opacity': .035 }, svg);
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9; k++) {
    const v = k * step, y = ys(v); S('line', { x1: m.l, x2: m.l + pw, y1: y, y2: y, stroke: GRID }, svg);
    T(svg, m.l - 12, y + 4, tick(v, step), { 'text-anchor': 'end' });
  }
  S('line', { x1: m.l, x2: m.l + pw, y1: m.t + ph + .5, y2: m.t + ph + .5, stroke: AXIS }, svg);
  o.cols.forEach((c, j) => T(svg, cx(j), m.t + ph + 21, narrow ? (c.short || c.label) : c.label,
    { 'text-anchor': 'middle', 'font-family': SANS, 'font-size': narrow ? 11 : 12, fill: j === o.mark ? INK : MID, 'font-weight': j === o.mark ? 600 : 400 }));
  T(svg, m.l + pw / 2, H - 9, 'BENCHMARK', Object.assign({ 'text-anchor': 'middle' }, LAB));
  T(svg, 0, 0, o.yTitle, Object.assign({ 'text-anchor': 'middle', transform: `translate(8 ${m.t + ph / 2}) rotate(-90)` }, LAB));
  // nudge dots sideways so systems with equal scores stay visible; ours keeps the centre
  const pos = {};
  o.cols.forEach((c, j) => {
    const placed = [];
    o.series.filter(s => s.values[j] != null).sort((a, b) => (a === ours ? -1 : b === ours ? 1 : a.values[j] - b.values[j])).forEach(s => {
      const y = ys(s.values[j]); let dx = 0;
      for (const off of [0, -9, 9, -18, 18, -27, 27, -36, 36]) { dx = off; if (placed.every(p => Math.hypot(p.dx - off, p.y - y) >= 8.6)) break; }
      placed.push({ dx, y }); (pos[s.id] = pos[s.id] || [])[j] = { x: cx(j) + dx, y, v: s.values[j], j };
    });
  });
  const gO = S('g', {}, svg);
  o.series.forEach(s => { if (s === ours || !pos[s.id]) return; pos[s.id].forEach(p => { if (p) S('circle', { cx: p.x, cy: p.y, r: 4, fill: '#b5b1aa', stroke: '#8f8b84', 'stroke-width': 1 }, gO); }); });
  const gH = S('g', {}, svg), gV = S('g', {}, svg);
  if (ours && pos[ours.id]) {
    let last = null;
    pos[ours.id].forEach(p => { if (!p) return; last = p; S('circle', { cx: p.x, cy: p.y, r: 5.5, fill: GREEN, stroke: PAPER, 'stroke-width': 1.5 }, gV); });
    if (last) {
      const lab = { 'font-family': SANS, 'font-size': 13, 'font-weight': 600, fill: GREEN, stroke: PAPER, 'stroke-width': 4, 'paint-order': 'stroke' };
      if (narrow) T(gV, last.x, last.y - 12, ours.name, Object.assign({ 'text-anchor': 'middle' }, lab));
      else { const lx = cx(last.j) + Math.min(42, cw / 2 - 4);
        S('line', { x1: last.x + 7, x2: lx - 4, y1: last.y, y2: last.y, stroke: GREEN, 'stroke-width': 1.4 }, gV);
        T(gV, lx, last.y + 4.5, ours.name, lab); }
    }
  }
  if (o.anim) { fadeIn(gO, 450, 0); fadeIn(gV, 450, 250); }
  function highlight(id, label) {
    gH.replaceChildren();
    if (!id || !pos[id] || (ours && id === ours.id)) return;
    const pts = pos[id].filter(Boolean);
    if (pts.length > 1) S('path', { d: pts.map((p, k) => (k ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(''), fill: 'none', stroke: INK, 'stroke-opacity': .35, 'stroke-dasharray': '2 3' }, gH);
    pts.forEach(p => S('circle', { cx: p.x, cy: p.y, r: 4.6, fill: INK, stroke: PAPER, 'stroke-width': 1.4 }, gH));
    if (label) { const p = pts.find(q => q.j === o.mark) || pts[pts.length - 1];
      T(gH, p.x + 10, p.y - 8, o.series.find(s => s.id === id).name, { 'font-family': SANS, 'font-size': 12.5, 'font-weight': 600, fill: INK, stroke: PAPER, 'stroke-width': 4, 'paint-order': 'stroke' }); }
  }
  const tip = tipIn(box), flat = Object.entries(pos).flatMap(([id, ps]) => ps.filter(Boolean).map(p => ({ id, p })));
  const ov = S('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent' }, svg);
  ov.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = null, bd = 22; flat.forEach(f => { const d = Math.hypot(f.p.x - px, f.p.y - py) - (ours && f.id === ours.id ? 3 : 0); if (d < bd) { bd = d; best = f; } });
    if (!best) { highlight(null); tip.hide(); if (o.onHover) o.onHover(null); return; }
    highlight(best.id, false);
    const s = o.series.find(x => x.id === best.id);
    tip.show(`<b>${esc(s.name)}</b><br>${esc(o.cols[best.p.j].label)} · ${o.fmt(best.p.v)}`, best.p.x, best.p.y);
    if (o.onHover) o.onHover(best.id);
  });
  ov.addEventListener('pointerleave', () => { highlight(null); tip.hide(); if (o.onHover) o.onHover(null); });
  return { highlight };
}

// Model size (log) against a score, one dot per system, ours large and green, with the step frontier of the others:
// the best score any other system reaches at or below a given size. Ported from anvayah/benchmarks/charts/
// size_pareto.js (itself a port of the site's compute scatter, fx/bench-fig1.js), drawn at the box's width with hover.
function pareto(box, o) {
  box.querySelectorAll('svg,.bx-tip').forEach(n => n.remove());
  const W = Math.max(260, Math.floor(box.clientWidth)), H = o.height, narrow = W < 460;
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, box);
  const bbox = (node, pad = 3) => { const b = node.getBBox(); return { x: b.x - pad, y: b.y - pad, w: b.width + 2 * pad, h: b.height + 2 * pad }; };
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const X0 = narrow ? 52 : 62, Y0 = 8, X1 = W - 10, Y1 = H - 50;
  const M = o.models.map(m => ({ ...m })), V = M.find(m => m.ours), rel = M.filter(m => !m.ours);
  // scales: x log (a quarter decade of room each side), y linear padded by 12% of its span
  const hs = M.map(m => Math.log10(m.x)), LH0 = Math.min(...hs) - .25, LH1 = Math.max(...hs) + .25;
  const yv = M.map(m => m.y), lo = Math.min(...yv), hi = Math.max(...yv), span = hi - lo || .01, P0 = lo - .12 * span, P1 = hi + .12 * span;
  const xs = v => X0 + (Math.log10(v) - LH0) / (LH1 - LH0) * (X1 - X0), ys = v => Y1 - (v - P0) / (P1 - P0) * (Y1 - Y0);
  const step = niceStep(P1 - P0, Math.max(3, Math.min(6, Math.floor((Y1 - Y0) / 46))));
  for (let k = Math.ceil(P0 / step - 1e-9); k * step <= P1 + 1e-9; k++) {
    const v = k * step, y = ys(v); S('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: GRID }, svg);
    T(svg, X0 - 10, y + 4, o.fmtTick(v, step), { 'text-anchor': 'end' });
  }
  let lastR = -1e9;
  [[1e6, '1M'], [3e6, '3M'], [1e7, '10M'], [3e7, '30M'], [1e8, '100M'], [3e8, '300M'], [1e9, '1B'], [3e9, '3B'], [1e10, '10B']]
    .filter(([v]) => Math.log10(v) >= LH0 && Math.log10(v) <= LH1).forEach(([v, l]) => {
      const x = xs(v); S('line', { x1: x, x2: x, y1: Y1, y2: Y1 + 4, stroke: AXIS }, svg);
      const t = T(svg, x, Y1 + 19, l, { 'text-anchor': 'middle' }), w = t.getComputedTextLength();
      if (x - w / 2 < lastR + 8 || x + w / 2 > W - 2) t.remove(); else lastR = x + w / 2;
    });
  S('path', { d: `M${X0} ${Y0}V${Y1}H${X1}`, stroke: AXIS, fill: 'none' }, svg);
  T(svg, (X0 + X1) / 2, H - 9, 'PARAMETERS (LOG SCALE)', Object.assign({ 'text-anchor': 'middle' }, LAB));
  T(svg, 0, 0, o.yTitle, Object.assign({ 'text-anchor': 'middle', transform: `translate(8 ${(Y0 + Y1) / 2}) rotate(-90)` }, LAB));

  // frontier of the other systems (ties in size: the higher score first)
  const fr = []; let topY = -Infinity;
  rel.slice().sort((a, b) => a.x - b.x || b.y - a.y).forEach(m => { if (m.y > topY) { fr.push(m); topY = m.y; } });
  const gF = S('g', {}, svg);
  if (fr.length) {
    let d = `M${xs(fr[0].x).toFixed(1)} ${ys(fr[0].y).toFixed(1)}`;
    for (let k = 1; k < fr.length; k++) d += `H${xs(fr[k].x).toFixed(1)}V${ys(fr[k].y).toFixed(1)}`;
    d += `H${X1}`;
    S('path', { d: d + `V${Y1}H${xs(fr[0].x).toFixed(1)}Z`, fill: INK, 'fill-opacity': .045 }, gF);
    S('path', { d, fill: 'none', stroke: '#8f8b84', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, gF);
  }

  // dots: the others ringed, ours filled with a soft halo
  const R = narrow ? 4.6 : 5.4, RV = narrow ? 6.4 : 7.6, layer = S('g', {}, svg), notes = S('g', {}, svg), labels = S('g', {}, svg);
  const order = [...M].sort((a, b) => (a.ours ? 1 : 0) - (b.ours ? 1 : 0));
  order.forEach(m => {
    m.px = xs(m.x); m.py = ys(m.y); m.r = m.ours ? RV : R;
    if (m.ours) S('circle', { cx: m.px, cy: m.py, r: m.r * 2.1, fill: '#cfdcd0', 'fill-opacity': .8 }, layer);
    S('circle', { cx: m.px, cy: m.py, r: m.r, fill: m.ours ? GREEN : '#fbfaf8', stroke: m.ours ? GREEN : INK, 'stroke-width': m.ours ? 0 : 1.3 }, layer);
  });
  const placed = [], dotBox = m => ({ x: m.px - m.r - 2, y: m.py - m.r - 2, w: 2 * m.r + 4, h: 2 * m.r + 4 });
  const out = bb => bb.x < X0 + 2 || bb.x + bb.w > X1 - 2 || bb.y < Y0 - 2 || bb.y + bb.h > Y1 - 2;
  const halo = { stroke: PAPER, 'stroke-width': 4, 'paint-order': 'stroke' };

  // ours: dotted lines to both axes, its name beside the dot (right if clear of the other dots, else above, else left)
  if (V) {
    const HR = V.r * 2.1;
    S('line', { x1: V.px, y1: V.py + V.r, x2: V.px, y2: Y1, stroke: GREEN, 'stroke-dasharray': '2 3' }, notes);
    S('line', { x1: V.px - HR, y1: V.py, x2: X0, y2: V.py, stroke: GREEN, 'stroke-dasharray': '2 3' }, notes);
    const big = { 'font-family': SANS, 'font-size': narrow ? 15 : 17, 'font-weight': 700, fill: GREEN, ...halo, 'stroke-width': 5 };
    const okName = t => { const b = bbox(t); return b.x + b.w <= X1 - 4 && b.x >= X0 + 2 && b.y >= Y0 && !rel.some(m => hit(dotBox(m), b)); };
    // right of the dot, above it, above and to the right, below it, left of it: the first that is clear, else the right
    const spots = [[V.px + HR + 5, V.py + 5.5, 'start'], [V.px, V.py - HR - 5, 'middle'], [V.px - 4, V.py - HR - 5, 'start'],
      [V.px, V.py + HR + 16, 'middle'], [V.px - 4, V.py + HR + 16, 'start'], [V.px - HR - 5, V.py + 5.5, 'end']];
    let name = null;
    for (const [x, y, anchor] of spots) { name = T(notes, x, y, V.name, { ...big, 'text-anchor': anchor }); if (okName(name)) break; name.remove(); name = null; }
    if (!name) name = T(notes, spots[0][0], spots[0][1], V.name, { ...big, 'text-anchor': 'start' });
    placed.push(bbox(name), { x: V.px - HR, y: V.py - HR, w: 2 * HR, h: 2 * HR });
    placed.push({ x: V.px - 2, y: V.py, w: 4, h: Y1 - V.py, line: 1 }, { x: X0, y: V.py - 2, w: V.px - X0, h: 4, line: 1 });
  }
  fr.forEach((m, k) => {
    const x = xs(m.x), y = ys(m.y), xn = k + 1 < fr.length ? xs(fr[k + 1].x) : X1;
    placed.push({ x, y: y - 3, w: xn - x, h: 6, line: 1 });
    if (k + 1 < fr.length) { const y2 = ys(fr[k + 1].y); placed.push({ x: xn - 3, y: y2, w: 6, h: Math.abs(y - y2), line: 1 }); }
  });

  // labels of the others: the nearest free side first, then further off with a thin leader line
  const lf = narrow ? 11.5 : 12.5, lh = Math.round(lf * 1.2), reach = Math.max(56, Math.min(W, H) * .16);
  const items = order.filter(m => !m.ours).sort((a, b) => b.y - a.y).map(m => {
    const lab = T(labels, 0, 0, m.name, { 'font-family': SANS, 'font-size': lf, 'font-weight': 500, fill: '#3e3c38', ...halo });
    const w = lab.getComputedTextLength() + 6, h = lh + 5, r = m.r;
    const at = { BR: [m.px + r + 3, m.py + 3, 'start'], R: [m.px + r + 5, m.py - h / 2, 'start'], TR: [m.px + r + 3, m.py - 3 - h, 'start'],
      BL: [m.px - r - 3 - w, m.py + 3, 'end'], L: [m.px - r - 5 - w, m.py - h / 2, 'end'], TL: [m.px - r - 3 - w, m.py - 3 - h, 'end'],
      B: [m.px - w / 2, m.py + r + 3, 'middle'], A: [m.px - w / 2, m.py - r - 3 - h, 'middle'] };
    // of two dots stacked on each other, the upper one's label goes above it and the lower one's below
    const nb = M.filter(q => q !== m && Math.abs(q.px - m.px) < 2.5 * m.r && Math.abs(q.py - m.py) < 6 * m.r);
    const below = nb.some(q => q.py > m.py), above = nb.some(q => q.py < m.py);
    const pref = below && !above ? ['TR', 'TL', 'R', 'L', 'A', 'BR', 'BL', 'B'] : ['R', 'BR', 'TR', 'L', 'BL', 'TL', 'B', 'A'];
    const near = pref.map(k => [...at[k], 0]);
    const gapTo = ([x, y]) => Math.hypot(Math.max(x - m.px, 0, m.px - x - w), Math.max(y - m.py, 0, m.py - y - h));
    const far = [];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const c = [m.px - w / 2 + i * w * .2, m.py - h / 2 + j * lh * .5, 'middle', 1], dist = gapTo(c);
      if (dist > r + 6 && dist < reach) { c[2] = c[0] > m.px ? 'start' : c[0] + w < m.px ? 'end' : 'middle'; c[3] = dist; far.push(c); }
    }
    far.sort((a, b) => a[3] - b[3]);
    return { m, lab, w, h, near, far };
  });
  const boxOf = (it, [x, y]) => ({ x, y, w: it.w, h: it.h });
  const ends = (it, c) => { const bb = boxOf(it, c), m = it.m, qx = Math.max(bb.x, Math.min(m.px, bb.x + bb.w)), qy = Math.max(bb.y, Math.min(m.py, bb.y + bb.h)); return [qx, qy, Math.hypot(qx - m.px, qy - m.py) || 1]; };
  const along = (it, c, st, f) => { const [qx, qy, dd] = ends(it, c), m = it.m; for (let s = m.r + 3; s < dd - 2; s += st) if (f(m.px + (qx - m.px) / dd * s, m.py + (qy - m.py) / dd * s)) return true; return false; };
  function layout(seq) {
    const P = placed.slice(), res = new Map(), failed = [];
    const freeIn = (bb, self) => !P.some(p => hit(p, bb)) && !M.some(q => q !== self && hit(dotBox(q), bb)) && !out(bb);
    const costIn = (bb, self) => P.reduce((s, p) => s + over(p, bb), 0) + M.filter(q => q !== self).reduce((s, q) => s + 4 * over(dotBox(q), bb), 0) + (out(bb) ? 1e5 : 0);
    for (const it of seq) {
      const m = it.m;
      const clear = c => !along(it, c, 3, (x, y) => { const p = { x: x - 1, y: y - 1, w: 2, h: 2 }; return P.some(b => !b.line && hit(b, p)) || M.some(q => q !== m && hit(dotBox(q), p)); });
      let pick = it.near.find(c => freeIn(boxOf(it, c), m)) || it.far.find(c => freeIn(boxOf(it, c), m) && clear(c));
      if (!pick) { failed.push(it); pick = it.near.reduce((b, c) => costIn(boxOf(it, c), m) < costIn(boxOf(it, b), m) ? c : b); }
      P.push(boxOf(it, pick));
      if (pick[3]) along(it, pick, 5, (x, y) => { P.push({ x: x - 2, y: y - 2, w: 4, h: 4 }); return false; });
      res.set(it, pick);
    }
    return { res, failed };
  }
  let seq = items, best = layout(seq);
  for (let t = 0; t < 8 && best.failed.length; t++) {
    seq = [...best.failed, ...seq.filter(it => !best.failed.includes(it))];
    const r = layout(seq); if (r.failed.length < best.failed.length) best = r;
  }
  items.forEach(it => {
    const pick = best.res.get(it), [bx, by, anchor, off] = pick, m = it.m, tx = anchor === 'start' ? bx + 3 : anchor === 'end' ? bx + it.w - 3 : bx + it.w / 2;
    it.lab.setAttribute('text-anchor', anchor); it.lab.setAttribute('x', tx); it.lab.setAttribute('y', by + lf + 1.5);
    if (off) { const [qx, qy, dd] = ends(it, pick); labels.insertBefore(S('line', { x1: m.px + (qx - m.px) / dd * (m.r + 2), y1: m.py + (qy - m.py) / dd * (m.r + 2), x2: qx, y2: qy, stroke: MID, 'stroke-width': .8 }), it.lab); }
  });
  if (o.anim) { fadeIn(gF, 450, 0); fadeIn(layer, 450, 120); fadeIn(labels, 400, 300); fadeIn(notes, 400, 300); }

  // hover: the nearest dot
  const tip = tipIn(box), ring = S('circle', { r: 0, fill: 'none', stroke: INK, 'stroke-width': 1.2, visibility: 'hidden' }, svg);
  const ov = S('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'transparent' }, svg);
  ov.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let pick = null, bd = 22; M.forEach(m => { const d = Math.hypot(m.px - px, m.py - py) - (m.ours ? 3 : 0); if (d < bd) { bd = d; pick = m; } });
    if (!pick) { tip.hide(); ring.setAttribute('visibility', 'hidden'); return; }
    ring.setAttribute('cx', pick.px); ring.setAttribute('cy', pick.py); ring.setAttribute('r', pick.r + 3.5); ring.setAttribute('visibility', 'visible');
    tip.show(`<b>${esc(pick.name)}</b><br>${esc(pick.by)} · ${fmtParams(pick.x)} parameters<br>${esc(o.yLabel)} ${o.fmt(pick.y)}`, pick.px, pick.py - pick.r);
  });
  ov.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
}

// Stated confidence (or a nominal level) against what actually happened.
function reliability(box, o) {
  box.querySelectorAll('svg,.bx-tip').forEach(n => n.remove());
  const W = Math.min(Math.max(260, Math.floor(box.clientWidth)), 560), m = { l: 58, r: 16, t: 10, b: 56 }, pw = W - m.l - m.r, H = pw + m.t + m.b;
  const xs = v => m.l + v * pw, ys = v => m.t + pw - v * pw;
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.aria }, box);
  for (let k = 0; k <= 5; k++) { const v = k / 5;
    S('line', { x1: xs(v), x2: xs(v), y1: m.t, y2: m.t + pw, stroke: GRID }, svg); S('line', { x1: m.l, x2: m.l + pw, y1: ys(v), y2: ys(v), stroke: GRID }, svg);
    T(svg, xs(v), m.t + pw + 20, `${k * 20}%`, { 'text-anchor': 'middle', 'font-size': 10.5 }); T(svg, m.l - 10, ys(v) + 4, `${k * 20}%`, { 'text-anchor': 'end', 'font-size': 10.5 }); }
  S('path', { d: `M${m.l} ${m.t}V${m.t + pw}H${m.l + pw}`, fill: 'none', stroke: AXIS }, svg);
  S('line', { x1: xs(0), y1: ys(0), x2: xs(1), y2: ys(1), stroke: MID, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, svg);
  T(svg, m.l + pw / 2, H - 9, o.x, Object.assign({ 'text-anchor': 'middle' }, LAB));
  T(svg, 0, 0, o.y, Object.assign({ 'text-anchor': 'middle', transform: `translate(12 ${m.t + pw / 2}) rotate(-90)` }, LAB));
  const pts = [];
  o.curves.forEach((c, k) => { if (!c.pts || !c.pts.length) return;
    const g = S('g', {}, svg), p = S('path', { d: c.pts.map(([x, y], j) => (j ? 'L' : 'M') + xs(x).toFixed(1) + ' ' + ys(y).toFixed(1)).join(''), fill: 'none', stroke: c.color, 'stroke-width': c.ours ? 2.4 : 1.6, 'stroke-linejoin': 'round' }, g);
    c.pts.forEach(([x, y]) => { S('circle', { cx: xs(x), cy: ys(y), r: c.ours ? 3.6 : 3, fill: c.color, stroke: PAPER, 'stroke-width': 1.2 }, g); pts.push({ c, x, y }); });
    if (o.anim) { drawIn(p, 900, 80 * k); fadeIn(g, 300, 80 * k); } });
  const tip = tipIn(box), ring = S('circle', { r: 6.5, fill: 'none', stroke: INK, 'stroke-width': 1.2, cx: 0, cy: 0, visibility: 'hidden' }, svg);
  const ov = S('rect', { x: m.l, y: m.t, width: pw, height: pw, fill: 'transparent' }, svg);
  const pc = v => +(v * 100).toFixed(1) + '%';
  ov.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = null, bd = 18; pts.forEach(p => { const d = Math.hypot(xs(p.x) - px, ys(p.y) - py); if (d < bd) { bd = d; best = p; } });
    if (!best) { tip.hide(); ring.setAttribute('visibility', 'hidden'); return; }
    ring.setAttribute('cx', xs(best.x)); ring.setAttribute('cy', ys(best.y)); ring.setAttribute('visibility', 'visible');
    tip.show(`<b>${esc(best.c.name)}</b><br>${o.xs} ${pc(best.x)} · ${o.ys} ${pc(best.y)}`, xs(best.x), ys(best.y)); });
  ov.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
}

// Sortable table; the sorted column reads best first. o.key: a value's sort key, smaller is better.
function dataTable(box, o) {
  box.replaceChildren();
  const si = o.sortIdx, K = o.key;
  const rows = [...o.rows].sort((a, b) => { const x = a.vals[si], y = b.vals[si]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return K(x) - K(y); });
  const stat = o.cols.map((_, j) => { const v = o.rows.map(r => r.vals[j]).filter(x => x != null).map(K); return v.length ? { best: Math.min(...v), worst: Math.max(...v) } : null; });
  const tbl = el('table', { class: 'bt' + (o.cols.length < 7 ? ' narrow' : '') }), thead = el('thead'), tb = el('tbody');
  if (o.group) thead.append(el('tr', { class: 'grp' }, el('th', { colspan: 2 }), el('th', { colspan: o.cols.length - (o.extra || 0) }, o.group), o.extra ? el('th', { colspan: o.extra }) : null));
  const hr = el('tr', {}, el('th', { class: 'l', scope: 'col' }, '#'), el('th', { class: 'l', scope: 'col' }, o.nameHead || 'Model'));
  o.cols.forEach((c, j) => { const on = j === si;
    const b = el('button', { type: 'button', 'aria-label': `Sort by ${c}` }, c, on ? ' ↓' : '');
    b.addEventListener('click', () => o.onSort(j));
    hr.append(el('th', { scope: 'col', class: [on ? 'on' : '', j === o.emph ? 'emph' : ''].join(' ').trim() || null, 'aria-sort': on ? (o.dir || 'other') : null }, b)); });
  thead.append(hr);
  rows.forEach((r, k) => {
    const tr = el('tr', { class: r.ours ? 'ours' : null }, el('td', { class: 'rk l' }, String(k + 1)), el('td', { class: 'nm l' }, r.name));
    o.cols.forEach((_, j) => { const v = r.vals[j], td = el('td', { class: j === o.emph ? 'emph' : null });
      if (v == null) { td.textContent = '—'; td.classList.add('na'); }
      else { const st = stat[j], kv = K(v), isBest = kv === st.best, txt = o.fmt(v);
        if (o.heat) { const f = st.worst === st.best ? 1 : (st.worst - kv) / (st.worst - st.best), a = isBest ? 1 : .015 + .16 * f * f;
          td.append(el('span', { class: 'heat' + (isBest ? ' best' : ''), style: `background:rgba(${r.ours ? '46,92,54' : '20,20,20'},${a.toFixed(3)})` }, txt)); }
        else { td.append(isBest ? el('span', { class: 'chip' }, txt) : txt); if (o.cis && r.cis[j] != null) td.append(el('span', { class: 'ci' }, '±' + o.fmt(r.cis[j]))); } }
      tr.append(td); });
    tb.append(tr);
  });
  tbl.append(thead, tb); box.append(tbl);
  if (o.anim && !still()) [...tb.rows].slice(0, 24).forEach((tr, i) => fadeIn(tr, 300, i * 12));
}
const sortDir = M => M.target != null ? 'other' : M.hi ? 'descending' : 'ascending';

/* ---------------------------------------------------------------- page */
// One product's view: its pages, a control row per page, and the slides. valli and Anvayah both use it.
function makeView(ctrlHost, cfg) {
  const V = { page: -1 }, draws = cfg.pages.map(() => []);
  const slides = V.nodes = cfg.pages.map((p, i) => el('div', { class: 'bx-slide', 'data-p': i, role: 'tabpanel', 'aria-label': p, hidden: true }));
  const focusKey = () => { const a = document.activeElement, f = a && a.closest && a.closest('[data-fk]'); return f ? f.dataset.fk : null; };
  const refocus = (root, fk) => { if (!fk) return; const n = root.querySelector(`[data-fk="${fk}"] [aria-pressed="true"]`) || root.querySelector(`[data-fk="${fk}"] button`); if (n) n.focus({ preventScroll: true }); };
  V.focusKey = focusKey; V.refocus = refocus;
  V.controls = () => {
    const fk = focusKey(), row = el('div', { class: 'bx-ctrls', role: 'group', 'aria-label': cfg.pages[V.page] + ' options' }, cfg.controls(V.page));
    ctrlHost.replaceChildren(row); refocus(ctrlHost, fk); return row;
  };
  // add(draw) runs a chart's draw now and again whenever the width changes
  V.render = (i, anim) => { const s = slides[i], fk = focusKey(); s.replaceChildren(); draws[i] = [];
    cfg.slide(i, s, anim, (f, now = true) => { draws[i].push(f); if (now) f(anim); }); refocus(s, fk); };
  V.update = () => { V.controls(); V.render(V.page, true); if (cfg.onUpdate) cfg.onUpdate(); };
  // a page change swaps the slide and its selections in place; nothing slides sideways
  V.show = (i, fade = false, force = false) => {
    i = clamp(i | 0, 0, slides.length - 1); if (i === V.page && !force) return; V.page = i;
    if (openDD) openDD.close(false);
    const row = V.controls();
    slides.forEach((s, k) => { s.hidden = k !== i; });
    V.render(i, true);
    if (fade && !still()) { slides[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' }); row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); }
  };
  V.redraw = () => { if (V.page >= 0) draws[V.page].forEach(f => f(false)); };
  return V;
}
const viewToggle = (st, V) => ctl('View', segmented([{ v: 'graph', l: 'Graph', icon: IC.graph }, { v: 'table', l: 'Table', icon: IC.table }], st.view, v => { st.view = v; V.update(); }, 'View'), 'view');
const metricOptions = list => list.map(x => ({ v: x.k, l: `${x.l} (${betterText(x)})` }));

/* ---- valli: Leaderboard · Accuracy · Calibration (B: ../benchdata.ts's BenchData) */
function valliView(ctrlHost, B, onUpdate) {
  const C = B.ms, OURS = B.ours, nameOf = id => (B.models[id] || { name: id }).name;
  const BENCHES = [{ key: 'tabarena', label: 'TabArena' }, { key: 'scientific', label: 'Scientific' }, { key: 'business', label: 'Business' }];
  // one metric on one benchmark and task, every model the team ran: model -> [{v, lo, hi} | null per context]
  const memo = new Map();
  const series = (scope, task, metric) => {
    const k = [scope, task, metric].join('|'); if (memo.has(k)) return memo.get(k);
    const by = new Map(), nTables = C.map(() => null);
    C.forEach((m, j) => { const c = B.cell(m, scope, task, 'all', metric); if (!c) return; nTables[j] = c.nTables;
      for (const r of c.rows) { if (!by.has(r.model)) by.set(r.model, C.map(() => null)); by.get(r.model)[j] = r; } });
    const res = { by, nTables }; memo.set(k, res); return res;
  };
  const st = { view: 'graph', bench: 'tabarena', lbTask: 'both', lbMetric: 'elo', task: 'cls', ctx: Math.max(0, C.indexOf(32)),
    acc: { cls: 'auc', reg: 'rmse_n' }, cal: { cls: 'ece', reg: 'cal_err' }, picks: { cls: [], reg: [] }, sort: [null, null, null] };
  let V = null, CAL = null, calLoad = null;

  const cfg = {
    pages: VALLI_PAGES, onUpdate,
    controls(p) {
      const out = [viewToggle(st, V), ctl('Benchmark', dropdown({ options: BENCHES.map(b => ({ v: b.key, l: b.label })), value: st.bench, aria: 'Benchmark', onChange: v => { st.bench = v; V.update(); } }), 'bench')];
      if (p === 0) {
        out.push(ctl('Task', dropdown({ options: [{ v: 'both', l: 'Both tasks' }, { v: 'cls', l: 'Classification' }, { v: 'reg', l: 'Regression' }], value: st.lbTask, aria: 'Task', onChange: v => { st.lbTask = v; V.update(); } }), 'task'));
        out.push(ctl('Show in cells', dropdown({ options: LB_METRICS.map(x => ({ v: x.k, l: x.l })), value: st.lbMetric, aria: 'Show in cells', onChange: v => { st.lbMetric = v; st.sort[0] = null; V.update(); } }), 'cells'));
      } else {
        out.push(ctl('Task', dropdown({ options: [{ v: 'cls', l: 'Classification' }, { v: 'reg', l: 'Regression' }], value: st.task, aria: 'Task', onChange: v => { st.task = v; st.sort[1] = st.sort[2] = null; V.update(); } }), 'task'));
        out.push(ctl('Labelled rows (context)', dropdown({ options: C.map((c, i) => ({ v: i, l: fmtInt(c) })), value: st.ctx, aria: 'Labelled rows', onChange: v => { st.ctx = v; st.sort[1] = st.sort[2] = null; V.update(); } }), 'ctx'));
      }
      return out;
    },
    slide(i, s, anim, add) { if (i === 0) leader(s, add); else metricSlide(s, i === 1 ? 'acc' : 'cal', anim, add); },
  };

  function leader(s, add) {
    const M = LB_METRICS.find(x => x.k === st.lbMetric) || LB_METRICS[0], data = series(st.bench, TASKK[st.lbTask], M.k), fmt = v => fmtVal(v, M.d);
    const ids = [...data.by.keys()], vals = id => data.by.get(id).map(x => (x ? x.v : null));
    s.append(el('h3', { class: 'bx-title' }, `${M.l} by context`));
    if (st.view === 'graph') {
      s.append(legend([['v', nameOf(OURS)], ['o', 'every other model in the field']]));
      const box = el('div', { class: 'bx-chart' }); s.append(box);
      const sr = ids.map(id => ({ id, name: nameOf(id), values: vals(id) }));
      add(a => lineChart(box, { contexts: C, series: sr, ours: OURS, invert: !M.hi, fmt, yTitle: M.s, height: box.clientWidth < 560 ? 340 : 420, anim: a,
        aria: `${M.l} of every model against labelled rows, ${nameOf(OURS)} highlighted` }));
    } else {
      const box = el('div', { class: 'bx-tw' }); s.append(box);
      const rows = ids.map(id => { const v = vals(id); return { id, name: nameOf(id), ours: id === OURS, vals: [...v, v.every(x => x != null) ? mean(v) : null] }; });
      const draw = a => dataTable(box, { cols: [...C.map(fmtInt), 'Mean'], rows, key: keyOf(M), dir: sortDir(M), fmt, sortIdx: st.sort[0] ?? C.length, heat: true, group: 'Labelled rows (context)', extra: 1, anim: a,
        onSort: j => { st.sort[0] = j; draw(false); } });
      add(draw);
    }
  }

  function metricSlide(s, kind, anim, add) {
    const page = kind === 'acc' ? 1 : 2, t = st.task, list = METRICS[kind][t], M = list.find(x => x.k === st[kind][t]) || list[0], B0 = BENCHES.find(b => b.key === st.bench), ci = st.ctx;
    const data = series(st.bench, TASKK[t], M.k), fmt = v => fmtVal(v, M.d), K = keyOf(M);
    const at = (id, j) => { const x = data.by.get(id) && data.by.get(id)[j]; return x ? [x.v, x.lo ?? x.v, x.hi ?? x.v] : null; };
    const ids = [...data.by.keys()];
    const rows = ids.map(id => { const v = at(id, ci); return v ? { id, name: nameOf(id), ours: id === OURS, mean: v[0], lo: v[1], hi: v[2] } : null; })
      .filter(Boolean).sort((a, b) => K(a.mean) - K(b.mean));
    const nT = data.nTables[ci];
    s.append(el('h3', { class: 'bx-title' }, `${TASKN[t]} ${kind === 'acc' ? 'accuracy' : 'calibration'} · ${B0.label} · ${fmtInt(C[ci])} labelled rows${nT ? ` · ${nT} tables` : ''} · ${rows.length} models`));
    s.append(ctl(st.view === 'graph' ? 'Chart metric' : 'Metric', dropdown({ options: metricOptions(list), value: M.k, aria: 'Metric',
      onChange: v => { st[kind][t] = v; st.sort[page] = null; V.render(page, true); } }), 'metric', 'bx-metric'));
    if (st.view === 'graph') {
      const two = el('div', { class: 'bx-two' }), fbox = el('div', { class: 'bx-chart' }), side = el('div', { class: 'bx-side' }), lbox = el('div', { class: 'bx-chart' });
      side.append(legend([['v', nameOf(OURS)], ['o', 'every other model']]), lbox); two.append(fbox, side); s.append(two);
      const sr = ids.map(id => ({ id, name: nameOf(id), values: C.map((_, j) => { const v = at(id, j); return v ? v[0] : null; }) }));
      let F = null, L = null;
      add(a => {
        F = forest(fbox, { rows, header: M.target != null ? `${betterText(M)}` : M.hi ? 'higher is better →' : '← lower is better', ref: M.target, fmt, anim: a,
          onHover: id => L && L.highlight(id, true), aria: `${M.l} of each model at ${fmtInt(C[ci])} labelled rows with 95% intervals` });
        L = lineChart(lbox, { contexts: C, series: sr, ours: OURS, fmt, yTitle: M.s, invert: M.hi === false, ref: M.target, height: lbox.clientWidth < 480 ? 290 : 330, anim: a, mark: ci,
          onHover: id => F && F.highlight(id), aria: `${M.l} of every model against labelled rows` });
      });
      if (kind === 'cal') relSection(s, t, ci, anim, add);
    } else {
      const box = el('div', { class: 'bx-tw' }); s.append(box);
      const trows = ids.map(id => ({ id, name: nameOf(id), ours: id === OURS, vals: C.map((_, j) => { const v = at(id, j); return v ? v[0] : null; }),
        cis: C.map((_, j) => { const v = at(id, j); return v && v[2] > v[1] ? (v[2] - v[1]) / 2 : null; }) }));
      const draw = a => dataTable(box, { cols: C.map(fmtInt), rows: trows, key: K, dir: sortDir(M), fmt, cis: true, sortIdx: st.sort[page] ?? ci, emph: ci, group: `${M.l} · labelled rows (context)`, anim: a,
        onSort: j => { st.sort[page] = j; draw(false); } });
      add(draw);
    }
  }

  // reliability curves (classification) / quantile calibration curves (regression): valli and three chosen models
  function relSection(s, t, ci, anim, add) {
    const sub = el('div', { class: 'bx-sub' }); s.append(sub);
    const cls = t === 'cls', title = `${cls ? 'Reliability curves' : 'Quantile calibration curves'} · ${fmtInt(C[ci])} labelled rows`;
    if (!CAL) {
      sub.append(el('h3', { class: 'bx-title' }, title), el('p', { class: 'bx-loading' }, 'Loading the calibration curves…'));
      calLoad ??= B.calibration().then(d => { CAL = d; if (V.page === 2) V.render(2, false); })
        .catch(e => { console.error(e); calLoad = null; sub.lastChild.textContent = 'The calibration curves could not be loaded.'; });
      return;
    }
    const m = C[ci];
    const pts = id => {
      const p = cls ? CAL.rel(m, st.bench, id).filter(b => Math.round(b.share * 1e4) > 0 && b.x != null && b.y != null).map(b => [b.x, b.y])
        : CAL.qc(m, st.bench, id).filter(q => q.y != null).map(q => [q.level, q.y]);
      return p.length ? p : null;
    };
    let relDraw = null;
    const build = a => {
      const fk = V.focusKey();
      // the choices: every other model with a curve here, best average rank first; by default the three best
      const rank = series(st.bench, TASKK[t], 'avg_rank').by, rk = id => { const x = rank.get(id) && rank.get(id)[ci]; return x ? x.v : Infinity; };
      const avail = [...rank.keys()].filter(id => id !== OURS && pts(id)).sort((x, y) => rk(x) - rk(y));
      const old = st.picks[t], picks = [];
      for (let k = 0; k < 3; k++) {
        const id = avail.includes(old[k]) && !picks.includes(old[k]) ? old[k] : avail.find(x => !picks.includes(x) && !old.slice(k + 1).includes(x));
        if (id) picks.push(id);
      }
      st.picks[t] = picks;
      sub.replaceChildren(el('h3', { class: 'bx-title' }, title));
      const row = el('div', { class: 'bx-picks' });
      picks.forEach((id, k) => row.append(ctl(`Model ${k + 1}`, dropdown({ options: avail.map(x => ({ v: x, l: nameOf(x), swatch: PICK[k] })), value: id, swatch: PICK[k], search: true, aria: `Model ${k + 1}`,
        onChange: v => { st.picks[t][k] = v; build(true); } }), 'pick' + k)));
      sub.append(row, legend([['v', nameOf(OURS)], ...picks.map((id, k) => ['c', nameOf(id), PICK[k]]), ['d', 'perfectly calibrated']]));
      const box = el('div', { class: 'bx-chart bx-rel' }); sub.append(box);
      const curves = [...picks.map((id, k) => ({ id, name: nameOf(id), color: PICK[k], pts: pts(id) })), { id: OURS, name: nameOf(OURS), color: GREEN, ours: true, pts: pts(OURS) }];
      relDraw = aa => reliability(box, { curves, anim: aa, x: cls ? 'MEAN PREDICTED CONFIDENCE' : 'NOMINAL QUANTILE LEVEL', y: cls ? 'OBSERVED ACCURACY' : 'OBSERVED SHARE BELOW',
        xs: cls ? 'confidence' : 'level', ys: cls ? 'observed' : 'below', aria: `${cls ? 'Reliability' : 'Quantile calibration'} curves: stated against observed` });
      relDraw(a);
      V.refocus(sub, fk);
    };
    build(anim);
    add(a => relDraw && relDraw(a), false);
  }

  V = makeView(ctrlHost, cfg);
  return V;
}

/* ---- Anvayah: Leaderboard · Accuracy (D: ../anvayahdata.ts's AnvData) */
function anvayahView(ctrlHost, D, onUpdate) {
  const CO = D.corpora, P = D.systems, OURS = (P.find(s => s.ours) || P[0]).id, ourName = P.find(s => s.id === OURS).name;
  const MET = ANV_METRICS.filter(x => D.metrics.includes(x.k));
  const st = { view: 'graph', lb: MET[0].k, corpus: 0, metric: MET[0].k, sort: [null, null] };
  const val = (c, k, id) => D.score(c.key, k, id);
  let V = null;

  const cfg = {
    pages: ANV_PAGES, onUpdate,
    controls(p) {
      const out = [viewToggle(st, V)];
      if (p === 0) out.push(ctl(st.view === 'graph' ? 'Metric' : 'Show in cells', dropdown({ options: MET.map(x => ({ v: x.k, l: x.l })), value: st.lb, aria: 'Metric', onChange: v => { st.lb = v; st.sort[0] = null; V.update(); } }), 'cells'));
      else out.push(ctl('Benchmark', dropdown({ options: CO.map((c, i) => ({ v: i, l: c.label })), value: st.corpus, aria: 'Benchmark', onChange: v => { st.corpus = v; st.sort[1] = null; V.update(); } }), 'bench'));
      return out;
    },
    slide(i, s, anim, add) { if (i === 0) leader(s, add); else accuracy(s, add); },
  };

  // graph: one size-against-score chart per benchmark; table: every system on every benchmark
  function leader(s, add) {
    const M = MET.find(x => x.k === st.lb) || MET[0], fmt = fmtFor(M), tick = tickFor(M);
    if (st.view === 'graph') {
      s.append(el('h3', { class: 'bx-title' }, `${M.l} against model size`));
      s.append(legend([['gd', ourName], ['ring', 'every other system'], ['bx-step-ln', 'best other system at or below each size']]));
      const grid = el('div', { class: 'bx-grid' }); s.append(grid);
      CO.forEach(c => {
        const box = el('div', { class: 'bx-chart' });
        grid.append(el('div', {}, el('h4', { class: 'bx-ph' }, c.label, el('span', {}, `${fmtInt(c.tables)} tables`)), box));
        const models = P.map(p => { const v = val(c, M.k, p.id); return v ? { name: p.name, by: p.maker, ours: p.ours, x: p.params, y: v[0] } : null; }).filter(Boolean);
        add(a => pareto(box, { models, fmt, fmtTick: tick, yTitle: M.s, yLabel: M.l, height: box.clientWidth < 460 ? 360 : 380, anim: a,
          aria: `${M.l} against model size on ${c.label}, ${ourName} highlighted` }));
      });
    } else {
      s.append(el('h3', { class: 'bx-title' }, `${M.l} across ${CO.length} benchmarks`));
      const box = el('div', { class: 'bx-tw' }); s.append(box);
      const trows = P.map(p => { const v = CO.map(c => { const x = val(c, M.k, p.id); return x ? x[0] : null; });
        return { id: p.id, name: p.name, ours: p.ours, vals: [...v, v.every(x => x != null) ? mean(v) : null] }; });
      const draw = a => dataTable(box, { cols: [...CO.map(c => c.label), 'Mean'], rows: trows, key: keyOf(M), dir: sortDir(M), fmt, nameHead: 'System', sortIdx: st.sort[0] ?? CO.length, heat: true, group: 'Benchmark', extra: 1, anim: a,
        onSort: j => { st.sort[0] = j; draw(false); } });
      add(draw);
    }
  }

  // one benchmark at a time: each system with its 95% interval where there is one, and every system on the other benchmarks
  function accuracy(s, add) {
    const c = CO[st.corpus] || CO[0], M = MET.find(x => x.k === st.metric) || MET[0], fmt = fmtFor(M), tick = tickFor(M), K = keyOf(M);
    const rows = P.map(p => { const v = val(c, M.k, p.id); return v ? { id: p.id, name: p.name, ours: p.ours, mean: v[0], lo: v[1], hi: v[2] } : null; })
      .filter(Boolean).sort((a, b) => K(a.mean) - K(b.mean));
    s.append(el('h3', { class: 'bx-title' }, `Table structure · ${c.label} · ${fmtInt(c.tables)} tables · ${rows.length} systems`));
    s.append(ctl(st.view === 'graph' ? 'Chart metric' : 'Metric', dropdown({ options: metricOptions(MET), value: M.k, aria: 'Metric',
      onChange: v => { st.metric = v; st.sort[1] = null; V.render(1, true); } }), 'metric', 'bx-metric'));
    if (st.view === 'graph') {
      const two = el('div', { class: 'bx-two' }), fbox = el('div', { class: 'bx-chart' }), side = el('div', { class: 'bx-side' }), sbox = el('div', { class: 'bx-chart' });
      side.append(legend([['gd', ourName], ['od', 'every other system']]), sbox); two.append(fbox, side); s.append(two);
      const sr = P.map(p => ({ id: p.id, name: p.name, values: CO.map(cc => { const v = val(cc, M.k, p.id); return v ? v[0] : null; }) }));
      let F = null, G = null;
      add(a => {
        F = forest(fbox, { rows, header: 'higher is better →', fmt, fmtTick: tick, anim: a, onHover: id => G && G.highlight(id, true), aria: `${M.l} of each system on ${c.label}` });
        G = stripChart(sbox, { cols: CO, series: sr, ours: OURS, fmt, fmtTick: tick, yTitle: M.s, mark: st.corpus, height: sbox.clientWidth < 480 ? 300 : 340, anim: a,
          onHover: id => F && F.highlight(id), aria: `${M.l} of every system on each benchmark` });
      });
    } else {
      const box = el('div', { class: 'bx-tw' }); s.append(box);
      const trows = P.map(p => ({ id: p.id, name: p.name, ours: p.ours, vals: CO.map(cc => { const v = val(cc, M.k, p.id); return v ? v[0] : null; }),
        cis: CO.map(cc => { const v = val(cc, M.k, p.id); return v && v[2] > v[1] ? (v[2] - v[1]) / 2 : null; }) }));
      const draw = a => dataTable(box, { cols: CO.map(cc => cc.label), rows: trows, key: K, dir: sortDir(M), fmt, nameHead: 'System', cis: true, sortIdx: st.sort[1] ?? st.corpus, emph: st.corpus, group: `${M.l} · benchmark`, anim: a,
        onSort: j => { st.sort[1] = j; draw(false); } });
      add(draw);
    }
  }

  V = makeView(ctrlHost, cfg);
  return V;
}

/* ---------------------------------------------------------------- mount */
export const PRODUCT_PAGES = { valli: VALLI_PAGES, anvayah: ANV_PAGES };

/** Draw the benchmark of opt.product ('valli' | 'anvayah') on its page opt.page into `host`, each page's selections in
 *  opt.ctrlHost. opt.valli / opt.anvayah: each product's data loader, called when the product is first shown. */
export function mountBenchmarks(host, opt) {
  if (host.__bx) return host.__bx;
  const api = host.__bx = { product: null, page: 0 };
  if (!document.getElementById('vxb-css')) document.head.append(el('style', { id: 'vxb-css' }, CSS));
  const ctrlHost = opt.ctrlHost || host;
  host.classList.add('vxb'); ctrlHost.classList.add('vxb');
  document.addEventListener('pointerdown', outside, true);
  const views = {};
  let view = null, token = 0, dead = false;
  const make = p => p === 'anvayah' ? opt.anvayah().then(D => anvayahView(ctrlHost, D)) : opt.valli().then(D => valliView(ctrlHost, D));

  // each product keeps its own choices (view, benchmark, metric …) while the other one is shown
  api.setProduct = (p, page = 0) => {
    p = p === 'anvayah' ? 'anvayah' : 'valli';
    if (openDD) openDD.close(false);
    const changed = api.product !== null && p !== api.product, t = ++token;
    api.product = p; api.page = page; view = null;
    const pending = views[p] || (views[p] = make(p));
    let waiting = true;
    pending.then(v => {
      if (dead || t !== token) return;
      waiting = false; view = v; host.replaceChildren(...v.nodes); v.show(api.page, false, true); api.page = v.page;
      if (changed && !still()) host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    }).catch(e => { console.error(e); views[p] = null; if (!dead && t === token) host.replaceChildren(el('p', { class: 'bx-loading' }, 'The benchmark could not be loaded.')); });
    queueMicrotask(() => { if (waiting && t === token && !dead) { ctrlHost.replaceChildren(); host.replaceChildren(el('p', { class: 'bx-loading' }, 'Loading the benchmark…')); } });
  };
  api.show = i => { api.page = i; if (view) { view.show(i, true); api.page = view.page; } };

  // charts are drawn at their real pixel width, so redraw them when the width changes
  let lastW = host.clientWidth, raf = 0;
  const ro = new ResizeObserver(() => { const w = host.clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (view) view.redraw(); }); });
  ro.observe(host);
  api.destroy = () => {
    dead = true; ro.disconnect(); cancelAnimationFrame(raf); if (openDD) openDD.close(false); document.removeEventListener('pointerdown', outside, true);
    host.replaceChildren(); ctrlHost.replaceChildren(); host.classList.remove('vxb'); ctrlHost.classList.remove('vxb'); delete host.__bx;
  };

  api.setProduct(opt.product, opt.page | 0);
  return api;
}
