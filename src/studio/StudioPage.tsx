import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ApiError, api, UnauthorizedError, UnreachableError, type Me } from '../signin/api';
import type { Vine } from '../site/fx/vine-art.js';
import { Logo } from '../site/Logo';
import { usePageMeta } from '../site/seo';
import { bakeState, PREDICT_MODELS, SAMPLES, studioApi, type BakeState, type ModelKey, type Prediction, type PredictModel, type Result, type RowPage, type Run, type SampleId } from './api';
import { openPdf, rawText, type PdfView, type Raw } from './raw';
import { ACCEPT, csvName, isMissing, readTable, tableFromPdf, tableFromRun, TableReadError, toCsv, type Table } from './table';
import { AnvayahIcon, AnvayahMain, useAnvayah } from './anvayah';
import { Arrow, Dots, RawView } from './ui';
import './studio.css';

/**
 * The Studio, ported from the Claude Design file `Studio.dc.html`: the page "Get access" leads to once signed in.
 *
 * Projects (sidebar, under Tvarita): each holds one table, which lives on the server as a run, with its own bake
 * and predictions. A bake runs on the server, so it carries on while you work in another project.
 * Table (middle): a file is read in the browser (CSV, TSV, JSON) or, for a PDF, one page of it is read by Anvayah on
 * the server (the whole page is the table; the user picks the page) and shown. Excel and spreadsheets are not
 * supported yet. The table is then uploaded as the project's run.
 * Controls (right): the column to predict and the model. Valli bakes a model for the table (a Valli build) and
 * predicts with it; TabICL, TabPFN and Kumo-large predict straight away. Predictions are the backend's: for the
 * held-out rows (30% of the rows with a value), each compared with its real value.
 *
 * This browser remembers the projects (names, and the run each one's table is on), so a reload, even mid-bake,
 * brings them back from the server.
 */

type FileInfo = { name: string; size: number; ext: string; sample: boolean };
type Bake = { kind: 'idle' } | { kind: 'starting' } | BakeState;
type Pred =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; result: Result; page: RowPage; all: Prediction[]; model: PredictModel; target: string }
  | { kind: 'failed'; msg: string };
type Upload = { kind: 'idle' | 'sending' } | { kind: 'failed'; msg: string };
type Project = {
  id: string; name: string;
  file: FileInfo | null; pickErr: string;
  /** loading: being loaded back from the server after a reload */
  parse: 'idle' | 'parsing' | 'loading' | 'failed' | 'done'; parseMsg: string;
  /** the PDF page Anvayah reads (1-based); only used for a PDF */
  page: number;
  /** the file as it is, shown (dulled) until Anvayah has read it; null for a table loaded back from the server */
  raw: Raw | null;
  /** the parsed table is sweeping in over the raw file */
  reveal: boolean;
  table: Table | null;
  /** the run this project's table is on; set as soon as it is known (before `run` arrives, when loading back) */
  runId: string | null;
  run: Run | null;
  upload: Upload;
  target: string; syncing: boolean; targetErr: string;
  model: PredictModel;
  bake: Bake; bakeTarget: string; bakeT0: number;
  pred: Pred;
};
type Studio = { order: string[]; active: string; seq: number; proj: Record<string, Project> };

const POLL_MS = 5000;
/** The shortest time "Anvayah is reading…" is shown. */
const MIN_READ_MS = 900;
const SHOW_ROWS = 200;
/** The widest a column of the table preview gets, px; content beyond it wraps. */
const COL_MAX = 280;
const VINE = 'M4 30C40 18 70 38 110 26S180 16 220 28S300 36 336 22';
const GONE = 'This project’s table is no longer on the server. Vallix keeps your 20 latest tables, and none after a restart. Add it again.';

const blank = (id: string, name: string): Project => ({
  id, name, file: null, pickErr: '', parse: 'idle', parseMsg: '', page: 1, raw: null, reveal: false, table: null, runId: null, run: null, upload: { kind: 'idle' },
  target: '', syncing: false, targetErr: '', model: 'valli', bake: { kind: 'idle' }, bakeTarget: '', bakeT0: 0, pred: { kind: 'idle' },
});
const firstStudio = (): Studio => ({ order: ['p1'], active: 'p1', seq: 1, proj: { p1: blank('p1', 'Project 1') } });
const isBaking = (b: Bake) => b.kind === 'starting' || b.kind === 'queued' || b.kind === 'running';

const num = (n: number) => n.toLocaleString('en-US');
const size = (b: number) => (b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB');
const mmss = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const sentence = (s: string) => { const t = s.trim(); return t ? t[0].toUpperCase() + t.slice(1) + (/[.!?)]$/.test(t) ? '' : '.') : t; };
const waitText = (s: number) => (s < 90 ? `${Math.ceil(s)} seconds` : s < 5400 ? `${Math.ceil(s / 60)} minutes` : `${Math.round(s / 3600)} hours`);

// ------------------------------------------------------------------ what this browser remembers
// A per-viewer convenience: if storage is unavailable the Studio works the same, it just starts empty after a reload.
type Saved = { seq: number; active: string; projects: { id: string; name: string; runId: string | null; file: FileInfo | null; bakeT0: number }[] };
const storeKey = (email: string) => 'vallix.studio.v1:' + email.toLowerCase();

function loadSaved(email: string): Saved | null {
  try {
    const raw = localStorage.getItem(storeKey(email));
    if (!raw) return null;
    const s = JSON.parse(raw) as Record<string, unknown>;
    if (!s || !Array.isArray(s.projects)) return null;
    const seen = new Set<string>();
    const projects: Saved['projects'] = [];
    for (const x of s.projects as Record<string, unknown>[]) {
      if (!x || typeof x.id !== 'string' || !/^p\d{1,6}$/.test(x.id) || seen.has(x.id) || typeof x.name !== 'string') continue;
      seen.add(x.id);
      const f = x.file as Record<string, unknown> | null;
      const file = f && typeof f.name === 'string' && typeof f.size === 'number' && typeof f.ext === 'string'
        ? { name: f.name.slice(0, 200), size: f.size, ext: f.ext.slice(0, 8), sample: f.sample === true } : null;
      const runId = typeof x.runId === 'string' && /^[0-9a-f]{32}$/.test(x.runId) ? x.runId : null;
      projects.push({ id: x.id, name: x.name.slice(0, 80), runId, file, bakeT0: typeof x.bakeT0 === 'number' && Number.isFinite(x.bakeT0) ? x.bakeT0 : 0 });
    }
    if (!projects.length) return null;
    const seq = Math.max(Number(s.seq) || 0, ...projects.map((q) => Number(q.id.slice(1))));
    return { seq, active: typeof s.active === 'string' && seen.has(s.active) ? s.active : projects[0].id, projects };
  } catch {
    return null;
  }
}

export default function StudioPage() {
  usePageMeta('/studio');
  const navigate = useNavigate();

  // ---------------------------------------------------------------- who is signed in
  const [me, setMe] = useState<Me | null>(null);
  const [gate, setGate] = useState<'checking' | 'ok' | 'unreachable'>('checking');
  const [attempt, setAttempt] = useState(0);
  /** Read the user again, for the credits shown in the header (after a PDF page was paid for, or refused). */
  const refreshMe = useCallback(() => { api.me().then(setMe).catch(() => { /* the next call will say what is wrong */ }); }, []);
  useEffect(() => {
    let alive = true;
    api.me()
      .then((m) => { if (alive) { setMe(m); setGate('ok'); } })
      .catch((e) => {
        if (!alive) return;
        if (e instanceof UnauthorizedError) navigate('/login', { replace: true });
        else setGate('unreachable');
      });
    return () => { alive = false; };
  }, [attempt, navigate]);

  /** A user-facing sentence for an API failure; a lost session goes back to sign-in. */
  const explain = useCallback((e: unknown): string => {
    if (e instanceof UnauthorizedError) { navigate('/login', { replace: true }); return 'Your session ended. Sign in again.'; }
    if (e instanceof UnreachableError) return 'The Vallix service isn’t answering. Try again in a minute.';
    if (e instanceof ApiError && e.status === 404) return GONE;
    if (e instanceof ApiError) return sentence(e.message) + (e.status === 429 && e.retryAfter ? ` Try again in ${waitText(e.retryAfter)}.` : '');
    console.error(e);
    return 'Something went wrong. Try again.';
  }, [navigate]);

  const signOut = async () => {
    try { await api.logout(); } catch { /* the session is gone either way */ }
    navigate('/login', { replace: true });
  };

  // ---------------------------------------------------------------- model servers answering right now
  const [available, setAvailable] = useState<ModelKey[] | null>(null);
  useEffect(() => {
    if (gate !== 'ok') return;
    let alive = true;
    studioApi.modelStatus().then((s) => { if (alive) setAvailable(s.available); }).catch(() => { /* unknown: offer them all */ });
    return () => { alive = false; };
  }, [gate]);

  // ---------------------------------------------------------------- projects
  const [S, setS] = useState<Studio>(firstStudio);
  const [loaded, setLoaded] = useState(false);
  const [drag, setDrag] = useState(false);
  /** which product's playground is open: Tvarita (predictions) or Anvayah (table structure from a PDF) */
  const [section, setSection] = useState<'tvarita' | 'anvayah'>('tvarita');
  const anv = useAnvayah(explain, refreshMe);
  const [now, setNow] = useState(() => Date.now());
  const files = useRef<Record<string, File | null>>({}); // the file chosen in each project (this session only)
  const pdfs = useRef<Record<string, PdfView | null>>({}); // the opened PDF of each project (this session only)
  const gens = useRef<Record<string, number>>({});       // bumped when a project's table is replaced: late answers are dropped
  const polls = useRef<Record<string, number>>({});      // a running bake's status poll, per project
  const genOf = (pid: string) => gens.current[pid] ?? 0;

  const patch = useCallback((pid: string, f: Partial<Project> | ((p: Project) => Partial<Project>)) => {
    setS((s) => {
      const p = s.proj[pid];
      if (!p) return s;
      return { ...s, proj: { ...s.proj, [pid]: { ...p, ...(typeof f === 'function' ? f(p) : f) } } };
    });
  }, []);
  const stopPoll = useCallback((pid: string) => { clearInterval(polls.current[pid]); delete polls.current[pid]; }, []);
  useEffect(() => {
    const all = polls.current;
    return () => Object.values(all).forEach((t) => clearInterval(t));
  }, []);

  /** Watch a running bake: the server reports it only through the run's result, so read the run every few seconds. */
  const followBake = useCallback((pid: string, id: string, g: number) => {
    stopPoll(pid);
    polls.current[pid] = window.setInterval(async () => {
      try {
        const r = await studioApi.getRun(id);
        if ((gens.current[pid] ?? 0) !== g) { stopPoll(pid); return; }
        const st = bakeState(r.result);
        if (!st) { stopPoll(pid); patch(pid, { run: r, bake: { kind: 'failed', reason: 'Lost track of the bake. Press Bake your model to check on it.' } }); return; }
        patch(pid, { run: r, bake: st });
        if (st.kind === 'done' || st.kind === 'failed') stopPoll(pid);
      } catch (e) {
        if (e instanceof UnauthorizedError || (e instanceof ApiError && e.status === 404)) { stopPoll(pid); patch(pid, { bake: { kind: 'failed', reason: explain(e) } }); }
        // otherwise a missed poll: the next one tries again
      }
    }, POLL_MS);
  }, [explain, patch, stopPoll]);

  /** Load a project's table, bake and predictions back from its run (after a reload). */
  const restore = useCallback(async (pid: string, runId: string, file: FileInfo) => {
    const g = gens.current[pid] ?? 0;
    try {
      const [r, page] = await Promise.all([studioApi.getRun(runId), studioApi.rows(runId, 0, SHOW_ROWS)]);
      const st = bakeState(r.result);
      const res = r.result;
      const pred: Pred = res && res.n_predictions > 0
        ? { kind: 'done', result: res, page, all: await studioApi.allPredictions(runId), model: res.model, target: r.target }
        : { kind: 'idle' };
      if ((gens.current[pid] ?? 0) !== g) return;
      patch(pid, (p) => ({
        parse: 'done', table: tableFromRun(r.columns, page, file.name, file.sample), run: r, target: r.target,
        model: res ? res.model : p.model, bake: st ?? (r.valli_baked ? { kind: 'done' } : { kind: 'idle' }), bakeTarget: st || r.valli_baked ? r.target : '', bakeT0: p.bakeT0, pred,
      }));
      if (st && (st.kind === 'queued' || st.kind === 'running')) followBake(pid, runId, g);
    } catch (e) {
      if ((gens.current[pid] ?? 0) !== g) return;
      if (e instanceof ApiError && e.status === 404) patch(pid, { file: null, runId: null, parse: 'idle', pickErr: GONE });
      else patch(pid, { parse: 'failed', parseMsg: 'Your table couldn’t be loaded. ' + explain(e) });
    }
  }, [explain, followBake, patch]);

  // bring back the projects this browser remembers, once signed in
  const restored = useRef(false);
  useEffect(() => {
    if (gate !== 'ok' || !me || restored.current) return;
    restored.current = true;
    const saved = loadSaved(me.email);
    if (!saved) { setLoaded(true); return; }
    const proj: Record<string, Project> = {};
    for (const q of saved.projects) {
      const back = !!(q.runId && q.file);
      proj[q.id] = { ...blank(q.id, q.name), file: back ? q.file : null, runId: back ? q.runId : null, parse: back ? 'loading' : 'idle', bakeT0: q.bakeT0 };
    }
    setS({ order: saved.projects.map((q) => q.id), active: saved.active, seq: saved.seq, proj });
    setLoaded(true);
    const toLoad = saved.projects.filter((q) => q.runId && q.file);
    if (!toLoad.length) return;
    studioApi.history()
      .then((h) => {
        const live = new Set(h.map((r) => r.id));
        for (const q of toLoad) {
          if (live.has(q.runId!)) void restore(q.id, q.runId!, q.file!);
          else patch(q.id, { file: null, runId: null, parse: 'idle', pickErr: GONE });
        }
      })
      .catch((e) => { const msg = 'Your table couldn’t be loaded. ' + explain(e); for (const q of toLoad) patch(q.id, { parse: 'failed', parseMsg: msg }); });
  }, [gate, me, explain, patch, restore]);

  // remember the projects
  useEffect(() => {
    if (!loaded || !me) return;
    const data: Saved = {
      seq: S.seq, active: S.active,
      projects: S.order.map((id) => {
        const q = S.proj[id];
        return { id, name: q.name, runId: q.runId, file: q.runId ? q.file : null, bakeT0: isBaking(q.bake) ? q.bakeT0 : 0 };
      }),
    };
    try { localStorage.setItem(storeKey(me.email), JSON.stringify(data)); } catch { /* private mode or full storage */ }
  }, [S, loaded, me]);

  const cur = S.proj[S.active] ?? S.proj[S.order[0]];
  const pid = cur.id;

  const newProject = () => {
    setDrag(false);
    setS((s) => {
      const n = s.seq + 1, id = 'p' + n;
      return { ...s, seq: n, order: [...s.order, id], active: id, proj: { ...s.proj, [id]: blank(id, 'Project ' + n) } };
    });
  };
  const switchTo = (id: string) => { setDrag(false); setSection('tvarita'); setS((s) => (s.proj[id] ? { ...s, active: id } : s)); };

  // ---------------------------------------------------------------- the table
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = (id: string, fields: Partial<Project>) => {
    gens.current[id] = genOf(id) + 1;
    stopPoll(id);
    pdfs.current[id]?.destroy();
    pdfs.current[id] = null;
    patch(id, {
      parse: 'idle', parseMsg: '', raw: null, reveal: false, table: null, runId: null, run: null, upload: { kind: 'idle' }, target: '', syncing: false, targetErr: '',
      bake: { kind: 'idle' }, bakeTarget: '', bakeT0: 0, pred: { kind: 'idle' }, ...fields,
    });
  };

  const sendTable = async (id: string, t: Table) => {
    const g = genOf(id);
    patch(id, { upload: { kind: 'sending' } });
    try {
      const r = await studioApi.createRun(toCsv(t), csvName(t.name));
      if (g === genOf(id)) patch(id, { run: r, runId: r.id, upload: { kind: 'idle' } });
    } catch (e) {
      if (g === genOf(id)) patch(id, { upload: { kind: 'failed', msg: explain(e) } });
    }
  };

  /** `sweep`: the table comes in over the raw file (a table read from a file; a sample comes from the server, openSample). */
  const shown = (id: string, t: Table, sweep = false) => {
    patch(id, { parse: 'done', table: t, reveal: sweep, target: t.columns[t.columns.length - 1].name });
    void sendTable(id, t);
  };

  const pick = (f: File | undefined | null) => {
    setDrag(false);
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (!ACCEPT.includes(ext)) { patch(pid, { pickErr: 'That file type isn’t supported. Use CSV, JSON, Excel, a spreadsheet or PDF.' }); return; }
    files.current[pid] = f;
    reset(pid, { file: { name: f.name, size: f.size, ext, sample: false }, pickErr: '', page: 1, raw: { kind: 'loading' } });
    // the file as it is, before Anvayah reads it
    const live = () => files.current[pid] === f;
    const none = (note: string): Raw => ({ kind: 'none', note });
    const shownRaw = (raw: Raw) => { if (live()) patch(pid, { raw }); };
    if (ext === 'pdf') {
      openPdf(f).then(async (v) => {
        if (!live()) { v.destroy(); return; }
        pdfs.current[pid] = v;
        shownRaw(await v.render(1));
      }).catch(() => shownRaw(none('This PDF couldn’t be opened for a raw view here. Anvayah may still be able to read it.')));
    } else if (['csv', 'tsv', 'json'].includes(ext)) {
      rawText(f, ext === 'json').then(shownRaw).catch(() => shownRaw(none('This file couldn’t be opened for a raw view here.')));
    } else {
      shownRaw(none('A raw view of .' + ext + ' files isn’t available.'));
    }
  };

  /** Show another page of the open PDF (the page Anvayah will read), keeping the old one until the new one is drawn. */
  const choosePage = (n: number) => {
    const id = pid, f = files.current[id], v = pdfs.current[id], total = v?.total ?? 100000;
    const page = Math.min(total, Math.max(1, Math.floor(n) || 1));
    patch(id, { page });
    if (v && f) v.render(page).then((raw) => { if (files.current[id] === f) patch(id, { raw }); }).catch(() => {});
  };

  const preview = async () => {
    const id = pid, f = files.current[id];
    if (!f) return;
    const g = genOf(id);
    patch(id, { parse: 'parsing' });
    const t0 = performance.now();
    try {
      const isPdf = cur.file?.ext === 'pdf';
      const t = isPdf ? tableFromPdf(await studioApi.parsePdf(f, cur.page), f.size) : await readTable(f);
      // a quick read still gets its moment, so the scan is seen starting from the raw file
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_READ_MS - (performance.now() - t0))));
      if (g === genOf(id)) shown(id, t, true);
      if (isPdf) refreshMe();
    } catch (e) {
      if (cur.file?.ext === 'pdf') refreshMe();
      if (g !== genOf(id)) return;
      if (cur.file?.ext === 'pdf') { patch(id, { parse: 'failed', parseMsg: 'Anvayah couldn’t read this page. ' + explain(e) }); return; }
      const code = e instanceof TableReadError ? e.code : 'unreadable';
      patch(id, {
        parse: 'failed',
        parseMsg: code === 'backend' ? 'Reading Excel and spreadsheet files isn’t supported yet. For now, save the table as CSV or JSON, or try a sample table.'
          : code === 'empty' ? 'No rows were found in this file.'
          : 'This file couldn’t be read. Check that it’s a CSV or JSON table.',
      });
    }
  };

  /** Open a sample: the server makes its run (its "?" rows are what gets predicted) with Valli's model baked in advance. */
  const openSample = async (sid: SampleId) => {
    const smp = SAMPLES.find((x) => x.id === sid)!;
    const id = pid;
    files.current[id] = null;
    reset(id, { file: { name: smp.file, size: 0, ext: 'csv', sample: true }, pickErr: '', parse: 'loading' });
    const g = genOf(id);
    try {
      const r = await studioApi.createSampleRun(sid);
      const page = await studioApi.rows(r.id, 0, SHOW_ROWS);
      if (g !== genOf(id)) return;
      patch(id, {
        parse: 'done', table: tableFromRun(r.columns, page, smp.file, true), run: r, runId: r.id, target: r.target, model: 'valli',
        bake: r.valli_baked ? { kind: 'done' } : { kind: 'idle' }, bakeTarget: r.valli_baked ? r.target : '',
      });
    } catch (e) {
      if (g === genOf(id)) patch(id, { parse: 'failed', parseMsg: 'The sample couldn’t be opened. ' + explain(e) });
    }
  };
  const sampleButtons = (style?: CSSProperties) => SAMPLES.map((x) => (
    <button key={x.id} type="button" className="st-btn st-light" onClick={() => void openSample(x.id)} title={x.note} style={style}>Sample: {x.name.toLowerCase()}</button>
  ));

  // ---------------------------------------------------------------- state of the open project
  const { file, table, run, upload, target, syncing, bake, pred } = cur;
  const baking = isBaking(bake);
  const busy = baking || pred.kind === 'running' || syncing || upload.kind === 'sending' || cur.parse === 'parsing' || cur.parse === 'loading';
  // the server runs one inference per user at a time: while another project's runs, this one waits
  const other = S.order.map((id) => S.proj[id]).find((q) => q.id !== pid && (q.pred.kind === 'running' || q.bake.kind === 'starting'));
  const baked = bake.kind === 'done' && cur.bakeTarget === target;
  const chosen = PREDICT_MODELS.find((m) => m.id === cur.model) ?? PREDICT_MODELS[0];

  // ---------------------------------------------------------------- column to predict
  const chooseTarget = async (name: string) => {
    if (name === target || busy) return;
    if (baked && !run?.predict_only && !window.confirm(`Valli baked a model for predicting ${target}. Predicting ${name} instead discards that model, and baking a new one takes about 30 minutes. Change the column?`)) return;
    const id = pid, g = genOf(id), r0 = run;
    // the server drops a run's result and bake when its target changes
    patch(id, { target: name, targetErr: '', pred: { kind: 'idle' }, bake: { kind: 'idle' }, bakeTarget: '' });
    if (!r0) return;
    patch(id, { syncing: true });
    try {
      const r = await studioApi.setTarget(r0.id, name);
      if (g === genOf(id)) patch(id, { run: r, syncing: false, ...(r.valli_baked ? { bake: { kind: 'done' as const }, bakeTarget: r.target } : {}) });
    } catch (e) {
      if (g === genOf(id)) patch(id, { targetErr: explain(e), syncing: false });
    }
  };

  // ---------------------------------------------------------------- Valli: bake
  const startBake = async () => {
    if (!run || busy || other) return;
    const id = pid, g = genOf(id), runId = run.id;
    patch(id, { bake: { kind: 'starting' }, bakeTarget: target, bakeT0: Date.now(), pred: { kind: 'idle' } });
    setNow(Date.now());
    try {
      const out = await studioApi.infer(runId, 'valli');
      if (g !== genOf(id)) return;
      const first = bakeState(out.result);
      patch(id, (p) => ({ run: p.run && p.run.id === runId ? { ...p.run, result: out.result } : p.run, bake: first ?? { kind: 'failed', reason: 'The bake didn’t start. Try again.' } }));
      if (first && (first.kind === 'queued' || first.kind === 'running')) followBake(id, runId, g);
    } catch (e) {
      if (g === genOf(id)) patch(id, { bake: { kind: 'failed', reason: explain(e) } });
    }
  };

  useEffect(() => {
    if (!baking) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [baking]);

  // the vine that grows with the open project's bake
  const vineRef = useRef<SVGSVGElement>(null);
  const vine = useRef<Vine | null>(null);
  const bakeP = bake.kind === 'running' ? bake.progress : 0;
  useEffect(() => {
    if (!baking) return;
    let alive = true;
    import('../site/fx/vine-art.js').then((m) => {
      if (!alive || !vineRef.current || vine.current) return;
      vine.current = m.growVine(vineRef.current, VINE, { seed: 7, w0: 3.4, w1: 1.6, twine: false, leafSize: [7, 11], leafEvery: [20, 28], curlProb: 0.45, tendrilProb: 0.45 });
    }).catch((e) => console.error(e));
    return () => { alive = false; vine.current?.destroy(); vine.current = null; };
  }, [baking, pid]);
  useEffect(() => { vine.current?.setLen(vine.current.L * Math.max(0.03, bakeP)); }, [bakeP, now, pid]);

  // ---------------------------------------------------------------- Tvarita: predict
  const modelDown = !!chosen.key && available !== null && !available.includes(chosen.key);
  const ready = !!run && run.target === target && run.compatible && !syncing;
  const predictOff = !ready || busy || !!other || !chosen.key || (!!chosen.needsBake && !baked) || modelDown;

  const predict = async () => {
    const key = chosen.key;
    if (!run || !key || predictOff) return;
    const id = pid, g = genOf(id), runId = run.id, tgt = target, mdl = cur.model;
    patch(id, { pred: { kind: 'running' } });
    try {
      let result = run.result;
      // a finished bake already holds Valli's predictions; anything else is a new inference
      if (!(key === 'valli' && result?.model === 'valli' && result.n_predictions > 0)) {
        const fresh = (await studioApi.infer(runId, key)).result;
        if (g !== genOf(id)) return;
        result = fresh;
        patch(id, (p) => ({ run: p.run && p.run.id === runId ? { ...p.run, result: fresh } : p.run }));
      }
      const [page, all] = await Promise.all([studioApi.rows(runId, 0, SHOW_ROWS), studioApi.allPredictions(runId)]);
      if (g !== genOf(id) || !result) return;
      patch(id, { pred: { kind: 'done', result, page, all, model: mdl, target: tgt } });
    } catch (e) {
      if (g === genOf(id)) patch(id, { pred: { kind: 'failed', msg: explain(e) } });
    }
  };

  // ---------------------------------------------------------------- what the table shows
  const P = pred.kind === 'done' && pred.target === target ? pred : null;
  const view = useMemo(() => {
    if (!table) return null;
    const ti = table.columns.findIndex((c) => c.name === target);
    const rows: { n: number; cells: string[]; pred: Prediction | null }[] = P
      ? P.page.rows.map((r) => ({ n: r.i + 1, cells: r.cells, pred: r.pred ? { row: r.i, ...r.pred } : null }))
      : table.rows.slice(0, SHOW_ROWS).map((cells, i) => ({ n: i + 1, cells, pred: null }));
    // Each column is as wide as its widest cell (header included) plus padding, up to COL_MAX; longer content wraps.
    // The last track takes any width left over, so a narrow table does not stretch its columns.
    const fit = 'fit-content(' + COL_MAX + 'px)';
    const cols = 'max-content repeat(' + table.columns.length + ', ' + fit + ')' + (P ? ' ' + fit : '') + ' minmax(0, 1fr)';
    // regression: the spread of the known target values, against which a 95% interval's width is read
    const known = table.rows.map((r) => Number(r[ti])).filter((v, k) => !isMissing(table.rows[k][ti] ?? '') && Number.isFinite(v));
    const spread = known.length > 1 ? Math.max(...known) - Math.min(...known) : NaN;
    return { ti, rows, cols, spread };
  }, [table, target, P]);

  const stats = useMemo(() => {
    if (!P || !P.all.length) return null;
    const all = P.all;
    if (P.result.task === 'classification') {
      const acc = all.filter((p) => String(p.predicted) === String(p.actual)).length / all.length;
      const confs = all.map((p) => (typeof p.confidence === 'number' ? p.confidence : NaN)).filter(Number.isFinite);
      return { a: ['Accuracy', acc.toFixed(2)], b: ['Mean confidence', confs.length ? (confs.reduce((s, x) => s + x, 0) / confs.length).toFixed(2) : '—'] };
    }
    const ys = all.map((p) => Number(p.actual)), yh = all.map((p) => Number(p.predicted));
    const mean = ys.reduce((s, y) => s + y, 0) / ys.length;
    const ssTot = ys.reduce((s, y) => s + (y - mean) ** 2, 0), ssRes = ys.reduce((s, y, i) => s + (y - yh[i]) ** 2, 0);
    const halves = all.map((p) => (typeof p.confidence === 'number' ? p.confidence : NaN)).filter(Number.isFinite);
    const avgHalf = halves.length ? halves.reduce((s, x) => s + x, 0) / halves.length : NaN;
    return { a: ['R²', ssTot > 0 ? (1 - ssRes / ssTot).toFixed(2) : '—'], b: ['Mean 95% interval', Number.isFinite(avgHalf) ? '± ' + fmtNum(avgHalf) : '—'] };
  }, [P]);

  // predictions not seen yet: bring the new columns and the summary into view
  const gridRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tblRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);

  // The table is ready: sweep it in over the raw file, right to left. The green bar travels the stage while the
  // table is uncovered behind it; both run on the Web Animations API and are cancelled if the project changes.
  useEffect(() => {
    if (!cur.reveal || cur.parse !== 'done') return;
    const tb = tblRef.current, bar = sweepRef.current, body = stageRef.current;
    if (!tb || !bar || !body || !tb.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { patch(pid, { reveal: false }); return; }
    const W = body.clientWidth;
    const timing: KeyframeAnimationOptions = { duration: 1700, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    const clip = tb.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }], timing);
    const move = bar.animate([{ transform: `translateX(${W}px)`, opacity: 1 }, { transform: 'translateX(0px)', opacity: 1 }], timing);
    let live = true;
    clip.finished.then(() => {
      if (!live) return;
      bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
      patch(pid, { reveal: false });
      requestAnimationFrame(() => clip.cancel());
    }).catch(() => {});
    return () => { live = false; clip.cancel(); move.cancel(); };
  }, [cur.reveal, cur.parse, pid, patch]);
  const predBoxRef = useRef<HTMLDivElement>(null);
  const seen = useRef(new WeakSet<object>());
  useEffect(() => {
    if (!P || seen.current.has(P)) return;
    seen.current.add(P);
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    requestAnimationFrame(() => {
      // as far right as the table goes, but never past the "Predicted" column's left edge (a narrow screen would hide it)
      const g = gridRef.current;
      if (g) {
        const col = g.querySelector<HTMLElement>('[data-pred-col]'), rowhead = g.querySelector<HTMLElement>('.st-rowhead');
        const max = g.scrollWidth - g.clientWidth, want = col ? col.offsetLeft - (rowhead?.offsetWidth ?? 0) : max;
        g.scrollTo({ left: Math.max(0, Math.min(max, want)), behavior });
      }
      predBoxRef.current?.scrollIntoView({ block: 'nearest', behavior });
    });
  }, [P]);

  // a project was opened or added: keep it visible in the sidebar
  useEffect(() => {
    requestAnimationFrame(() => document.querySelector('.st-proj.st-on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  }, [pid]);

  // ---------------------------------------------------------------- gate screens
  if (gate !== 'ok') {
    return (
      <div className="st" style={{ display: 'grid', placeItems: 'center', gridTemplateColumns: '1fr', gridTemplateRows: '1fr' }}>
        <div style={{ width: 'min(420px, calc(100% - 32px))', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Logo width={109} height={42} />
          {gate === 'checking' ? (
            <div className="st-note" role="status"><Dots /><span>Opening the Studio…</span></div>
          ) : (
            <div className="st-alert" role="alert">
              <span>The Vallix service isn’t answering, so the Studio can’t open. It may be restarting; try again in a minute.</span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="st-btn st-dark" style={{ height: 38 }} onClick={() => { setGate('checking'); setAttempt((n) => n + 1); }}>Try again</button>
                <Link to="/" className="st-btn st-light" style={{ height: 38 }}>Back to website</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- the page
  const nNum = table ? table.columns.filter((c) => c.type === 'number').length : 0;
  const failing = run && run.target === target && !run.compatible ? run.checks.filter((c) => !c.ok) : [];
  const valliRefusal = run?.unavailable?.valli;
  const valliDown = available !== null && !available.includes('valli');
  const bakeOff = !ready || busy || !!other || !!valliRefusal || valliDown;
  const modelName = (id: PredictModel) => PREDICT_MODELS.find((m) => m.id === id)?.name ?? id;
  const isReg = P?.result.task === 'regression';
  const pct = Math.floor(bakeP * 100);
  const otherText = other ? `${other.name} is ${other.pred.kind === 'running' ? 'predicting' : 'starting a bake'}. Vallix runs one of these at a time for you, so this one waits until it’s done.` : '';

  const stageNote = (() => {
    const raw = cur.raw;
    if (cur.parse === 'done' && table) return (file?.sample ? 'Sample table · ' : 'Read by Anvayah · ') + num(table.nRows) + ' rows · ' + table.columns.length + ' columns';
    if (cur.parse === 'loading') return 'Loading…';
    if (!raw || raw.kind === 'loading') return 'Opening ' + (file ? file.name : 'the file') + '…';
    if (raw.kind === 'text') return raw.total != null && raw.total > raw.shown ? 'First ' + num(raw.shown) + ' of ' + num(raw.total) + ' lines' : num(raw.shown) + ' lines';
    if (raw.kind === 'pdf') return 'Page ' + raw.page + ' of ' + raw.total + ' · Anvayah reads the whole page as one table';
    return 'No raw view for this file';
  })();
  const headMeta = table
    ? [`${num(table.nRows)} rows`, `${table.columns.length} columns`, table.bytes != null ? size(table.bytes) : '', `${nNum} numeric, ${table.columns.length - nNum} text`].filter(Boolean).join(' · ')
    : file ? (file.sample ? 'Sample table' : size(file.size)) + (cur.parse === 'loading' ? ' · loading' : ' · not parsed yet')
    : `${cur.name} · drop a table below, or try a sample`;

  const showBakeBox = !!chosen.needsBake && (bake.kind === 'idle' || bake.kind === 'failed');
  const bakeNote = !table
    ? (file ? 'Preview the table first. ' : 'Add a table first. ') + 'Valli bakes a model fitted to it before it predicts, which usually takes about 30 minutes.'
    : valliRefusal ? sentence(valliRefusal)
    : valliDown ? 'Valli isn’t answering right now, so it can’t bake. Try again later, or pick another model.'
    : `Valli bakes a model fitted to this table for predicting ${target || 'the chosen column'}, then predicts with it. A bake usually takes about 30 minutes, and you can start two a day.`;

  const hint = (() => {
    if (pred.kind === 'running' || P || showBakeBox) return '';
    if (!table) return cur.parse === 'loading' ? '' : file ? 'Parse the table with Anvayah, then pick the column to predict.' : 'Add a table on the left, then pick the column to predict.';
    if (upload.kind !== 'idle' || !run || failing.length) return '';
    if (syncing) return 'Updating the column to predict…';
    if (baking) return chosen.needsBake ? '' : 'Predictions in this project wait until the bake is done. You can work in other projects meanwhile.';
    if (other) return otherText;
    if (!chosen.key) return `${chosen.name} isn’t connected yet. Pick another model.`;
    if (modelDown) return `${chosen.name} isn’t answering right now. Pick another model.`;
    if (chosen.needsBake && !baked) return '';
    if (run.predict_only) return `Ready to predict ${target} with ${chosen.name}. Press Predict above the table. Tvarita predicts the rows marked ? from the rows that have a ${target}.`;
    return `Ready to predict ${target} with ${chosen.name}. Press Predict above the table. Tvarita holds back 30% of the rows that have a ${target}, predicts them from the rest and compares each with its real value.`;
  })();

  const subOf = (q: Project) => q.bake.kind === 'running' ? `Baking · ${Math.floor(q.bake.progress * 100)}%`
    : q.bake.kind === 'queued' ? 'Baking · in the queue'
    : q.bake.kind === 'starting' ? 'Starting the bake…'
    : q.pred.kind === 'running' ? 'Predicting…'
    : q.parse === 'parsing' ? 'Reading the file…'
    : q.parse === 'loading' ? 'Loading…'
    : q.upload.kind === 'sending' ? 'Sending the table…'
    : q.file ? q.file.name : 'No table yet';
  const busyOf = (q: Project) => isBaking(q.bake) || q.pred.kind === 'running' || q.parse === 'parsing' || q.parse === 'loading' || q.upload.kind === 'sending';

  return (
    <div className="st">
      <header className="st-top">
        <Link to="/" aria-label="Vallix Labs home" style={{ display: 'block', flex: 'none' }}><Logo width={88} height={34} /></Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 'none' }}>
          <button type="button" className="st-btn st-light st-np" onClick={() => { if (section === 'anvayah') anv.newProject(); else newProject(); }} title="New project" style={{ height: 38, padding: '0 16px 0 12px', fontSize: 14, gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
            <span className="st-np-label">New project</span>
          </button>
          {me?.credits && (
            <span
              className="st-credits"
              title={me.credits.unlimited ? 'You have no credit limit.' : `Reading one PDF page costs ${me.credits.pdf_page_cost} credits.`}
              style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', padding: '5px 12px', borderRadius: 999, border: '1px solid #e3e1dc', background: '#fff',
                color: !me.credits.unlimited && (me.credits.balance ?? 0) < me.credits.pdf_page_cost ? '#a0522d' : '#2e5c36' }}
            >
              {me.credits.unlimited ? 'Unlimited credits' : `${me.credits.balance ?? 0} credits`}
            </span>
          )}
          <button type="button" onClick={signOut} className="st-textbtn" style={{ fontSize: 14, fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap' }}>Sign out</button>
          <span title={me ? `${me.name ? me.name + ' · ' : ''}${me.email}` : undefined} style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: '50%', background: '#2e5c36', color: '#f6f5f2' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="5.6" r="2.6" /><path d="M3.2 13.6c.6-2.4 2.5-3.8 4.8-3.8s4.2 1.4 4.8 3.8" /></svg>
            <span className="st-sr">Signed in as {me?.email}</span>
          </span>
        </div>
      </header>

      <nav className="st-side" aria-label="Studio">
        <div className="st-grp" id="st-tv-lab">
          <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="9" width="15" height="8.5" rx="1" fill="#d3e0c3" /><path d="M2.5 13h15M7.5 9v8.5M12.5 9v8.5M10 9V5.6" /><path d="M10 6.4C8.3 6.4 7 5.3 6.8 3.6c1.7 0 3 1.1 3.2 2.8zM10 5.6c.2-1.7 1.5-2.8 3.2-2.8C13 4.5 11.7 5.6 10 5.6z" fill="#d3e0c3" /></svg>
          <span>Tvarita</span>
          <span className="st-count" aria-hidden="true">{S.order.length}</span>
        </div>
        <ul className="st-tree" aria-labelledby="st-tv-lab">
          {S.order.map((id) => {
            const q = S.proj[id], on = section === 'tvarita' && id === pid;
            return (
              <li key={id} className="st-leaf">
                <button type="button" className={'st-proj' + (on ? ' st-on' : '')} aria-current={on ? 'page' : undefined} onClick={() => switchTo(id)}>
                  <span className="st-proj-text"><span className="st-proj-name">{q.name}</span><span className="st-proj-sub">{subOf(q)}</span></span>
                  {busyOf(q) && <span className="st-busy" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="st-grp" id="st-anv-lab">
          <AnvayahIcon />
          <span>Anvayah</span>
          <span className="st-count" aria-hidden="true">{anv.S.order.length}</span>
        </div>
        <ul className="st-tree" aria-labelledby="st-anv-lab">
          {anv.S.order.map((id) => {
            const q = anv.S.proj[id], on = section === 'anvayah' && id === anv.cur.id;
            return (
              <li key={id} className="st-leaf">
                <button type="button" className={'st-proj' + (on ? ' st-on' : '')} aria-current={on ? 'page' : undefined} onClick={() => { setSection('anvayah'); anv.switchTo(id); }}>
                  <span className="st-proj-text"><span className="st-proj-name">{q.name}</span><span className="st-proj-sub">{anv.sub(q)}</span></span>
                  {anv.busy(q) && <span className="st-busy" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="st-sec">Settings</div>
        <div className="st-setgrp">
          <Soon label="Admin" icon={<><path d="M10 2.6l6.2 2.3v4.7c0 3.9-2.6 6.5-6.2 7.8-3.6-1.3-6.2-3.9-6.2-7.8V4.9z" fill="#d3e0c3" /><path d="M10 6.2v7.4M10 9.2L7.8 7.6M10 11.4l2.2-1.6" /></>} />
          <Soon label="Developer" icon={<><rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2" /><path d="M8.2 8.2L6.2 10l2 1.8M11.8 8.2l2 1.8-2 1.8" /></>} />
          <Soon label="Usage" icon={<><path d="M3 16.5h14" /><rect x="4.4" y="10" width="2.6" height="6.5" rx=".6" /><rect x="8.7" y="5.5" width="2.6" height="11" rx=".6" fill="#d3e0c3" /><rect x="13" y="8" width="2.6" height="8.5" rx=".6" /></>} />
          <Soon label="Billing" icon={<><rect x="2.6" y="4.8" width="14.8" height="10.6" rx="1.6" /><path d="M2.6 8.4h14.8M5.6 12.4h3.2" /></>} />
        </div>

        <div className="st-sidefoot">
          <Link className="st-nav" to="/research" title="Documentation">
            <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 2.8h6.6l3.4 3.4v11H5z" /><path d="M11.4 2.8v3.6H15M7.6 10h4.8M7.6 12.6h4.8M7.6 15.2h3" /></svg>
            <span className="st-label">Documentation</span>
            <svg className="st-trail" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l4-4M5.6 5H9v3.4" /></svg>
          </Link>
          <a className="st-nav" href="mailto:contact@vallixlabs.com?subject=Studio%20feedback" title="Send feedback">
            <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.2 4.2h13.6v9.2H9.6l-3.8 3v-3H3.2z" /><path d="M6.4 7.6h7.2M6.4 10.2h4.6" /></svg>
            <span className="st-label">Send feedback</span>
          </a>
        </div>
      </nav>

      {section === 'anvayah' ? <AnvayahMain a={anv} /> : (
      <main className="st-work">
        {/* ------------------------------------------------ the open project's table */}
        <section className="st-data" aria-label={cur.name + ' table'}>
          <input ref={fileRef} type="file" accept={ACCEPT.map((e) => '.' + e).join(',')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pick(f); }} tabIndex={-1} aria-hidden="true" style={{ display: 'none' }} />

          <div className="st-head">
            <span className={'st-ext' + (file ? '' : ' st-none')} aria-hidden="true">{file?.ext}</span>
            <div style={{ minWidth: 0, flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 1 }}>
              <h1 className="st-ellipsis" style={{ margin: 0, fontSize: 17, lineHeight: 1.3, fontWeight: 600 }}>{file ? file.name : 'No file yet'}</h1>
              <span className="st-ellipsis" style={{ fontSize: 13, color: '#5d5a54' }}>{headMeta}</span>
            </div>
            <div className="st-head-actions">
              {file?.sample && <span style={{ padding: '3px 8px', border: '1px solid #141414', fontSize: 10.5, letterSpacing: '.12em', textTransform: 'uppercase', fontWeight: 600, whiteSpace: 'nowrap' }}>Sample data</span>}
              {file && (
                <button type="button" className="st-btn st-light" onClick={() => fileRef.current?.click()} disabled={baking} title={baking ? 'Wait for the bake to finish' : undefined} style={{ height: 40, padding: '0 16px', fontSize: 14 }}>Replace file</button>
              )}
              <button type="button" className="st-btn st-dark st-predict" onClick={predict} disabled={predictOff} aria-describedby="st-status" style={{ height: 40, padding: '0 22px', fontSize: 14.5 }}>
                <span>{pred.kind === 'running' ? 'Predicting…' : 'Predict'}</span><Arrow />
              </button>
            </div>
          </div>

          {!file && (
            <div onDragOver={(e: DragEvent) => { e.preventDefault(); if (!drag) setDrag(true); }}
              onDragLeave={(e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
              onDrop={(e: DragEvent) => { e.preventDefault(); pick(e.dataTransfer?.files?.[0]); }}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '40px 24px', border: `1.5px dashed ${drag ? '#2e5c36' : '#b9b5ae'}`, background: drag ? '#eef1ea' : 'transparent', textAlign: 'center', transition: 'background .2s, border-color .2s' }}>
              <svg width="60" height="60" viewBox="0 0 56 56" fill="none" stroke="#141414" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="22" width="40" height="26" rx="1.5" fill="#fbfaf7" /><rect x="34.6" y="30.6" width="13.4" height="8.6" fill="#e3ead9" stroke="none" /><path d="M8 30.6h40M8 39.2h40M21.3 22v26M34.6 22v26" /><path d="M28 3.5v13M22.5 11.5L28 17l5.5-5.5" stroke="#2e5c36" /></svg>
              <div style={{ fontSize: 24, lineHeight: 1.1, fontWeight: 500, letterSpacing: '-0.02em' }}>{drag ? 'Drop to add it' : 'Drop your table here'}</div>
              <div style={{ maxWidth: '44ch', fontSize: 15, lineHeight: 1.5, color: '#5d5a54' }}>CSV, TSV, JSON or PDF. You can check the table before you predict. Excel and spreadsheet reading is coming soon.</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 }}>
                <button type="button" className="st-btn st-dark" onClick={() => fileRef.current?.click()}>Choose file</button>
                {sampleButtons()}
              </div>
              {cur.pickErr && <div role="alert" style={{ maxWidth: '52ch', fontSize: 14, lineHeight: 1.5, color: '#8a2f20' }}>{cur.pickErr}</div>}
            </div>
          )}

          {file && (
            <div className="st-stage">
              <div className="st-stagebar">
                <span className={'st-tag ' + (cur.parse === 'done' ? 'st-tag-tbl' : 'st-tag-raw')}>{cur.parse === 'done' ? 'Table' : 'Raw file'}</span>
                <span className="st-stagenote" title={stageNote}>{stageNote}</span>
                {cur.parse !== 'done' && cur.parse !== 'loading' && (<>
                  {file.ext === 'pdf' && (
                    <label className="st-pagebox">
                      <span className="st-lab">Page</span>
                      <input className="st-pageinput" type="number" min={1} max={cur.raw?.kind === 'pdf' ? cur.raw.total : 100000} step={1} inputMode="numeric"
                        value={cur.page} disabled={cur.parse === 'parsing'} onChange={(e) => choosePage(Number(e.target.value))} />
                    </label>
                  )}
                  <button type="button" className={'st-btn st-dark st-anv' + (cur.parse === 'parsing' ? ' st-anv-busy' : '')} onClick={preview}
                    disabled={cur.parse === 'parsing'} aria-busy={cur.parse === 'parsing'}>
                    <span>{cur.parse === 'parsing' ? 'Anvayah is reading…' : 'Parse table using Anvayah'}</span>
                    {cur.parse === 'parsing' ? <span className="st-dots st-dots-light" aria-hidden="true"><i /><i /><i /></span> : <Arrow />}
                  </button>
                </>)}
              </div>
              <div ref={stageRef} className="st-stagebody">
                {cur.parse === 'loading' && (
                  <div className="st-rawmsg" role="status"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Dots /><span>Loading the table, its bake and its predictions…</span></span></div>
                )}
                {cur.raw && (cur.parse !== 'done' || cur.reveal) && <RawView raw={cur.raw} name={file.name} ext={file.ext} />}
                {cur.parse === 'done' && table && view && (
                  <div ref={tblRef} className="st-tbl" style={{ clipPath: cur.reveal ? 'inset(0 0 0 100%)' : 'none' }}>
                  <div key={'grid-' + pid} ref={gridRef} className="st-grid" role="table" aria-label={'Preview of ' + table.name} aria-rowcount={table.nRows + 1}>
                    <div className="st-table" style={{ gridTemplateColumns: view.cols }}>
                      <div role="row" className="st-row st-thead">
                        <div role="columnheader" className="st-rowhead" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', background: '#efeee9', fontSize: 11 }}>#</div>
                        {table.columns.map((c, i) => (
                          <div key={c.name} role="columnheader" className="st-colhead" style={{ background: i === view.ti ? '#e3ead9' : '#efeee9' }}>
                            <button type="button" className="st-colbtn" onClick={() => void chooseTarget(c.name)} disabled={busy && i !== view.ti} title={i === view.ti ? c.name + ' is the column to predict' : 'Predict ' + c.name}>
                              <span className="st-mono" style={{ flex: 'none', fontSize: 10.5, fontWeight: 500, color: '#5d5a54' }}>{c.type === 'number' ? '#' : 'Aa'}</span>
                              <span className="st-colname">{c.name}</span>
                              {i === view.ti && <span style={{ flex: 'none', marginLeft: 'auto', padding: '2px 6px', background: '#2e5c36', color: '#f6f5f2', fontSize: 9.5, letterSpacing: '.12em', textTransform: 'uppercase' }}>Target</span>}
                            </button>
                          </div>
                        ))}
                        {P && (
                          <div role="columnheader" data-pred-col className="st-colhead" style={{ background: '#2e5c36', color: '#f6f5f2' }}><span className="st-colname" style={{ fontSize: 13.5, fontWeight: 600 }}>Predicted {P.target}</span></div>
                        )}
                      </div>
                      {view.rows.map((r) => (
                        <div key={r.n} role="row" className="st-row">
                          <div role="rowheader" className="st-rowhead">{r.n}</div>
                          {table.columns.map((c, i) => {
                            const v = r.cells[i] ?? '', m = isMissing(v);
                            return <div key={i} role="cell" className="st-cell" style={{ textAlign: c.type === 'number' ? 'right' : 'left', background: i === view.ti ? '#f1f4ec' : undefined, color: m ? '#7d7a73' : '#141414' }}>{m ? (v.trim() === '?' ? '?' : '—') : v}</div>;
                          })}
                          {P && (r.pred ? (() => {
                            const sure = sureness(r.pred, isReg, view.spread);
                            return (
                              <div role="cell" className="st-cell" title={sure.tip} aria-label={(isReg ? fmtNum(Number(r.pred.predicted)) : String(r.pred.predicted)) + ', ' + sure.tip}
                                style={{ textAlign: isReg ? 'right' : 'left', color: '#2e5c36', fontWeight: 600, background: sure.fill }}>
                                {isReg ? fmtNum(Number(r.pred.predicted)) : String(r.pred.predicted)}
                              </div>
                            );
                          })() : (
                            <div role="cell" className="st-cell" title="One of the model’s context rows" style={{ color: '#8f8b84' }}>context</div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                  </div>
                )}
                {cur.parse === 'failed' && (
                  <div className="st-failwrap">
                    <div role="alert" className="st-fail">
                      <span>{cur.parseMsg}</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {cur.runId && !run && <button type="button" className="st-btn st-dark" onClick={() => { const rid = cur.runId!; patch(pid, { parse: 'loading', parseMsg: '' }); void restore(pid, rid, file); }} style={{ height: 38, fontSize: 13.5 }}>Try again</button>}
                        {cur.raw && <button type="button" className="st-btn st-dark" onClick={() => patch(pid, { parse: 'idle', parseMsg: '' })} style={{ height: 38, fontSize: 13.5 }}>Back to the file</button>}
                        <button type="button" className="st-btn st-light" onClick={() => fileRef.current?.click()} style={{ height: 38, fontSize: 13.5 }}>Choose another file</button>
                        {sampleButtons({ height: 38, fontSize: 13.5 })}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={sweepRef} className="st-sweep" aria-hidden="true"><span className="st-sweep-tag">Anvayah</span></div>
              </div>
            </div>
          )}

          {file && cur.parse === 'done' && table && view && (
            <div style={{ fontSize: 13, color: '#5d5a54' }}>
                {table.nRows > view.rows.length ? `Showing the first ${num(view.rows.length)} of ${num(table.nRows)} rows.` : `Showing all ${num(table.nRows)} rows.`}{' '}
                {P ? (run?.predict_only ? 'The rows marked ? were predicted from the others. ' : 'Shaded rows were held out and predicted; the model used the others as context. ')
                  + 'The green in each predicted cell shows how sure the model is; hover a cell for the number.' : 'Click a column name to predict it.'}
              </div>
          )}
        </section>

        {/* ------------------------------------------------ control panel */}
        <section className="st-panel" aria-label="Prediction controls">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '20px 20px 26px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span id="st-col-lab" className="st-lab">Column to predict</span>
              <Dropdown key={'col-' + pid} id="col" labelId="st-col-lab" value={target} onPick={(k) => void chooseTarget(k)} search
                placeholder={table ? 'Choose a column' : file ? 'Preview the table first' : 'Add a table first'} disabled={!table || busy}
                options={(table?.columns ?? []).map((c) => ({ key: c.name, label: c.name, tag: c.type === 'number' ? '#' : 'Aa', note: c.missing ? num(c.missing) + ' missing' : '' }))} />
              {cur.targetErr && <div role="alert" style={{ fontSize: 13.5, color: '#8a2f20' }}>{cur.targetErr}</div>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span id="st-mdl-lab" className="st-lab">Model</span>
              <Dropdown key={'mdl-' + pid} id="mdl" labelId="st-mdl-lab" value={cur.model} onPick={(k) => patch(pid, { model: k as PredictModel })}
                valueNote={chosen.needsBake ? (baked ? 'Baked' : baking ? `Baking ${pct}%` : 'Needs a bake') : ''}
                options={PREDICT_MODELS.map((m) => {
                  const down = !!m.key && available !== null && !available.includes(m.key);
                  const note = !m.key ? m.note : down ? 'Not answering right now'
                    : m.needsBake ? (baked ? (run?.predict_only ? 'Baked in advance for this sample' : 'Your baked model') : baking ? `Baking · ${pct}%` : m.note) : m.note;
                  return { key: m.id, label: m.name, disabled: !m.key || down, note };
                })} />
            </div>

            <div aria-hidden="true" style={{ height: 1, background: '#e3e1dc' }} />

            <div id="st-status" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {upload.kind === 'sending' && <div role="status" className="st-note"><Dots /><span>Sending the table to Vallix…</span></div>}
              {upload.kind === 'failed' && (
                <div role="alert" className="st-alert">
                  <span>The table couldn’t be sent to Vallix. {upload.msg}</span>
                  <button type="button" className="st-textbtn" style={{ alignSelf: 'flex-start' }} onClick={() => table && void sendTable(pid, table)}>Try again</button>
                </div>
              )}
              {failing.length > 0 && (
                <div role="alert" className="st-alert">
                  <span>This table can’t be modelled for <b>{target}</b> yet:</span>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>{failing.map((c) => <li key={c.label}>{sentence(c.label).replace(/\.$/, '')}: {c.value}</li>)}</ul>
                  <span style={{ color: '#5d5a54' }}>Pick another column to predict, or use another table.</span>
                </div>
              )}

              {showBakeBox && <>
                {bake.kind === 'failed' && <div role="alert" className="st-alert"><span>{sentence(bake.reason)}</span></div>}
                <div className="st-box">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#141414" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M4 26.5h22" /><path d="M15 26.5V14" /><path d="M15 17.5c-4.6 0-7.6-2.8-8-7.2 4.6 0 7.6 2.8 8 7.2z" fill="#d3e0c3" /><path d="M15 14c.4-4.4 3.4-7.2 8-7.2-.4 4.4-3.4 7.2-8 7.2z" fill="#e3ead9" /><path d="M15 9.6C14.2 6.8 15 4.8 17 3.4" /></svg>
                    <span style={{ fontSize: 14, lineHeight: 1.5, color: '#3e3c38' }}>{bakeNote}</span>
                  </div>
                  <button type="button" className="st-btn st-dark" onClick={() => void startBake()} disabled={bakeOff} style={{ width: '100%', height: 46 }}>
                    <span>{bake.kind === 'failed' ? 'Try baking again' : 'Bake your model'}</span><Arrow />
                  </button>
                  {table && run && other && <span style={{ fontSize: 13, lineHeight: 1.45, color: '#5d5a54' }}>{otherText}</span>}
                </div>
              </>}

              {baking && (
                <div key={'bake-' + pid} role="progressbar" aria-label="Baking your model" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px 12px', border: '1px solid #141414', background: '#f6f5f2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
                    <span style={{ fontWeight: 600 }}>{bake.kind === 'starting' ? 'Starting the bake' : bake.kind === 'queued' ? 'Waiting in the queue' + (bake.position ? ` (position ${bake.position})` : '') : bake.kind === 'running' ? bake.stage : ''}</span>
                    <span className="st-mono">{pct}%</span>
                  </div>
                  <svg ref={vineRef} viewBox="0 0 340 46" aria-hidden="true" style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}><path d={VINE} fill="none" stroke="#cfccc5" strokeWidth="1.4" strokeDasharray="2 5" strokeLinecap="round" /></svg>
                  <div style={{ fontSize: 12.5, lineHeight: 1.45, color: '#5d5a54' }}>
                    {cur.bakeT0 ? `Elapsed ${mmss(Math.max(0, now - cur.bakeT0) / 1000)} · ` : ''}usually about 30 minutes. You can work in other projects meanwhile.
                  </div>
                </div>
              )}

              {bake.kind === 'done' && (
                <div role="status" className="st-ok">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#2e5c36" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}><circle cx="10" cy="10" r="8" /><path d="M6.4 10.2l2.4 2.4 4.8-5" /></svg>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 15, fontWeight: 600, color: '#2e5c36' }}>Your model is baked.</span>
                    <span style={{ fontSize: 13.5, color: '#3e3c38' }}>Valli can now predict {cur.bakeTarget} on this table.</span>
                  </div>
                </div>
              )}

              {pred.kind === 'running' && <div role="status" className="st-note"><Dots /><span>Tvarita is predicting {target} with {chosen.name}…</span></div>}
              {pred.kind === 'failed' && <div role="alert" className="st-alert"><span>{pred.msg}</span></div>}
              {P && (
                <div ref={predBoxRef} role="status" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px', border: '1px solid #2e5c36', background: '#e3ead9', fontSize: 14, lineHeight: 1.5 }}>
                  {run?.predict_only ? <>
                    <span style={{ fontSize: 15, fontWeight: 600, color: '#2e5c36' }}>Predicted {P.target} for {num(P.result.n_predictions)} new rows</span>
                    <span style={{ color: '#3e3c38' }}>With {modelName(P.model)}, a {P.result.task} task, from the {num(P.result.contexts[0] ?? 0)} rows with a known {P.target}. These rows have no real value to compare with.</span>
                  </> : <>
                    <span style={{ fontSize: 15, fontWeight: 600, color: '#2e5c36' }}>Predicted {P.target} for {num(P.result.n_predictions)} held-out rows</span>
                    <span style={{ color: '#3e3c38' }}>With {modelName(P.model)}, a {P.result.task} task. Each held-out row was hidden from the model and compared with its real value.</span>
                  </>}
                  {stats && !run?.predict_only && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 2 }}>
                      {[stats.a, stats.b].map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '8px 10px', background: '#f6f5f2' }}>
                          <span className="st-lab" style={{ fontSize: 10, color: '#5d5a54' }}>{k}</span>
                          <span className="st-mono" style={{ fontSize: 18 }}>{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {hint && <p className="st-hint">{hint}</p>}
            </div>
          </div>
        </section>
      </main>
      )}
    </div>
  );
}

/**
 * How sure the model is of one predicted cell, as the cell's light-green fill (left to right, 0-100%) and its tooltip.
 * Classification: the probability of the predicted class. Regression: how narrow the 95% prediction interval is
 * against the spread of the known target values (1 - interval width / spread, at least 0): 100% would be a single
 * value; an interval as wide as everything seen so far is 0%. The tooltip gives the interval itself.
 */
function sureness(p: Omit<Prediction, 'row'>, isReg: boolean, spread: number): { fill: string; tip: string } {
  const c = p.confidence;
  if (c === '' || !Number.isFinite(c)) return { fill: '#eef1ea', tip: 'No confidence for this prediction' };
  let pct: number, tip: string;
  if (isReg) {
    const y = Number(p.predicted);
    pct = Number.isFinite(spread) && spread > 0 ? Math.max(0, Math.min(1, 1 - (2 * c) / spread)) : NaN;
    tip = `95% interval ${fmtNum(y - c)} to ${fmtNum(y + c)} (± ${fmtNum(c)})` + (Number.isFinite(pct) ? ` · ${Math.round(pct * 100)}% sure` : '');
  } else {
    pct = Math.max(0, Math.min(1, c));
    tip = `${Math.round(pct * 100)}% confident`;
  }
  if (!Number.isFinite(pct)) return { fill: '#eef1ea', tip };
  const at = (pct * 100).toFixed(1) + '%';
  return { fill: `linear-gradient(90deg, #cfe1c6 ${at}, #f3f6f0 ${at})`, tip };
}

/** Numbers as the backend sends them, trimmed to 4 significant digits for the table. */
function fmtNum(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  return a !== 0 && (a >= 1e6 || a < 1e-3) ? x.toExponential(2) : String(Number(x.toPrecision(4)));
}

/** A sidebar entry for a part of the Studio that isn't built yet. */
function Soon({ label, icon }: { label: string; icon: ReactNode }) {
  return (
    <span className="st-nav st-soon" title={label + ' · coming soon'} aria-disabled="true">
      <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
      <span className="st-label">{label}</span>
      <span className="st-soon-tag">Soon</span>
    </span>
  );
}

type Opt = { key: string; label: string; note?: string; tag?: string; disabled?: boolean; locked?: boolean };

/** The design's themed dropdown: a button and a listbox, with arrow-key, Home/End, Enter, Escape and Tab handling. */
function Dropdown({ id, labelId, options, value, onPick, placeholder = 'Choose', search, valueNote, disabled }: {
  id: string; labelId: string; options: Opt[]; value: string; onPick: (key: string) => void;
  placeholder?: string; search?: boolean; valueNote?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const close = (focus: boolean) => { setOpen(false); setQ(''); if (focus) requestAnimationFrame(() => btn.current?.focus()); };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) { setOpen(false); setQ(''); } };
    document.addEventListener('pointerdown', onDoc);
    requestAnimationFrame(() => {
      const p = pop.current;
      if (!p) return;
      const sel = p.querySelector<HTMLElement>('[aria-selected="true"]') || p.querySelector<HTMLElement>('[role=option]:not([aria-disabled="true"])');
      sel?.scrollIntoView({ block: 'nearest' });
      (p.querySelector<HTMLElement>('input') || sel)?.focus();
    });
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open]);

  const sel = options.find((o) => o.key === value);
  const qq = q.trim().toLowerCase();
  const shown = qq ? options.filter((o) => o.label.toLowerCase().includes(qq)) : options;
  const hasSearch = !!search && options.length > 6;

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const opts = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]:not([aria-disabled="true"])')];
    const active = document.activeElement as HTMLElement | null;
    const i = active ? opts.indexOf(active) : -1;
    const inInput = active?.tagName === 'INPUT';
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); opts[e.key === 'ArrowDown' ? Math.min(opts.length - 1, i + 1) : Math.max(0, i - 1)]?.focus(); }
    else if ((e.key === 'Home' || e.key === 'End') && !inInput) { e.preventDefault(); (e.key === 'Home' ? opts[0] : opts[opts.length - 1])?.focus(); }
    else if (e.key === 'Enter' && inInput) { e.preventDefault(); opts[0]?.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(false);
  };

  return (
    <div ref={wrap} style={{ position: 'relative' }}>
      <button ref={btn} id={`st-${id}-btn`} type="button" className="st-dd-btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${labelId} st-${id}-btn`} disabled={disabled}
        onClick={() => { if (open) close(false); else setOpen(true); }}
        onKeyDown={(e) => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) { e.preventDefault(); setOpen(true); } }}>
        {sel?.tag && <span className="st-dd-tag">{sel.tag}</span>}
        <span className="st-dd-val">{sel ? sel.label : placeholder}</span>
        {valueNote && <span className="st-dd-note">{valueNote}</span>}
        <svg className="st-dd-chev" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 5.5L7 9l3.5-3.5" /></svg>
      </button>
      {open && (
        <div ref={pop} className="st-dd-pop" onKeyDown={onKey}>
          {hasSearch && (
            <div style={{ padding: '6px 6px 2px' }}>
              <input type="text" className="st-dd-search" placeholder="Search columns" aria-label="Search columns" autoComplete="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          <div role="listbox" aria-labelledby={labelId} className="st-dd-list">
            {shown.map((o) => {
              const on = o.key === value;
              return (
                <button key={o.key} type="button" role="option" className="st-opt" aria-selected={on} aria-disabled={o.disabled ? true : undefined}
                  onClick={() => { if (o.disabled) return; onPick(o.key); close(true); }}>
                  {o.tag && <span className="st-opt-tag">{o.tag}</span>}
                  <span className="st-opt-text"><span className="st-opt-label">{o.label}</span>{o.note && <span className="st-opt-note">{o.note}</span>}</span>
                  {o.locked && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#6c6963" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><rect x="3.5" y="7" width="9" height="6.5" rx="1" /><path d="M5.5 7V5.2a2.5 2.5 0 015 0V7" /></svg>}
                  {on && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#2e5c36" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M3.5 8.4l2.9 2.9 6.1-6.4" /></svg>}
                </button>
              );
            })}
            {shown.length === 0 && <div style={{ padding: '10px 12px', fontSize: 14, color: '#5d5a54' }}>No columns match.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
