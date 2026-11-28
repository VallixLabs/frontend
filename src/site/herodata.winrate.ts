/**
 * BACKUP, not imported: the numbers of the first hero (win rate), drawn by fx/bench-fig1.winrate.js. The live chart
 * reads herodata.ts (Elo, data/benchmarks/v2/hero_v2/). The files below are now the valli @ 79b7127 regeneration
 * (Inpriora added).
 *
 * The landing chart's numbers: the valli team's hero figure data (github VallixLabs/valli @ deddeca,
 * benchmarks/raw/hero/), copied verbatim into data/benchmarks/v2/hero/ and read here as CSV at run time (lazy `?raw`
 * imports, so they load with the landing page only):
 *   winrate_by_context_icl.csv  y: head-to-head win rate at each context size against the in-context foundation
 *                               models, with its 95% interval and the paired difference to valli
 *   cost.csv                    x: compute to build each model, H100-equivalent GPU-hours (published, or estimated
 *                               from parameters × training tables, with a range)
 * Definitions and every source: hero/SOURCES.source.md (its "Current hero" section). Nothing here invents a number:
 * rows are parsed, and the only values computed are differences and ratios of these rows.
 *
 * The previous chart's data (valli 1.0's first benchmark) is kept, not imported, in benchdata.v1.ts.
 */

export const OURS = 'kumo_small_pst1';   // valli's id in the hero files (cost.csv label: "valli")

/** The hero's models (SOURCES.source.md, "Current hero"): the best-known in-context tabular foundation models of
 *  November 2026 that the benchmark covers (TOP10.source.md: LimiX-2, Kumo-Tabular L, TabPFN-3.5, TabFM, Causilo,
 *  EXAONE Tabular, TabICLv2, TabPFN-3), plus the whole Kumo-Tabular family, plus valli. Fine-tuning models and
 *  classical baselines are not competitors and are not drawn. */
export const HERO_MODELS = [
  OURS, 'kumo_tabular_small', 'kumo_tabular_medium', 'kumo_tabular', 'tabpfn_v3_5', 'tabpfn_v3', 'tabfm_v1_1',
  'causilo', 'exaone_tabular', 'tabicl_v2', 'limix_2',
] as const;

/** The context size of the hero (SOURCES.source.md, "Why 50 rows"). */
export const HERO_M = 50;

/** The tables behind y (SOURCES.source.md, "Current hero" y: "on 50 real-world tables (TabArena 39, real
 *  scientific 5, real business 6; the synthetic control `mackey_glass` is excluded)"). */
export const HERO_TABLES = { total: 50, tabarena: 39, scientific: 5, business: 6 };

/** valli's one-time set-up per company, GPU-minutes (SOURCES.source.md, "Current hero" x: "plus a one-time set-up of
 *  28 GPU-minutes per company"; README.source.md: "a one-time set-up of about 28 GPU-minutes"). */
export const VALLI_SETUP_GPU_MIN = 28;

/** Labelled rows of each table valli's set-up may use, which the other models do not see (SOURCES.source.md, "Known
 *  asymmetry": "valli sets aside up to 1,000 labelled rows of each table"). */
export const VALLI_SETUP_ROWS = 1000;

/** Not yet on the benchmark (TOP10.source.md: Seldon and Inpriora not run; TabPFN-4 "waitlist only"). */
export const NOT_YET = ['Seldon (Neuralk-AI)', 'Inpriora (Ant Group)', 'TabPFN-4 (waitlist)'];

export type HeroModel = {
  id: string; n: string; ours: boolean;
  /** win rate at HERO_M rows, 0 to 1, with its 95% interval */
  wr: number; wrLo: number; wrHi: number;
  /** valli's lead over this model, 95% interval of the paired difference (0 to 1; 0 for valli) */
  dLo: number; dHi: number;
  /** compute to build, H100-equivalent GPU-hours: mid, range, and how it was obtained (cost.csv train_how) */
  h: number; hLo: number; hHi: number; how: string; estimated: boolean;
};
export type HeroData = {
  m: number; field: number; tables: typeof HERO_TABLES; models: HeroModel[];
  setupMin: number; setupRows: number; notYet: string[];
};

/** RFC 4180 CSV (quoted fields allowed) -> rows of named text fields. */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); f = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, j) => [h, r[j] ?? ''])));
}

const num = (s: string) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`not a number: "${s}"`); return v; };

export function buildHero(winCsv: string, costCsv: string): HeroData {
  const win = parseCsv(winCsv).filter((r) => num(r.m) === HERO_M);
  const cost = parseCsv(costCsv);
  const fields = [...new Set(win.map((r) => num(r.field)))];
  if (fields.length !== 1) throw new Error(`winrate_by_context_icl.csv: more than one field at m=${HERO_M}`);
  const models = HERO_MODELS.map((id) => {
    const w = win.find((r) => r.model === id), c = cost.find((r) => r.model === id);
    if (!w) throw new Error(`winrate_by_context_icl.csv: no row for ${id} at m=${HERO_M}`);
    if (!c) throw new Error(`cost.csv: no row for ${id}`);
    return {
      id, n: c.label, ours: id === OURS,
      wr: num(w.win_rate), wrLo: num(w.lo), wrHi: num(w.hi), dLo: num(w.d_vs_valli_lo), dHi: num(w.d_vs_valli_hi),
      h: num(c.train_mid), hLo: num(c.train_lo), hHi: num(c.train_hi), how: c.train_how, estimated: c.train_how.startsWith('estimated'),
    };
  });
  return { m: HERO_M, field: fields[0], tables: HERO_TABLES, models, setupMin: VALLI_SETUP_GPU_MIN, setupRows: VALLI_SETUP_ROWS, notYet: NOT_YET };
}

let loaded: Promise<HeroData> | undefined;
/** The hero's data, loaded once per page view. */
export function loadHero(): Promise<HeroData> {
  loaded ??= Promise.all([
    import('./data/benchmarks/v2/hero/winrate_by_context_icl.csv?raw'),
    import('./data/benchmarks/v2/hero/cost.csv?raw'),
  ]).then(([w, c]) => buildHero(w.default, c.default));
  return loaded;
}
