import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react';

import { SiteFooter, SiteHeader } from './Chrome';
import type { Nano, NanoManifest } from './nano/nano.js';
import { usePageMeta } from './seo';

/**
 * The playground, ported from the Claude Design file `Playground.dc.html`: a small table whose first two rows
 * are labelled context; Predict fills in the rest. The model is a 0.85M-parameter nanoTabPFN trained only on
 * synthetic tables (research/playground_nano), run in the browser by nano/nano.js; its weights (1.7 MB, fp16)
 * load when the page opens. Cells take any number to one decimal. Each prediction is the median of the model's
 * predictive distribution, unclamped, shown with a confidence: the model's probability that the true value lies
 * within ± half the gap between the two context labels of that median.
 */

const mono = "'Geist Mono', ui-monospace, monospace";
const label: CSSProperties = { fontFamily: "'Source Sans 3', system-ui, sans-serif", fontWeight: 600, textTransform: 'uppercase' };
const pad = 'clamp(16px, 4vw, 56px)';

const INIT = [[3.2, 7.4, 5.1], [8.3, 2.6, 6.0], [5.5, 4.8, 9.1]];
const INIT_LABELS = [3.0, 8.0];
const NAMES = ['Feature A', 'Feature B', 'Feature C', 'Feature D', 'Feature E'];
const MAX = 5; // rows and columns
const TICKS = 14, TICK_MS = 45; // the "Predicting…" scramble (the model itself takes tens of milliseconds)

// A row's prediction: the median of the model's distribution, and its confidence, the model's probability that
// the true value lies within ±half of it (null with equal context labels: no spread to measure it by).
type Pred = { y: number; conf: number | null; half: number };
// The confidence band, as a share of the gap between the two context labels. Calibrated on held-out synthetic
// tables (research/playground_nano/eval.py): the model's mean confidence 36.7%, labels inside 35.8%.
const BAND = 0.5;

// The model, loaded once per visit; a failed load is forgotten so the next Predict tries again.
let nanoP: Promise<{ nano: Nano; confidence: typeof import('./nano/nano.js').confidence }> | null = null;
function getNano() {
  nanoP ??= Promise.all([import('./nano/nano.js'), import('./data/playground-nano.json')])
    .then(([N, m]) => N.loadNano(m.default as NanoManifest).then((nano) => ({ nano, confidence: N.confidence })))
    .catch((e) => { nanoP = null; throw e; });
  return nanoP;
}

// Context rows keep their labels; every other row gets the model's median and confidence, unclamped.
function predictTable({ nano, confidence }: Awaited<ReturnType<typeof getNano>>, grid: number[][], labels: number[]): Pred[] {
  const { tied, rows } = nano.distributions(grid, labels);
  const half = BAND * Math.abs(labels[0] - labels[1]);
  return grid.map((_, i) => {
    if (i < 2) return { y: labels[i], conf: null, half };
    const d = rows[i - 2];
    return { y: d.quantile(0.5), conf: tied ? null : confidence(d, half), half };
  });
}

const rand1to10 = () => Math.round((1 + Math.random() * 9) * 10) / 10;
const round1 = (v: number) => Math.round(v * 10) / 10 + 0; // + 0: no "-0.0"
const fmt = (v: number) => round1(v).toFixed(1);
const INT_DIGITS = 7;
// What a cell accepts while typing: an optional minus sign, up to 7 digits and one decimal.
const sanitize = (s: string) => {
  const t = s.replace(',', '.').replace(/[^0-9.-]/g, '');
  const [int, ...dec] = t.replace(/-/g, '').split('.');
  return (t.startsWith('-') ? '-' : '') + int.slice(0, INT_DIGITS) + (dec.length ? '.' + dec.join('').slice(0, 1) : '');
};
// Select a cell's text on focus. select() also focuses, so only while the cell still has focus: otherwise a late
// timer pulls focus back from the next cell and its typing lands here.
const selectAll = (e: FocusEvent<HTMLInputElement>) => { const t = e.target; setTimeout(() => { if (document.activeElement === t) t.select(); }, 0); };
// A smaller font for numbers longer than `chars` characters, so they stay readable in their cell.
const fit = (text: string, size: number, chars: number) => (text.length > chars ? Math.max(11, (size * chars) / text.length) : size);

/** A number typed into a cell: applied as soon as it parses, rounded to one decimal. */
function NumIn({ value, draft, label, size, chars, onDraft, onCommit }: {
  value: number; draft: string | undefined; label: string; size: number; chars: number; onDraft: (s: string) => void; onCommit: () => void;
}) {
  const text = draft ?? fmt(value);
  return (
    <input type="text" inputMode="decimal" autoComplete="off" spellCheck={false} className="vx-pg-in" aria-label={label}
      value={text} onChange={(e) => onDraft(e.target.value)} onBlur={onCommit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onFocus={selectAll} style={{ fontSize: fit(text, size, chars) }} />
  );
}

const big: CSSProperties = { fontSize: 24, lineHeight: 1, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' };

export default function Playground() {
  usePageMeta('/playground');
  const [grid, setGrid] = useState(() => INIT.map((r) => r.slice()));
  const [labels, setLabels] = useState(INIT_LABELS);
  const [shown, setShown] = useState<Pred[] | null>(null);
  const [running, setRunning] = useState(false);
  const [stale, setStale] = useState(false);
  const [tick, setTick] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({}); // cell text being typed, keyed "i-j" or "L<i>"
  const [tiedShown, setTiedShown] = useState(false); // the shown predictions came from two equal labels
  const [loadFailed, setLoadFailed] = useState(false);
  const [vw, setVw] = useState(() => innerWidth); // phones (< 640px): compact cells, sticky prediction column
  const iv = useRef(0);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    scrollTo(0, 0);
    let alive = true, kill: (() => void) | undefined;
    const onResize = () => setVw(innerWidth);
    addEventListener('resize', onResize);
    getNano().catch((e) => console.error(e)); // fetch the weights now so the first Predict does not wait
    import('./fx/vine-art.js').then((V) => { if (alive && footerRef.current) kill = V.footerVines(footerRef.current); }).catch((e) => console.error(e));
    return () => { alive = false; removeEventListener('resize', onResize); kill?.(); clearInterval(iv.current); };
  }, []);

  const n = grid.length, m = grid[0].length;

  // Edit the grid; a change of shape drops the shown predictions, any other edit marks them outdated.
  const update = (fn: (g: number[][]) => void) => {
    const g = grid.map((r) => r.slice()); fn(g);
    const changedShape = g.length !== n || g[0].length !== m;
    setGrid(g);
    if (changedShape) { setShown(null); setStale(false); } else setStale(!!shown);
  };

  const setLabel = (i: number, nv: number) => {
    if (labels[i] === nv) return;
    const next = labels.slice(); next[i] = nv; setLabels(next); setStale(!!shown);
  };
  const setCell = (i: number, j: number, nv: number) => { if (grid[i] && grid[i][j] !== nv) update((g) => { g[i][j] = nv; }); };
  const apply = (k: string, nv: number) => {
    if (k[0] === 'L') setLabel(+k.slice(1), nv);
    else { const [i, j] = k.split('-').map(Number); setCell(i, j, nv); }
  };
  const draft = (k: string, raw: string) => {
    const t = sanitize(raw);
    setDrafts((d) => ({ ...d, [k]: t }));
    const nv = parseFloat(t);
    if (isFinite(nv)) apply(k, round1(nv));
  };
  const finish = (k: string) => {
    const t = drafts[k]; if (t == null) return;
    const nv = parseFloat(t);
    if (isFinite(nv)) apply(k, round1(nv));
    setDrafts((d) => { const c = { ...d }; delete c[k]; return c; });
  };

  // The scramble runs for TICKS frames, or until the model has loaded if that takes longer.
  const runPredict = () => {
    if (running) return;
    const g = grid, lb = labels;
    setRunning(true); setStale(false); setTick(0); setLoadFailed(false);
    let k = 0, target: Pred[] | null = null, failed = false;
    getNano().then((nano) => { target = predictTable(nano, g, lb); }).catch((e) => { console.error(e); failed = true; });
    clearInterval(iv.current);
    iv.current = window.setInterval(() => {
      k++;
      if (failed) { clearInterval(iv.current); setRunning(false); setTick(0); setLoadFailed(true); }
      else if (k >= TICKS && target) { clearInterval(iv.current); setRunning(false); setShown(target); setTiedShown(lb[0] === lb[1]); setTick(0); }
      else setTick(Math.min(k, TICKS - 1));
    }, TICK_MS);
  };

  const reset = () => {
    clearInterval(iv.current);
    setGrid(INIT.map((r) => r.slice())); setLabels(INIT_LABELS); setShown(null); setRunning(false); setStale(false); setDrafts({});
    setTiedShown(false); setLoadFailed(false);
  };

  // Column widths: phones fit three features and the prediction on screen; more columns scroll sideways under
  // the prediction column, which stays put (sticky) so the result is always visible.
  const narrow = vw < 640, tiny = vw < 380;
  const RW = narrow ? 40 : 48, FW = tiny ? 54 : narrow ? 62 : 140, PW = tiny ? 108 : narrow ? 118 : 200;
  const gridCols = `${RW}px repeat(${m}, minmax(${FW}px, 1fr)) minmax(${PW}px, 1.2fr)`;
  const cellSize = narrow ? 19 : 24;
  const stick: CSSProperties = { position: 'sticky', right: 0, zIndex: 1 };
  const predictLabel = running ? 'Predicting…' : stale ? 'Predict again' : shown ? 'Predicted' : 'Predict';
  // cell shading: a value's place between its column's smallest and largest
  const colLo = grid[0].map((_, j) => Math.min(...grid.map((r) => r[j]))), colHi = grid[0].map((_, j) => Math.max(...grid.map((r) => r[j])));
  const shade = (v: number, j: number) => (colHi[j] > colLo[j] ? (v - colLo[j]) / (colHi[j] - colLo[j]) : 0.5);
  // the "Predicting…" scramble: numbers around the context labels
  const lo = Math.min(labels[0], labels[1]), gap = Math.abs(labels[0] - labels[1]) || Math.max(1, Math.abs(lo) / 10);
  const scramble = (i: number) => fmt(lo - gap / 2 + (((tick * 37 + i * 53) % 90) / 89) * 2 * gap);

  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh' }}>
      <SiteHeader page="playground" />

      <section style={{ padding: `84px ${pad} 28px`, background: 'radial-gradient(120% 80% at 50% 0%, #dedcd7 0%, #ebeae5 45%, #f6f5f2 85%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 5vw, 64px)', lineHeight: 1.04, fontWeight: 500, letterSpacing: '-0.035em' }}>Enter a value. Watch it <span style={{ color: '#2e5c36' }}>predict.</span></h1>
        </div>
      </section>

      <section style={{ padding: `8px ${pad} clamp(88px, 10vw, 140px)` }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: Math.max(narrow ? 0 : 760, RW + m * FW + PW), maxWidth: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, ...label, fontSize: 12, letterSpacing: '.08em', color: '#6c6963' }}>
                <span>{n} rows × {m} columns</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button type="button" className="vx-pg-btn vx-pg-add" disabled={n >= MAX}
                  onClick={() => update((g) => g.push(Array.from({ length: m }, rand1to10)))}
                  style={{ cursor: n < MAX ? 'pointer' : 'not-allowed', opacity: n < MAX ? 1 : 0.4 }}>
                  <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>Row
                </button>
                <button type="button" className="vx-pg-btn vx-pg-add" disabled={m >= MAX}
                  onClick={() => update((g) => g.forEach((r) => r.push(rand1to10())))}
                  style={{ cursor: m < MAX ? 'pointer' : 'not-allowed', opacity: m < MAX ? 1 : 0.4 }}>
                  <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>Column
                </button>
                <button type="button" className="vx-pg-btn vx-pg-ghost" onClick={() => update((g) => g.forEach((r) => r.forEach((_, j) => { r[j] = rand1to10(); })))} style={{ cursor: 'pointer' }}>Randomize</button>
                <button type="button" className="vx-pg-btn vx-pg-ghost" onClick={reset} style={{ cursor: 'pointer' }}>Reset</button>
              </div>
            </div>

            <div style={{ overflowX: 'auto', border: '1.5px solid #141414', background: '#f9f8f5', boxShadow: '0 34px 70px -46px rgba(20,20,20,.45)' }}>
              <div style={{ minWidth: RW + m * FW + PW }}>
                <div style={{ display: 'grid', gridTemplateColumns: gridCols, borderBottom: '1.5px solid #141414', background: '#ecebe6' }}>
                  <div style={{ padding: '12px 10px' }} />
                  {NAMES.slice(0, m).map((name, j) => (
                    <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: narrow ? '10px 6px 10px 9px' : '10px 12px', borderLeft: '1px solid #d6d4ce', ...label, fontSize: 11, letterSpacing: '.1em' }}>
                      <span>{narrow ? name.replace('Feature ', '') : name}</span>
                      <button type="button" className="vx-pg-x" aria-label="Remove column" title="Remove column"
                        onClick={() => { if (m > 1) update((g) => g.forEach((r) => r.splice(m - 1, 1))); }}
                        style={{ visibility: m > 1 && j === m - 1 ? 'visible' : 'hidden' }}>×</button>
                    </div>
                  ))}
                  <div style={{ ...stick, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: narrow ? '10px 12px' : '10px 16px', background: '#141414', color: '#f6f5f2', ...label, fontSize: 11, letterSpacing: '.1em' }}><span>Prediction</span></div>
                </div>

                {grid.map((r, i) => {
                  const context = i < 2;
                  const sp = shown && shown[i];
                  const scr = running && !context;
                  const pred = scr ? scramble(i) : sp ? fmt(sp.y) : '—';
                  const conf = scr || !sp ? '' : sp.conf == null ? '—' : Math.round(sp.conf * 100) + '%';
                  const confW = scr ? Math.round((tick / TICKS) * 100) : sp && sp.conf != null ? sp.conf * 100 : 0;
                  const confTitle = sp && !scr
                    ? sp.conf == null ? 'Both context labels are equal, so there is no spread to measure confidence by.'
                      : `Confidence ${conf}: the model's probability that the true value is within ±${fmt(sp.half)} of ${pred} (half the gap between the two context labels).`
                    : "Confidence: the model's probability that the true value is within ± half the gap between the two context labels.";
                  return (
                    <div key={i} className="vx-pg-row" style={{ display: 'grid', gridTemplateColumns: gridCols, borderBottom: i === 1 ? '1.5px solid #141414' : '1px solid #dcdad4' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '6px 4px', fontFamily: mono, fontSize: 11, color: '#8f8b84' }}>
                        <span>{String(i + 1).padStart(2, '0')}</span><span style={{ fontSize: narrow ? 7.5 : 8.5, letterSpacing: narrow ? '.04em' : '.1em', color: '#141414' }}>{context ? (narrow ? 'CTX' : 'CONTEXT') : ''}</span>
                        <button type="button" className="vx-pg-x" aria-label="Remove row" title="Remove row"
                          onClick={() => { if (!context && n > 3) update((g) => g.splice(i, 1)); }}
                          style={{ visibility: !context && n > 3 ? 'visible' : 'hidden' }}>×</button>
                      </div>
                      {r.map((v, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', padding: narrow ? '10px 6px' : '10px 14px', borderLeft: '1px solid #e3e1dc', background: context ? `rgba(20,20,20,${(0.028 + shade(v, j) * 0.072).toFixed(3)})` : `rgba(20,20,20,${(0.023 + shade(v, j) * 0.099).toFixed(3)})`, transition: 'background .2s' }}>
                          <NumIn value={v} draft={drafts[`${i}-${j}`]} label={`${NAMES[j]}, row ${i + 1}`} size={cellSize} chars={narrow ? 4 : 8}
                            onDraft={(t) => draft(`${i}-${j}`, t)} onCommit={() => finish(`${i}-${j}`)} />
                        </div>
                      ))}
                      {context ? (
                        <div style={{ ...stick, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4, padding: narrow ? '10px 12px 7px' : '10px 16px 7px', borderLeft: '1.5px solid #141414', background: '#f9f8f5' }}>
                          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ ...label, fontSize: 9.5, letterSpacing: '.1em', color: '#6c6963' }}>Context label</span>
                          </div>
                          <NumIn value={labels[i]} draft={drafts['L' + i]} label={`Context label, row ${i + 1}`} size={narrow ? 19 : 22} chars={tiny ? 7 : narrow ? 8 : 11}
                            onDraft={(t) => draft('L' + i, t)} onCommit={() => finish('L' + i)} />
                        </div>
                      ) : (
                        <div style={{ ...stick, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 7, padding: narrow ? '10px 12px' : '10px 16px', borderLeft: '1.5px solid #141414', background: stale && !running ? '#f3f2ee' : '#ecebe6', color: stale && !running ? 'rgba(20,20,20,.45)' : undefined, transition: 'background .3s, color .3s' }}>
                          <span style={{ ...big, fontSize: fit(pred, narrow ? 22 : 26, tiny ? 7 : narrow ? 8 : 11), whiteSpace: 'nowrap' }}>{pred}</span>
                          <div title={confTitle} style={{ display: 'flex', alignItems: 'center', gap: narrow ? 6 : 8, ...label, fontSize: 10, letterSpacing: '.08em', color: '#6c6963' }}>
                            <span>Conf.</span>
                            <div style={{ flex: 1, minWidth: 16, height: 4, background: '#d6d4ce' }}>
                              <div style={{ height: 4, width: confW + '%', background: '#141414', transition: 'width .35s cubic-bezier(.2,.7,.2,1)' }} />
                            </div>
                            <span style={{ color: '#141414', minWidth: '3ch', textAlign: 'right', fontVariantNumeric: 'tabular-nums', letterSpacing: 0 }}>{conf}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px 24px' }}>
              <div style={{ flex: '1 1 320px', maxWidth: '62ch', fontSize: 13.5, lineHeight: 1.5, color: '#6c6963' }}>
                {loadFailed && <p style={{ margin: '0 0 8px', color: '#141414' }}>The model could not be loaded. Check your connection and press Predict to try again.</p>}
                {tiedShown && shown && <p style={{ margin: '0 0 8px', color: '#141414' }}>Both context labels are equal, so the model has no spread to scale by: it predicts that value for every row, with no confidence.</p>}
                <p style={{ margin: 0 }}>The first two rows are context: type their features and labels, then press Predict. Any numbers work, to one decimal. The model learns from them and predicts each row below. Its confidence is its own probability that the true value lies within ± half the gap between the two context labels. Up to 5 rows × 5 columns. The model is a 0.85M-parameter transformer trained only on synthetic tables, running in your browser.</p>
              </div>
              <button type="button" onClick={runPredict} className="vx-pg-btn vx-pg-predict"
                style={{ cursor: 'pointer', gap: 9, padding: '12px 24px', fontWeight: 600, boxShadow: stale || !shown ? '0 0 0 4px rgba(20,20,20,.14)' : 'none' }}>
                <span>{predictLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter page="playground" footerRef={footerRef} />
    </div>
  );
}
