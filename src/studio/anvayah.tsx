/**
 * The Anvayah section of the Studio: a playground for Anvayah, the table-structure model, on its own.
 *
 * Projects (sidebar, under Anvayah) work like Tvarita's: each holds one file and its own result, and keeps both while
 * you work in another project. A project takes a PDF only. The PDF is shown as it is (dulled), the user picks the page
 * (Anvayah reads one page as one table) and presses "Parse table using Anvayah" at the top; a green bar then sweeps
 * right to left and the table is revealed over the PDF, laid out exactly as Anvayah returns it: hierarchical headers
 * and spanning cells as the cells they are, nothing flattened (the Tvarita section, which needs one header and one
 * record per row, flattens; see backend/app/pdf_tables.py). There is no control panel: nothing here is predicted.
 *
 * Nothing is kept on the server or in the browser: a reload empties these projects. (The PDF is sent for each read
 * and not stored.)
 *
 *   useAnvayah(explain)   the projects' state and actions, for the sidebar and the workspace
 *   <AnvayahMain>         the workspace of the open project
 */
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';

import { studioApi, type ParsedLayout } from './api';
import { openPdf, type PdfView, type Raw } from './raw';
import { Arrow, Dots, RawView } from './ui';

type AFile = { name: string; size: number };
export type AProject = {
  id: string; name: string;
  file: AFile | null; pickErr: string;
  parse: 'idle' | 'parsing' | 'failed' | 'done'; parseMsg: string;
  /** the PDF page Anvayah reads (1-based) */
  page: number;
  /** the PDF as it is, shown (dulled) until Anvayah has read it */
  raw: Raw | null;
  /** the table is sweeping in over the raw file */
  reveal: boolean;
  layout: ParsedLayout | null;
};
type AState = { order: string[]; active: string; seq: number; proj: Record<string, AProject> };

/** The shortest time "Anvayah is reading…" is shown, so a quick read still shows the scan starting. */
const MIN_READ_MS = 900;
const MAX_PAGE = 100000;
/** Above this many grid slots the empty ones are not drawn (a page holds at most a few thousand words). */
const MAX_HOLES = 20000;

const blank = (id: string, name: string): AProject => ({
  id, name, file: null, pickErr: '', parse: 'idle', parseMsg: '', page: 1, raw: null, reveal: false, layout: null,
});
const first = (): AState => ({ order: ['a1'], active: 'a1', seq: 1, proj: { a1: blank('a1', 'Project 1') } });
const num = (n: number) => n.toLocaleString('en-US');
const size = (b: number) => (b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB');

export function useAnvayah(explain: (e: unknown) => string, onPaid?: () => void) {
  const [S, setS] = useState<AState>(first);
  const files = useRef<Record<string, File | null>>({});     // the PDF chosen in each project (this session only)
  const pdfs = useRef<Record<string, PdfView | null>>({});   // its opened document, for drawing pages
  const gens = useRef<Record<string, number>>({});           // bumped when a project's file or page changes: late answers are dropped
  const genOf = (id: string) => gens.current[id] ?? 0;

  const cur = S.proj[S.active] ?? S.proj[S.order[0]];

  const patch = useCallback((id: string, f: Partial<AProject>) => {
    setS((s) => (s.proj[id] ? { ...s, proj: { ...s.proj, [id]: { ...s.proj[id], ...f } } } : s));
  }, []);

  useEffect(() => {
    const open = pdfs.current;
    return () => Object.values(open).forEach((v) => v?.destroy());
  }, []);

  const newProject = () => setS((s) => {
    const n = s.seq + 1, id = 'a' + n;
    return { ...s, seq: n, order: [...s.order, id], active: id, proj: { ...s.proj, [id]: blank(id, 'Project ' + n) } };
  });
  const switchTo = (id: string) => setS((s) => (s.proj[id] ? { ...s, active: id } : s));

  /** Back to "a file, not read yet" (the file or page changed): drops any result and any read still on its way. */
  const unread = (id: string, fields: Partial<AProject> = {}) => {
    gens.current[id] = genOf(id) + 1;
    patch(id, { parse: 'idle', parseMsg: '', layout: null, reveal: false, ...fields });
  };

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    const id = cur.id;
    if (!/\.pdf$/i.test(f.name)) { patch(id, { pickErr: 'Anvayah reads PDF files here. Choose a PDF.' }); return; }
    pdfs.current[id]?.destroy();
    pdfs.current[id] = null;
    files.current[id] = f;
    unread(id, { file: { name: f.name, size: f.size }, pickErr: '', page: 1, raw: { kind: 'loading' } });
    const live = () => files.current[id] === f;
    openPdf(f).then(async (v) => {
      if (!live()) { v.destroy(); return; }
      pdfs.current[id] = v;
      const raw = await v.render(1);
      if (live()) patch(id, { raw });
    }).catch(() => {
      if (live()) patch(id, { raw: { kind: 'none', note: 'This PDF couldn’t be opened for a raw view here. Anvayah may still be able to read it.' } });
    });
  };

  /** Another page (the one Anvayah will read): shows it; a table already read from another page is dropped. */
  const choosePage = (n: number) => {
    const id = cur.id, f = files.current[id], v = pdfs.current[id];
    const page = Math.min(v?.total ?? MAX_PAGE, Math.max(1, Math.floor(n) || 1));
    if (page === cur.page) return;
    unread(id, { page });
    const g = genOf(id);
    if (v && f) v.render(page).then((raw) => { if (files.current[id] === f && g === genOf(id)) patch(id, { raw }); }).catch(() => {});
  };

  const parse = async () => {
    const id = cur.id, f = files.current[id], page = cur.page;
    if (!f || cur.parse === 'parsing') return;
    const g = genOf(id);
    patch(id, { parse: 'parsing', parseMsg: '' });
    const t0 = performance.now();
    try {
      const layout = await studioApi.parseLayout(f, page);
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_READ_MS - (performance.now() - t0))));
      if (g === genOf(id)) patch(id, { parse: 'done', layout, reveal: true });
      onPaid?.();
    } catch (e) {
      onPaid?.();
      if (g === genOf(id)) patch(id, { parse: 'failed', parseMsg: 'Anvayah couldn’t read this page. ' + explain(e) });
    }
  };

  const sub = (q: AProject) =>
    q.parse === 'parsing' ? 'Reading the PDF…'
    : q.parse === 'done' && q.layout ? `${q.layout.n_rows} × ${q.layout.n_cols} table`
    : q.file ? q.file.name : 'No PDF yet';
  const busy = (q: AProject) => q.parse === 'parsing';

  return { S, cur, patch, newProject, switchTo, pick, choosePage, parse, sub, busy };
}
export type AnvayahApi = ReturnType<typeof useAnvayah>;

// ------------------------------------------------------------------ the layout table
/** Anvayah's grid as it returned it: every cell on its rows and columns (CSS grid lines), spanning cells once. */
function LayoutTable({ layout }: { layout: ParsedLayout }) {
  const { n_rows, n_cols, cells } = layout;
  const holes: [number, number][] = [];
  if (n_rows * n_cols <= MAX_HOLES) {
    const taken = new Uint8Array(n_rows * n_cols);
    for (const c of cells) for (let r = c.row_start; r <= c.row_end; r++) for (let k = c.col_start; k <= c.col_end; k++) taken[r * n_cols + k] = 1;
    for (let r = 0; r < n_rows; r++) for (let k = 0; k < n_cols; k++) if (!taken[r * n_cols + k]) holes.push([r, k]);
  }
  return (
    <div className="st-grid" role="table" aria-label={'Table read from ' + layout.filename} aria-rowcount={n_rows} aria-colcount={n_cols}>
      <div className="st-lgrid" style={{ gridTemplateColumns: `repeat(${n_cols}, fit-content(320px))` }}>
        {cells.map((c, i) => {
          const wide = c.col_end > c.col_start;
          return (
            <div key={i} role={c.is_column_header ? 'columnheader' : 'cell'} aria-rowspan={c.row_end - c.row_start + 1} aria-colspan={c.col_end - c.col_start + 1}
              className={'st-lcell' + (c.is_column_header ? ' st-lhead' : '') + (c.is_column_header && wide ? ' st-lspan' : '')}
              style={{ gridRow: `${c.row_start + 1} / ${c.row_end + 2}`, gridColumn: `${c.col_start + 1} / ${c.col_end + 2}` }}>
              {c.text}
            </div>
          );
        })}
        {holes.map(([r, k]) => <div key={`h${r}-${k}`} role="cell" className="st-lcell st-lhole" style={{ gridRow: r + 1, gridColumn: k + 1 }} />)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the workspace
export function AnvayahMain({ a }: { a: AnvayahApi }) {
  const { cur, patch } = a;
  const id = cur.id, file = cur.file, layout = cur.layout;
  const fileRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tblRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);
  const parsing = cur.parse === 'parsing';
  const total = cur.raw?.kind === 'pdf' ? cur.raw.total : null;

  // The table is ready: the green bar scans the PDF (left pane) from right to left while the table is uncovered, in step
  // with it, in the right pane; both run on the Web Animations API and are cancelled if the project changes.
  useEffect(() => {
    if (!cur.reveal || cur.parse !== 'done') return;
    const tb = tblRef.current, bar = sweepRef.current, body = stageRef.current;
    if (!tb || !bar || !body || !tb.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { patch(id, { reveal: false }); return; }
    const W = body.clientWidth;
    const timing: KeyframeAnimationOptions = { duration: 1700, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    const clip = tb.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }], timing);
    const move = bar.animate([{ transform: `translateX(${W}px)`, opacity: 1 }, { transform: 'translateX(0px)', opacity: 1 }], timing);
    let live = true;
    clip.finished.then(() => {
      if (!live) return;
      bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
      patch(id, { reveal: false });
      requestAnimationFrame(() => clip.cancel());
    }).catch(() => {});
    return () => { live = false; clip.cancel(); move.cancel(); };
  }, [cur.reveal, cur.parse, id, patch]);

  const rawNote =
    !cur.raw || cur.raw.kind === 'loading' ? 'Opening ' + (file ? file.name : 'the file') + '…'
    : cur.raw.kind === 'pdf' ? `Page ${cur.raw.page} of ${cur.raw.total}`
    : 'No raw view for this file';
  const tableNote =
    cur.parse === 'done' && layout ? `${num(layout.n_rows)} rows × ${layout.n_cols} columns · ${num(layout.cells.length)} cells`
    : parsing ? 'Reading…'
    : cur.parse === 'failed' ? 'Not read'
    : 'Anvayah reads the whole page as one table';
  const meta = !file ? 'Drop a PDF below'
    : size(file.size) + (total ? ` · ${total} page${total === 1 ? '' : 's'}` : '') + (cur.parse === 'done' ? '' : ' · not parsed yet');

  return (
    <main className="st-work st-work-solo">
      <section className="st-data" aria-label={cur.name + ' table'}>
        <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; a.pick(f); }} tabIndex={-1} aria-hidden="true" style={{ display: 'none' }} />

        <div className="st-head">
          <span className={'st-ext' + (file ? '' : ' st-none')} aria-hidden="true">{file ? 'pdf' : ''}</span>
          <div style={{ minWidth: 0, flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 1 }}>
            <h1 className="st-ellipsis" style={{ margin: 0, fontSize: 17, lineHeight: 1.3, fontWeight: 600 }}>{file ? file.name : 'No PDF yet'}</h1>
            <span className="st-ellipsis" style={{ fontSize: 13, color: '#5d5a54' }}>{meta}</span>
          </div>
          {file && (
            <div className="st-head-actions">
              <label className="st-pagebox">
                <span className="st-lab">Page</span>
                <input className="st-pageinput" type="number" min={1} max={total ?? MAX_PAGE} step={1} inputMode="numeric" value={cur.page}
                  disabled={parsing} onChange={(e) => a.choosePage(Number(e.target.value))} />
              </label>
              <button type="button" className="st-btn st-light" onClick={() => fileRef.current?.click()} disabled={parsing} style={{ height: 40, padding: '0 16px', fontSize: 14 }}>Replace file</button>
              {cur.parse !== 'done' && (
                <button type="button" className={'st-btn st-dark st-anv' + (parsing ? ' st-anv-busy' : '')} onClick={() => void a.parse()} disabled={parsing} aria-busy={parsing}>
                  <span>{parsing ? 'Anvayah is reading…' : 'Parse table using Anvayah'}</span>
                  {parsing ? <span className="st-dots st-dots-light" aria-hidden="true"><i /><i /><i /></span> : <Arrow />}
                </button>
              )}
            </div>
          )}
        </div>

        {!file && (
          <div onDragOver={(e: DragEvent) => { e.preventDefault(); if (!drag) setDrag(true); }}
            onDragLeave={(e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
            onDrop={(e: DragEvent) => { e.preventDefault(); setDrag(false); a.pick(e.dataTransfer?.files?.[0]); }}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '40px 24px', border: `1.5px dashed ${drag ? '#2e5c36' : '#b9b5ae'}`, background: drag ? '#eef1ea' : 'transparent', textAlign: 'center', transition: 'background .2s, border-color .2s' }}>
            <svg width="60" height="60" viewBox="0 0 56 56" fill="none" stroke="#141414" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5h20l9 9v37H14z" fill="#fbfaf7" /><path d="M34 5v9h9" /><rect x="19" y="26" width="19" height="14" fill="#e3ead9" stroke="none" /><path d="M19 26h19v14H19zM19 33h19M26 26v14M32 26v14" /></svg>
            <div style={{ fontSize: 24, lineHeight: 1.1, fontWeight: 500, letterSpacing: '-0.02em' }}>{drag ? 'Drop to add it' : 'Drop your PDF here'}</div>
            <div style={{ maxWidth: '48ch', fontSize: 15, lineHeight: 1.5, color: '#5d5a54' }}>Anvayah reads one page of the PDF as a table and shows its structure: rows, columns, headers and merged cells. Choose a page that holds only the table.</div>
            <button type="button" className="st-btn st-dark" onClick={() => fileRef.current?.click()} style={{ marginTop: 6 }}>Choose PDF</button>
            {cur.pickErr && <div role="alert" style={{ maxWidth: '52ch', fontSize: 14, lineHeight: 1.5, color: '#8a2f20' }}>{cur.pickErr}</div>}
          </div>
        )}

        {file && (
          <div className={'st-split' + (cur.parse === 'done' && !cur.reveal ? ' st-split-done' : '')}>
            <div className="st-pane">
              <div className="st-stagebar">
                <span className="st-tag st-tag-raw">Raw file</span>
                <span className="st-stagenote" title={rawNote}>{rawNote}</span>
              </div>
              <div ref={stageRef} className="st-stagebody">
                {cur.raw && <RawView raw={cur.raw} name={file.name} ext="pdf" />}
                <div ref={sweepRef} className="st-sweep" aria-hidden="true"><span className="st-sweep-tag">Anvayah</span></div>
              </div>
            </div>
            <div className="st-pane">
              <div className="st-stagebar">
                <span className={'st-tag ' + (cur.parse === 'done' ? 'st-tag-tbl' : 'st-tag-raw')}>Table</span>
                <span className="st-stagenote" title={tableNote}>{tableNote}</span>
              </div>
              <div className="st-stagebody">
                {(cur.parse !== 'done' || cur.reveal) && cur.parse !== 'failed' && (
                  <div className="st-rawmsg" role="status">
                    {parsing
                      ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Dots /><span>Anvayah is reading the page…</span></span>
                      : <span>The table Anvayah reads from this page appears here.</span>}
                  </div>
                )}
                {cur.parse === 'done' && layout && (
                  <div ref={tblRef} className="st-tbl" style={{ clipPath: cur.reveal ? 'inset(0 0 0 100%)' : 'none' }}>
                    <LayoutTable layout={layout} />
                  </div>
                )}
                {cur.parse === 'failed' && (
                  <div className="st-failwrap">
                    <div role="alert" className="st-fail">
                      <span>{cur.parseMsg}</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <button type="button" className="st-btn st-dark" onClick={() => patch(id, { parse: 'idle', parseMsg: '' })} style={{ height: 38, fontSize: 13.5 }}>Try again</button>
                        <button type="button" className="st-btn st-light" onClick={() => fileRef.current?.click()} style={{ height: 38, fontSize: 13.5 }}>Choose another file</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {file && cur.parse === 'done' && layout && (
          <div style={{ fontSize: 13, color: '#5d5a54' }}>
            The table exactly as Anvayah laid it out: a merged cell is one cell across its rows or columns, and cells Anvayah marked as column headers are shaded.
            {layout.page_count > 1 && ' Change the page above to read another.'}
          </div>
        )}
      </section>
    </main>
  );
}

/** The Anvayah group's sidebar icon: a page with a table on it. */
export const AnvayahIcon = () => (
  <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 2.6h6.4L15 6.2v11.2H5z" /><path d="M11.2 2.6v3.8H15" /><rect x="7" y="9.4" width="6" height="5.2" fill="#d3e0c3" /><path d="M7 9.4h6v5.2H7zM7 12h6M10 9.4v5.2" />
  </svg>
);
