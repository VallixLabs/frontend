import { lineByContext } from '../charts/lineByContext';
import { dotInterval } from '../charts/dotInterval';
import { calibrationOverlay } from '../charts/calibrationOverlay';
import { sortTable } from '../charts/sortTable';
import { heatmap } from '../charts/heatmap';
import { THEME } from '../charts/theme';

// The Benchmarks page's content: the valli team's reference results page (VallixLabs/valli, benchmarks/raw/grid/
// results.html; data/benchmarks/grid/FRONTEND.source.md: "build the site to look and behave exactly like it"), page by
// page, drawn in the site's look with the chart library (../charts):
//   Leaderboard  Elo by context (line per model, valli highlighted), then the leaderboard table: models × labelled
//                rows, each cell a place, Elo or average rank; sortable; hover for Elo and average rank with intervals
//   Accuracy     per task: the chosen measure at one number of rows (dots with 95% intervals, best first) beside the
//                same measure by context, then every measure in a sortable table
//   Calibration  the same for the calibration measures, then calibration curves: valli and three chosen models
//   Per table    valli's place on every table at every number of rows (heat map; a click opens the table), then that
//                table's models with their places and metrics
// Selections are shared between the pages, as in results.html. The numbers are the team's CSVs (../benchdata.ts);
// nothing is computed here beyond choosing, sorting and formatting, and numbering places from average ranks.
// The page's tabs are drawn by Benchmarks.tsx, which calls show(); each slide's selections go in `opt.bar`, which the
// page pins with the tabs.
const CSS = `
.vxb{color-scheme:light;font-family:'Source Sans 3',system-ui,sans-serif;color:#141414;-webkit-font-smoothing:antialiased}
.vxb *,.vxb *::before,.vxb *::after{box-sizing:border-box}
.vxb [hidden]{display:none !important}
.vxb .sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vxb .intro{max-width:880px;margin:26px 0 22px;font-size:16px;line-height:1.55;color:#6d6a64}
.vxb .card{background:#f8f7f4;border:1px solid #dedbd4;padding:20px clamp(14px,2vw,24px) 22px;margin:0 0 22px;min-width:0}
.vxb .card h3{margin:0 0 4px;font-size:19px;font-weight:600;letter-spacing:-.01em;line-height:1.3}
.vxb .card .note{margin:0 0 14px;font-size:14px;line-height:1.5;color:#6d6a64;max-width:920px}
.vxb .card .small{margin:8px 0 0;font-size:12.5px;line-height:1.45;color:#6d6a64}
.vxb .inrow{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-end;margin:0 0 16px}
.vxb .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px 32px;margin:0 0 18px;align-items:start}
@media(max-width:1000px){.vxb .two{grid-template-columns:minmax(0,1fr)}}
.vxb .pick{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-end;margin:0 0 14px;font-size:13.5px;color:#3e3c38}
.vxb .pick > span{align-self:center;max-width:300px}
.vxb .loading{padding:40px 0;text-align:center;color:#6d6a64;font-size:14.5px}
/* ---- the selections: one row of dropdowns per slide (pinned with the tabs by the page) ---- */
.vxb .bx-ctrls{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:10px 16px;width:100%}
.vxb .bx-dd{display:flex;flex-direction:column;gap:4px;min-width:0;flex:none}
.vxb .bx-dd .lab{font-weight:600;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#6d6a64;padding-left:15px}
.vxb .bx-dd-btn{display:inline-flex;align-items:center;gap:12px;font-family:'Source Sans 3',system-ui,sans-serif;font-size:14.5px;font-weight:500;line-height:1.2;color:#141414;
  background:#f6f5f2;border:1px solid #d6d4ce;border-radius:999px;padding:8px 14px 8px 15px;cursor:pointer;white-space:nowrap;max-width:min(320px,80vw);transition:border-color .2s,background-color .2s}
.vxb .bx-dd-btn .v{overflow:hidden;text-overflow:ellipsis}
.vxb .bx-dd-btn::after{content:"";flex:none;width:10px;height:6px;transition:transform .2s ease;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23141414' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center}
.vxb .bx-dd-btn:hover{border-color:#2e5c36;background-color:#fbfaf8}
.vxb .bx-dd-btn[aria-expanded="true"]{border-color:#2e5c36;background-color:#fbfaf8;box-shadow:0 0 0 3px rgba(46,92,54,.12)}
.vxb .bx-dd-btn[aria-expanded="true"]::after{transform:rotate(180deg)}
.vxb .bx-dd-btn:focus-visible{outline:2px solid #2e5c36;outline-offset:2px}
.vxb .bx-dd-btn .sw{flex:none;width:10px;height:10px;border-radius:2px}
.bx-dd-list{position:fixed;z-index:60;box-sizing:border-box;margin:0;padding:6px;list-style:none;max-height:min(360px,60vh);overflow-y:auto;
  font-family:'Source Sans 3',system-ui,sans-serif;font-size:14.5px;line-height:1.25;color:#141414;-webkit-font-smoothing:antialiased;
  background:#f8f7f4;border:1px solid #d6d4ce;border-radius:14px;box-shadow:0 14px 34px rgba(20,20,20,.12),0 2px 6px rgba(20,20,20,.06);
  animation:bxDdIn .16s cubic-bezier(.2,.7,.2,1)}
.bx-dd-list li{display:flex;align-items:center;gap:8px;padding:8px 16px 8px 10px;border-radius:9px;cursor:pointer;white-space:nowrap;outline:none;transition:background-color .12s}
.bx-dd-list li .ck{flex:none;color:#2e5c36;visibility:hidden}
.bx-dd-list li[aria-selected="true"]{font-weight:600}
.bx-dd-list li[aria-selected="true"] .ck{visibility:visible}
.bx-dd-list li:hover,.bx-dd-list li:focus{background:rgba(46,92,54,.08)}
.bx-dd-list li:focus-visible{box-shadow:inset 0 0 0 2px rgba(46,92,54,.45)}
@keyframes bxDdIn{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion: reduce){.bx-dd-list{animation:none}.vxb .bx-dd-btn::after{transition:none}}
/* phones: the pinned dropdowns stay one row and scroll sideways, so the pinned block stays short */
@media(max-width:700px){.vxb .bx-ctrls{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px 2px;width:auto;gap:10px;
  -webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
.vxb .bx-ctrls::-webkit-scrollbar{display:none}.vxb .bx-dd-btn{font-size:14px;padding:7px 12px 7px 13px}.vxb .bx-dd .lab{padding-left:13px}
.vxb .intro{margin-top:20px}}
`;

/* ================= the themed dropdown list =================
   One list at a time, drawn in a layer on <body> (position: fixed under its button), so the pinned block's clip and the
   phone row's sideways scroll never cut it. Keyboard: ↑ ↓ Home End move, Enter or Space picks, Esc closes; a click
   outside, Tab or leaving the page closes it. */
function makeDropdown() {
  const layer = document.createElement('div'); layer.className = 'bx-dd-layer'; document.body.appendChild(layer);
  let list = null, btn = null, onPick = null;
  const CK = '<svg class="ck" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const place = () => {
    if (!list) return;
    const r = btn.getBoundingClientRect(), h = list.offsetHeight, w = list.offsetWidth;
    const below = innerHeight - r.bottom - 10, up = h > below && r.top - 10 > below;
    list.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; list.style.top = (up ? r.top - h - 6 : r.bottom + 6) + 'px';
  };
  const onScroll = () => requestAnimationFrame(place);
  const outside = (e) => { if (list && !list.contains(e.target) && !btn.contains(e.target)) close(); };
  function close(focus) {
    if (!list) return;
    list.remove(); list = null; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus();
    removeEventListener('scroll', onScroll, true); removeEventListener('resize', onScroll); document.removeEventListener('pointerdown', outside, true); btn = null;
  }
  function open(b, labels, cur, pick) {
    close(); btn = b; onPick = pick;
    list = document.createElement('ul'); list.className = 'bx-dd-list'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', b.getAttribute('aria-label') || '');
    list.style.minWidth = b.getBoundingClientRect().width + 'px';
    labels.forEach((l, i) => {
      const li = document.createElement('li'); li.setAttribute('role', 'option'); li.tabIndex = -1; li.setAttribute('aria-selected', i === cur ? 'true' : 'false');
      li.innerHTML = CK; li.appendChild(document.createTextNode(l)); li.onclick = () => { const f = onPick; close(true); f(i); }; list.appendChild(li);
    });
    list.onkeydown = (e) => {
      const items = [...list.children], at = items.indexOf(document.activeElement);
      const go = (j) => { e.preventDefault(); items[Math.max(0, Math.min(items.length - 1, j))].focus(); };
      if (e.key === 'ArrowDown') go(at + 1); else if (e.key === 'ArrowUp') go(at - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(items.length - 1);
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at >= 0) items[at].click(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); } else if (e.key === 'Tab') close();
    };
    layer.appendChild(list); b.setAttribute('aria-expanded', 'true'); place();
    (list.children[cur] || list.children[0]).focus({ preventScroll: true });
    addEventListener('scroll', onScroll, true); addEventListener('resize', onScroll); document.addEventListener('pointerdown', outside, true);
  }
  return { toggle(b, labels, cur, pick) { if (list && btn === b) close(true); else open(b, labels, cur, pick); }, close: () => close(), destroy() { close(); layer.remove(); } };
}

/** Draw the benchmark into `host` on slide `opt.page` (0 Leaderboard, 1 Accuracy, 2 Calibration, 3 Per table), with
 *  each slide's selections in `opt.bar` (the page's pinned block) or, without one, above the slides; returns
 *  { show(page), destroy() }. */
export function mountBenchmarks(host, data, opt = {}) {
  if (host.dataset.mounted) return host.__bx; host.dataset.mounted = '1';
  if (!document.getElementById('vxb-style')) { const st = document.createElement('style'); st.id = 'vxb-style'; st.textContent = CSS; document.head.appendChild(st); }
  host.classList.add('vxb');
  const dropdown = makeDropdown();

  /* ================= data and words (as results.html) ================= */
  const V = data.ours, MS = data.ms, M = data.models, nm = (id) => (M[id] || { name: id }).name, GROUP = (id) => (M[id] || {}).group || '';
  const SCOPES = [['overall', 'Overall (3 real benchmarks)'], ['tabarena', 'TabArena'], ['scientific', 'Real scientific'], ['business', 'Real business'], ['synthetic', 'Synthetic (check)'], ['synthetic_cont', 'Synthetic, continuous targets only']];
  const BENCHES = [['tabarena', 'TabArena'], ['scientific', 'Real scientific'], ['business', 'Real business'], ['synthetic', 'Synthetic (check)']];
  const TASKS = [['all', 'Both tasks'], ['classification', 'Classification'], ['regression', 'Regression']];
  const FIELDS = [['in_context', 'In-context models + valli'], ['all', 'All models']];
  const SHOW = [['place', 'Place (1 = best, by average rank)'], ['elo', 'Elo'], ['avg_rank', 'Average rank']];
  const MET = {
    elo: ['Elo', 1], avg_rank: ['Average rank', -1], auc: ['ROC-AUC', 1], accuracy: ['Accuracy', 1], logloss: ['Log loss', -1],
    brier: ['Brier score', -1], ece: ['ECE', -1], r2: ['R²', 1], rmse_n: ['RMSE / sd', -1], crps_n: ['CRPS / sd', -1],
    mae: ['MAE (target units)', -1], cal_err: ['Quantile calibration error', -1], cov90: ['90% interval coverage', 0],
  };
  const ACC = { classification: ['auc', 'accuracy', 'logloss'], regression: ['r2', 'rmse_n', 'crps_n'] };
  const CAL = { classification: ['ece', 'brier'], regression: ['cal_err', 'cov90'] };
  const label = (list, v) => (list.find((x) => x[0] === v) || [v, v])[1];
  const fmt = (metric, v) => {
    if (v == null || !isFinite(v)) return '–';
    if (metric === 'elo') return Math.round(v).toLocaleString('en');
    if (metric === 'avg_rank') return v.toFixed(2);
    if (metric === 'mae') return Math.abs(v) >= 100 ? v.toFixed(0) : v.toPrecision(4);
    return v.toFixed(3);
  };
  const betterOf = (metric) => (MET[metric][1] > 0 ? 'higher' : MET[metric][1] < 0 ? 'lower' : { target: 0.9 });
  const sortKey = (metric, v) => { const d = MET[metric][1]; return d === 0 ? Math.abs(v - 0.9) : d > 0 ? -v : v; };
  const iv = (metric, x) => `${fmt(metric, x.v)}${x.lo != null ? ` [${fmt(metric, x.lo)}, ${fmt(metric, x.hi)}]` : ''}`;

  // every metric of every model in one cell: model -> metric -> {v, lo, hi}
  const memo = new Map();
  function cellAll(scope, task, field, m) {
    const k = [scope, task, field, m].join('|');
    if (memo.has(k)) return memo.get(k);
    let out = null;
    for (const metric of Object.keys(MET)) {
      const c = data.cell(m, scope, task, field, metric);
      if (!c) continue;
      out ??= { models: new Map(), nTables: c.nTables };
      for (const r of c.rows) { if (!out.models.has(r.model)) out.models.set(r.model, {}); out.models.get(r.model)[metric] = r; }
    }
    memo.set(k, out);
    return out;
  }
  // places by average rank: 1 + the number of models with a lower one (ties share a place)
  const places = (c) => { const ids = [...c.models.keys()].filter((k) => c.models.get(k).avg_rank), out = new Map(); for (const k of ids) out.set(k, 1 + ids.filter((o) => c.models.get(o).avg_rank.v < c.models.get(k).avg_rank.v).length); return out; };

  /* ================= state, shared between the pages (as results.html) ================= */
  const S = { scope: 'overall', task: 'all', field: 'in_context', m: 32, show: 'place', bench: 'tabarena', ptask: 'classification', ds: null, metric: {}, picks: {} };
  let PT = null, ptLoading = false;
  const SEGS = [
    [['scope', 'Benchmark'], ['task', 'Task'], ['field', 'Models compared'], ['show', 'Show in cells']],
    [['scope', 'Benchmark'], ['task', 'Task'], ['field', 'Models compared'], ['m', 'Labelled rows (context)']],
    [['scope', 'Benchmark'], ['task', 'Task'], ['field', 'Models compared'], ['m', 'Labelled rows (context)']],
    [['bench', 'Benchmark'], ['ptask', 'Task'], ['field', 'Models compared'], ['ds', 'Table'], ['m', 'Labelled rows (context)']],
  ];
  const tablesOf = () => (PT && PT.tables[S.bench] ? PT.tables[S.bench][S.ptask] : []) || [];
  function options(k) {
    switch (k) {
      case 'scope': return SCOPES; case 'task': return TASKS; case 'field': return FIELDS; case 'show': return SHOW;
      case 'm': return MS.map((m) => [m, String(m)]); case 'bench': return BENCHES; case 'ptask': return TASKS.slice(1);
      case 'ds': return tablesOf().map((t) => [t, t]);
    }
    return [];
  }

  /* ================= skeleton: the selection rows and four slides ================= */
  const barBox = document.createElement('div'); barBox.className = 'vxb';
  barBox.innerHTML = SEGS.map((segs, p) => `<div class="bx-ctrls" data-p="${p}" role="group" aria-label="${['Leaderboard', 'Accuracy', 'Calibration', 'Per table'][p]} selections" hidden>`
    + segs.map(([k, l]) => `<div class="bx-dd" data-k="${k}"><span class="lab">${l}</span><button type="button" class="bx-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${l}"><span class="v"></span></button></div>`).join('') + '</div>').join('');
  if (opt.bar) opt.bar.appendChild(barBox); else host.before(barBox);
  host.innerHTML = `<p class="intro">Every model was scored on the same tables, the same labelled rows and the same 256 held-out rows: 30 splits per table and context. The three real-world benchmarks are TabArena, real scientific and real business. Synthetic is a separate check.</p>`
    + ['Leaderboard', 'Accuracy', 'Calibration', 'Per table'].map((t, p) => `<div class="bx-slide" data-p="${p}" hidden><h2 class="sr">${t}</h2><div data-r="body"></div></div>`).join('');
  const slides = [...host.querySelectorAll('.bx-slide')], bars = [...barBox.querySelectorAll('.bx-ctrls')];
  let page = -1;

  function renderBar(p) {
    bars[p].querySelectorAll('.bx-dd').forEach((dd) => {
      const k = dd.dataset.k, o = options(k), btn = dd.querySelector('.bx-dd-btn'), cur = o.findIndex(([v]) => String(v) === String(S[k]));
      btn.querySelector('.v').textContent = cur < 0 ? '–' : o[cur][1];
      btn.onclick = () => dropdown.toggle(btn, o.map((x) => x[1]), cur, (i) => set(k, o[i][0]));
      btn.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); btn.click(); } };
    });
  }
  function set(k, v) {
    if (S[k] === v) return;
    S[k] = v;
    if (k === 'bench' || k === 'ptask') S.ds = null;
    renderBar(page); draw(page);
  }
  /** A dropdown inside a card (chart metric, compared models): label above a pill, as the pinned ones. */
  function cardDropdown(text, opts, cur, onPick, swatch) {
    const dd = document.createElement('div'); dd.className = 'bx-dd';
    const lab = document.createElement('span'); lab.className = 'lab'; lab.textContent = text;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bx-dd-btn'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', text);
    if (swatch) { const sw = document.createElement('i'); sw.className = 'sw'; sw.style.background = swatch; btn.appendChild(sw); }
    const v = document.createElement('span'); v.className = 'v'; v.textContent = opts[cur] ? opts[cur][1] : '–'; btn.appendChild(v);
    btn.onclick = () => dropdown.toggle(btn, opts.map((x) => x[1]), cur, (i) => onPick(opts[i][0]));
    btn.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); btn.click(); } };
    dd.append(lab, btn);
    return dd;
  }

  /* ================= drawing: each draw replaces its slide's body and charts ================= */
  const charts = [[], [], [], []];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const card = (title, note) => { const c = el('div', 'card'); c.appendChild(el('h3', '', title)); if (note) c.appendChild(el('p', 'note', note)); return c; };
  const mountChart = (p, fn, host2, spec) => { const c = fn(host2, spec); charts[p].push(c); return c; };
  function reset(p) { charts[p].forEach((c) => c.destroy()); charts[p] = []; const b = slides[p].querySelector('[data-r="body"]'); b.replaceChildren(); return b; }
  const lineSeries = (cells, models, metric, tips) => models.map((mo) => ({ id: mo, label: nm(mo), ours: mo === V,
    values: cells.map((c) => (c && c.models.get(mo) && c.models.get(mo)[metric] ? c.models.get(mo)[metric].v : null)), tips: tips ? tips(mo) : undefined }));

  /* ---------- Leaderboard ---------- */
  function drawLeaderboard() {
    const body = reset(0);
    const cells = MS.map((m) => cellAll(S.scope, S.task, S.field, m));
    const models = [...new Set(cells.flatMap((c) => (c ? [...c.models.keys()] : [])))];
    const pl = cells.map((c) => (c ? places(c) : new Map()));
    const n = (i) => pl[i].size;
    // Elo by context
    const c1 = card('Elo by context', `${S.field === 'all' ? 'Random forest = 1,000 (the TabArena convention).' : '1,000 = the average model in this field.'} Each grey line is one other model; hover a line to see which. Points on valli’s line show its 95% interval and place.`);
    const h1 = el('div'); c1.appendChild(h1); body.appendChild(c1);
    mountChart(0, lineByContext, h1, {
      xs: MS, xLabel: 'labelled rows (context)', yLabel: 'Elo', fmt: (v) => fmt('elo', v), others: 'every other model in the field',
      series: lineSeries(cells, models, 'elo', (mo) => MS.map((m, i) => { const x = cells[i] && cells[i].models.get(mo); return x && x.elo ? [`[${fmt('elo', x.elo.lo)}, ${fmt('elo', x.elo.hi)}]`, `place ${pl[i].get(mo)} of ${n(i)}`] : null; })),
    });
    // the table
    const c2 = card(`Leaderboard: ${label(SCOPES, S.scope)} · ${label(TASKS, S.task)} · ${label(FIELDS, S.field)}`,
      'Click a column header to sort by it. Hover a cell for Elo, its 95% interval and the average rank. “–” = the model is not in this field at that context (it scored under 95% of the splits, or it cannot run there).');
    const h2 = el('div'); c2.appendChild(h2); body.appendChild(c2);
    const show = S.show;
    mountChart(0, sortTable, h2, {
      sort: '32', nameHeader: 'Model',
      columns: MS.map((m, i) => ({ key: String(m), label: `${m} rows`, sub: `${n(i)} models\n${cells[i] ? cells[i].nTables : '–'} tables`, better: show === 'elo' ? 'higher' : 'lower' })),
      rows: models.map((mo) => ({
        id: mo, label: nm(mo), ours: mo === V, tip: [GROUP(mo)],
        cells: Object.fromEntries(MS.map((m, i) => {
          const x = cells[i] && cells[i].models.get(mo);
          if (!x || !x.avg_rank) return [String(m), null];
          const p = pl[i].get(mo), v = show === 'place' ? p : x[show] ? x[show].v : null;
          return [String(m), { text: show === 'place' ? String(p) : fmt(show, v), v, strong: p === 1,
            tip: [`${m} rows`, `Place ${p} of ${n(i)}`, `Elo ${iv('elo', x.elo)}`, `Average rank ${iv('avg_rank', x.avg_rank)}`] }];
        })),
      })),
    });
  }

  /* ---------- Accuracy and Calibration: one section per task ---------- */
  const tasksShown = () => (S.task === 'all' ? ['classification', 'regression'] : [S.task]);
  function metricSection(p, body, task, metrics, title, noteText, kind) {
    const c = cellAll(S.scope, task, S.field, S.m);
    if (!c) { body.appendChild(card(title, 'No results for this benchmark, task and context.')); return null; }
    const sid = `${kind}:${task}`, metric = metrics.includes(S.metric[sid]) ? S.metric[sid] : metrics[0];
    const pl = places(c);
    const sec = card(`${title} · ${S.m} labelled rows · ${c.nTables} tables · ${pl.size} models`, noteText);
    const row = el('div', 'inrow');
    row.appendChild(cardDropdown('Chart metric', metrics.map((k) => [k, MET[k][0] + (MET[k][1] > 0 ? ' (higher is better)' : MET[k][1] < 0 ? ' (lower is better)' : ' (best = 0.90)')]),
      metrics.indexOf(metric), (k) => { S.metric[sid] = k; draw(p); }));
    sec.appendChild(row);
    const two = el('div', 'two'), left = el('div'), right = el('div');
    two.append(left, right); sec.appendChild(two);
    // dots, best first, with 95% intervals; the axis spans the data
    const dots = el('div'); left.appendChild(dots);
    left.appendChild(el('p', 'small', 'Dots sorted best first; line = 95% interval (tables resampled). The axis does not start at zero.'));
    const rows = [...c.models.keys()].filter((mo) => c.models.get(mo)[metric]).map((mo) => ({ id: mo, label: nm(mo), ours: mo === V, ...c.models.get(mo)[metric] }))
      .sort((a, b) => sortKey(metric, a.v) - sortKey(metric, b.v));
    mountChart(p, dotInterval, dots, { metric: MET[metric][0], better: betterOf(metric), fmt: (v) => fmt(metric, v),
      max: ['auc', 'accuracy', 'r2'].includes(metric) ? 1 : undefined, ref: metric === 'cov90' ? 0.9 : undefined,
      rows: rows.map((r) => ({ id: r.id, label: r.label, ours: r.ours, v: r.v, lo: r.lo, hi: r.hi })) });
    // the same measure by context
    const cells = MS.map((m) => cellAll(S.scope, task, S.field, m));
    const models = [...new Set(cells.flatMap((x) => (x ? [...x.models.keys()] : [])))];
    const line = el('div'); right.appendChild(line);
    mountChart(p, lineByContext, line, { xs: MS, xLabel: 'labelled rows (context)', yLabel: MET[metric][0], fmt: (v) => fmt(metric, v), others: 'every other model (hover a line)', height: 320,
      series: lineSeries(cells, models, metric) });
    // every measure, sortable
    const cols = metrics.concat(['avg_rank', 'elo']), tbl = el('div');
    sec.appendChild(tbl);
    mountChart(p, sortTable, tbl, {
      sort: metric,
      columns: [{ key: 'group', label: 'Group', align: 'l', sortable: false, look: 'muted' }, ...cols.map((k) => ({ key: k, label: MET[k][0], better: betterOf(k), markBest: true })), { key: 'place', label: 'Place', better: 'lower' }],
      rows: [...c.models.keys()].map((mo) => {
        const x = c.models.get(mo);
        return { id: mo, label: nm(mo), ours: mo === V, cells: {
          group: { text: GROUP(mo) },
          ...Object.fromEntries(cols.map((k) => [k, x[k] ? { text: fmt(k, x[k].v), v: x[k].v, tip: [`${MET[k][0]} ${iv(k, x[k])}`] } : null])),
          place: pl.has(mo) ? { text: String(pl.get(mo)), v: pl.get(mo), strong: false } : null,
        } };
      }),
    });
    sec.appendChild(el('p', 'small', 'Click a header to sort; bold = best in the column. Place = by average rank (as on the leaderboard).'));
    body.appendChild(sec);
    return c;
  }
  function drawAccuracy() {
    const body = reset(1);
    for (const t of tasksShown()) {
      const note = t === 'classification'
        ? 'ROC-AUC is the headline: it is not fooled by tables where one class dominates. ' + (S.scope === 'business' ? 'The business classification tables are 84–95% one class, so plain accuracy is close to the majority rate for every model.' : '')
        : 'R² and the errors are scaled by each target’s standard deviation, so tables can be averaged.';
      metricSection(1, body, t, ACC[t], t === 'classification' ? 'Classification accuracy' : 'Regression accuracy', note, 'acc');
    }
  }

  let CALD = null, calLoading = false;
  function drawCalibration() {
    const body = reset(2);
    for (const t of tasksShown()) {
      const note = t === 'classification'
        ? 'ECE = expected calibration error: the gap between confidence and accuracy, averaged over bins. Brier score = mean squared error of the predicted probabilities. Both lower is better.'
        : 'Quantile calibration error = average gap between nominal and observed quantile levels (lower is better). 90% interval coverage = share of true values inside the predicted 90% interval (best = 0.90).';
      const c = metricSection(2, body, t, CAL[t], t === 'classification' ? 'Classification calibration' : 'Regression calibration', note, 'cal');
      const cc = card(`${t === 'classification' ? 'Reliability curves' : 'Quantile calibration curves'} · ${S.m} labelled rows`,
        `${t === 'classification' ? 'Predictions pooled over the benchmark’s tables and splits, in 15 confidence bins; empty bins skipped. Hover a point for the share of predictions in its bin.' : '9 quantile levels, pooled over the benchmark’s tables and splits.'} The curves use each model’s own scored splits.`);
      body.appendChild(cc);
      if (!c) continue;
      if (!CALD) {
        cc.appendChild(el('div', 'loading', 'Loading the calibration curves…'));
        if (!calLoading) { calLoading = true; data.calibration().then((d) => { CALD = d; if (alive && page === 2) draw(2); }).catch((e) => { console.error(e); cc.lastChild.textContent = 'The calibration curves could not be loaded.'; }); }
        continue;
      }
      // valli and three others; by default the three best others by place here
      const pl = places(c), others = [...c.models.keys()].filter((k) => k !== V).sort((a, b) => (pl.get(a) ?? 1e9) - (pl.get(b) ?? 1e9));
      const picks = (S.picks[t] || []).slice(0, 3);
      for (let i = 0; i < 3; i++) if (!picks[i] || !c.models.has(picks[i])) picks[i] = others[i];
      S.picks[t] = picks;
      const row = el('div', 'pick');
      row.appendChild(el('span', '', 'valli compared with (default: the 3 best others by place here):'));
      picks.forEach((mo, i) => { if (mo) row.appendChild(cardDropdown(`Model ${i + 1}`, others.map((o) => [o, nm(o)]), others.indexOf(mo), (o) => { S.picks[t][i] = o; draw(2); }, THEME.series[i])); });
      cc.appendChild(row);
      const h = el('div'); cc.appendChild(h);
      const pts = (mo) => t === 'classification'
        ? CALD.rel(S.m, S.scope, mo).filter((b) => Math.round(b.share * 1e4) > 0 && b.x != null && b.y != null).map((b) => ({ x: b.x, y: b.y, share: b.share }))
        : CALD.qc(S.m, S.scope, mo).filter((q) => q.y != null).map((q) => ({ x: q.level, y: q.y }));
      mountChart(2, calibrationOverlay, h, { kind: t === 'classification' ? 'reliability' : 'quantile',
        series: [V, ...picks].filter((mo) => mo && c.models.has(mo)).map((mo) => ({ id: mo, label: nm(mo), ours: mo === V, points: pts(mo) })) });
    }
  }

  /* ---------- Per table ---------- */
  function drawPerTable() {
    const body = reset(3);
    if (!PT) {
      body.appendChild(el('div', 'loading', 'Loading the per-table results…'));
      if (!ptLoading) { ptLoading = true; data.perTable().then((d) => { PT = d; if (alive && page === 3) { renderBar(3); draw(3); } }).catch((e) => { console.error(e); body.lastChild.textContent = 'The per-table results could not be loaded.'; }); }
      return;
    }
    const tabs = tablesOf();
    if (!S.ds || !tabs.includes(S.ds)) { S.ds = tabs[0]; renderBar(3); }
    const B = label(BENCHES, S.bench);
    const c1 = card(`valli’s place on every table · ${B} · ${S.ptask}`,
      `Place among the models compared (1 = best), from the average rank over the splits every model scored, ranked by ${S.ptask === 'classification' ? 'log loss' : 'CRPS'} as on the leaderboard. Darker = better. Click a cell to open that table below. “–” = the table cannot supply that many labelled rows.`);
    const h1 = el('div'); c1.appendChild(h1); body.appendChild(c1);
    mountChart(3, heatmap, h1, {
      rowHeader: 'Table', scale: ['1st', 'last'], selected: { row: S.ds, col: String(S.m) },
      rows: tabs.map((ds) => ({ id: ds, label: ds })), cols: MS.map((m) => ({ key: String(m), label: String(m) })),
      cells: Object.fromEntries(tabs.map((ds) => [ds, Object.fromEntries(MS.map((m) => {
        const r = PT.ranks.get(`${ds}|${m}|${S.field}`), x = r && r.r.get(V);
        if (!x) return [String(m), null];
        const n = r.r.size;
        return [String(m), { text: String(x[1]), of: String(n), f: (x[1] - 1) / Math.max(1, n - 1), tip: [`valli place ${x[1]} of ${n}`, `average rank ${x[0]} over ${r.units} splits`] }];
      }))])),
      onSelect: (ds, m) => { S.ds = ds; S.m = +m; renderBar(3); draw(3); },
    });
    const r = PT.ranks.get(`${S.ds}|${S.m}|${S.field}`), per = PT.per.get(`${S.ds}|${S.m}`);
    const cols = S.ptask === 'classification' ? ['auc', 'accuracy', 'logloss', 'brier', 'ece'] : ['r2', 'rmse_n', 'crps_n', 'mae', 'cal_err', 'cov90'];
    const c2 = card(`${S.ds} · ${S.m} labelled rows`, !r || !per ? `This table cannot supply ${S.m} labelled rows.`
      : `Ranked over the ${r.units} splits every compared model scored. Metric columns are each model’s mean over its own scored splits (“splits” column; 30 = all). Click a header to sort.`);
    body.appendChild(c2);
    if (!r || !per) return;
    const h2 = el('div'); c2.appendChild(h2);
    mountChart(3, sortTable, h2, {
      sort: 'place', nameAt: 2,
      columns: [{ key: 'place', label: 'Place', better: 'lower' }, { key: 'ar', label: 'Average rank', sortable: false },
        { key: 'group', label: 'Group', align: 'l', sortable: false, look: 'muted' },
        ...cols.map((k) => ({ key: k, label: MET[k][0], better: betterOf(k), markBest: true })), { key: 'n', label: 'Splits', sortable: false }],
      rows: [...r.r.entries()].map(([mo, [ar, p]]) => {
        const m = per.get(mo) || {};
        return { id: mo, label: nm(mo), ours: mo === V, cells: {
          place: { text: String(p), v: p, strong: p === 1 }, ar: { text: ar.toFixed(2) }, group: { text: GROUP(mo) },
          ...Object.fromEntries(cols.map((k) => [k, m[k] != null ? { text: fmt(k, m[k]), v: m[k] } : null])),
          n: { text: m.n != null ? String(m.n) : '–' },
        } };
      }),
    });
  }

  /* ================= pages ================= */
  const DRAW = [drawLeaderboard, drawAccuracy, drawCalibration, drawPerTable];
  let alive = true;
  function draw(p) { if (p >= 0 && slides[p] && !slides[p].hidden) DRAW[p](); }
  // a page change swaps the slide and its selections in place: nothing slides or moves
  const show = (i) => {
    i = Math.max(0, Math.min(slides.length - 1, i | 0)); if (i === page) return; page = i; dropdown.close();
    slides.forEach((s) => { s.hidden = +s.dataset.p !== i; });
    bars.forEach((b) => { b.hidden = +b.dataset.p !== i; });
    renderBar(i); draw(i);
  };
  show(opt.page);

  const api = host.__bx = {
    show,
    destroy() {
      alive = false; dropdown.destroy(); charts.forEach((list) => list.forEach((c) => c.destroy())); barBox.remove();
      host.innerHTML = ''; host.classList.remove('vxb'); delete host.dataset.mounted; delete host.__bx;
    },
  };
  return api;
}
