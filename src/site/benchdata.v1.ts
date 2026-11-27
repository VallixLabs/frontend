// BACKUP, not imported: the loader of valli 1.0's first published benchmark (data/benchmarks/v1/, valli @ 300e323)
// and the landing chart's data built from it. The live loaders are benchdata.ts (Benchmarks page) and herodata.ts
// (landing chart), reading data/benchmarks/v2/ (valli @ deddeca, benchmarks/raw/).
/**
 * The numbers behind the Research page's benchmark section and the landing-page chart: valli 1.0's published
 * results (github VallixLabs/valli @ 300e323, benchmarks/), copied verbatim into data/benchmarks/v1/ and read here
 * as CSV at run time (lazy `?raw` imports, so they load with the page that needs them):
 *   leaderboards.csv  every model's mean rank and place in each of the 48 cells (`kumo_small_pst1` is valli)
 *   results.csv       one row per cell: valli's place by the leaderboard metric, accuracy and calibration, and its
 *                     mean loss change against the best released model and against plain Kumo-small (sign-flip p)
 *   choices.csv       the one model valli chose for each of the 75 tables
 * Definitions: valli's benchmarks/README.md. Nothing here invents a number: tables are parsed, and the only
 * values computed are counts, means and medians over these rows.
 *
 * The previous benchmark (valli @ 9c677da, before valli 1.0) is kept in data/benchmarks/v0/ as a backup and is not
 * read by the site (it was rendered by fx/benchmarks.v0.js and fx/bench-fig1.v0.js from data/benchmarks.json and
 * data/hero.json, built by scripts/export_benchmarks.py).
 */

/** How long one valli build takes, as measured on our machine (the landing chart's training time for valli).
 *  ONE place to change it after a new measurement. */
export const VALLI_BUILD_TIME = {
  minutes: 29.3,
  detail: '29.3 min end to end on one RTX PRO 4000 Blackwell GPU, 676-row table (27 November 2026)',
};

export const SOURCE = { repo: 'VallixLabs/valli', commit: '300e323', path: 'benchmarks/' };

export const OURS = 'kumo_small_pst1';     // valli (benchmarks/README.md: "`kumo_small_pst1` is valli")
export const BASE = 'kumo_tabular_small';  // the released model valli starts from

/** The seven benchmarks, in the README's order. Low-context benchmarks use the same tables as their parent. */
export const BENCHES = [
  { k: 'tabarena', l: 'TabArena', family: 'tabarena' },
  { k: 'tabarena_low', l: 'TabArena, low context', family: 'tabarena' },
  { k: 'scientific', l: 'Real scientific', family: 'scientific' },
  { k: 'scientific_low', l: 'Real scientific, low context', family: 'scientific' },
  { k: 'business', l: 'Real business', family: 'business' },
  { k: 'synthetic', l: 'Synthetic', family: 'synthetic' },
  { k: 'synthetic_low', l: 'Synthetic, low context', family: 'synthetic' },
] as const;

export const NAMES: Record<string, string> = {
  [OURS]: 'valli',
  kumo_tabular_small: 'Kumo-small',
  catboost: 'CatBoost', catboost_tuned: 'CatBoost, tuned', causilo: 'Causilo', domain: 'Domain model',
  ebm: 'EBM', exaone_tabular: 'EXAONE Tabular', extra_trees: 'Extra trees', gp: 'GP', iec_bins: 'IEC bins',
  iltm: 'iLTM', knn: 'kNN', kumo_tabular: 'Kumo-large', kumo_tabular_medium: 'Kumo-medium',
  lightgbm: 'LightGBM', lightgbm_tuned: 'LightGBM, tuned', limix_16m: 'LimiX-16M', limix_2: 'LimiX-2',
  limix_2m: 'LimiX-2M', linear: 'Linear', mitra_v1: 'Mitra v1', mitra_v2: 'Mitra v2', ngboost: 'NGBoost',
  orion_bix: 'Orion-BiX', orion_msp: 'Orion-MSP', orion_msp_v1_5: 'Orion-MSP v1.5', perpetual: 'Perpetual',
  random_forest: 'Random forest', realmlp: 'RealMLP', realtabpfn_v2_5: 'RealTabPFN-2.5', tabdpt: 'TabDPT',
  tabfm_v1_0: 'TabFM v1.0', tabfm_v1_1: 'TabFM v1.1', tabicl_v1_1: 'TabICL v1.1', tabicl_v2: 'TabICLv2',
  tabldm: 'TabLDM', tabm: 'TabM', tabpfn_v2: 'TabPFN v2', tabpfn_v2_5: 'TabPFN-2.5', tabpfn_v2_6: 'TabPFN v2.6',
  tabpfn_v3: 'TabPFN v3', tabpfn_v3_5: 'TabPFN v3.5', tabstar: 'TabSTAR', tabswift: 'TabSwift',
  trivial: 'Trivial (ignores features)', xgboost: 'XGBoost', xgboost_tuned: 'XGBoost, tuned', xrfm: 'xRFM',
};

/** Training compute: one model's pretraining as stated by its authors (quotes checked against the sources when the
 *  landing chart was made); (GPU-hours, label, source). Models absent here have none published. */
const COMPUTE: Record<string, [number, string, string]> = {
  tabpfn_v2: [2688, '~2 weeks on 8 RTX 2080 Ti', 'Hollmann et al., Nature 2025, Methods: “around 2 weeks on one node with eight Nvidia RTX 2080 Ti GPUs”'],
  tabicl_v2: [588, '24.5 H100-days', 'Qu et al., arXiv:2602.11139, §4.1: “totaling 24.5 GPU-days per model” (H100)'],
  tabicl_v1_1: [1440, '20 days on 3 A100', 'Qu et al., ICML 2025, §4.2: “20 days on three A100 GPUs”'],
  mitra_v1: [480, '~60 h on 8 A100', 'Zhang et al., arXiv:2510.21204, App. B.3.2: “approximately 60 hours on 8 GPUs (Nvidia A100s)”'],
};
const NOT_PUBLISHED: Record<string, string> = {
  tabpfn_v2_5: 'Prior Labs, arXiv:2511.08667: no training compute stated',
  realtabpfn_v2_5: 'Prior Labs, arXiv:2511.08667: no training compute stated',
  tabpfn_v3: 'Prior Labs, TabPFN-3 technical report, arXiv:2605.13986: no training compute stated',
  tabpfn_v2_6: 'Prior Labs: no training compute found in published material',
  tabpfn_v3_5: 'Prior Labs: no training compute found in published material',
  tabdpt: 'Ma et al., arXiv:2410.18164: A100 GPUs, 600K steps, no training duration stated',
  mitra_v2: 'Mitra-v2 technical report, arXiv:2609.04540: 4 nodes × 8 H200, no training duration stated',
  limix_2: 'LimiX-2, arXiv:2609.17488: no training compute stated',
  limix_16m: 'LimiX, arXiv:2509.03505: no training compute stated',
  kumo_tabular: 'NVIDIA Kumo-Tabular model card: no training compute stated',
  kumo_tabular_medium: 'NVIDIA Kumo-Tabular model card: no training compute stated',
  kumo_tabular_small: 'NVIDIA Kumo-Tabular model card: no training compute stated',
};
/** Inference rows/s: the design's figures (Vallix's own measurements, carried over unchanged from the previous
 *  landing chart); only these models were measured. */
const RPS: Record<string, number> = {
  [OURS]: 760000, tabpfn_v2: 21000, tabicl_v2: 31000, tabicl_v1_1: 25000, mitra_v1: 18000,
  tabpfn_v2_5: 22000, limix_16m: 14000, kumo_tabular: 9000, kumo_tabular_small: 26000,
};

export type Task = 'cla' | 'reg';
export type Ranked = { id: string; mr: number; place: number };
export type Result = {
  place: number; placeAcc: number; placeCal: number; of: number;
  best: string; vsBest: number; pBest: number | null; better: number; tables: number;
  vsBase: number; pBase: number | null;
};
export type Cell = { b: string; t: Task; m: number; field: number; rows: Ranked[]; res: Result };
export type Choice = { bench: string; table: string; chosen: string; kind: string; n0: number | null; steps: number };
export type BenchData = {
  source: typeof SOURCE;
  benches: { k: string; l: string; family: string; ms: number[] }[];
  models: Record<string, { n: string; role: 'ours' | 'base' | 'released' }>;
  cells: Record<string, Cell>;
  choices: Choice[];
};

/** RFC 4180 CSV (quoted fields allowed) -> rows of named text fields. */
export function parseCsv(text: string): Record<string, string>[] {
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
const numOrNull = (s: string) => (s === '' || s.toLowerCase() === 'nan' ? null : num(s));
export const cellKey = (b: string, t: Task, m: number) => `${b}|${t}|${m}`;

export function buildData(lbCsv: string, resCsv: string, choicesCsv: string): BenchData {
  const cells: BenchData['cells'] = {};
  for (const r of parseCsv(resCsv)) {
    const t = r.task as Task, m = num(r.m);
    const [better, tables] = r.better_best.split('/').map(num);
    cells[cellKey(r.bench, t, m)] = {
      b: r.bench, t, m, field: 0, rows: [],
      res: {
        place: num(r.place_primary), placeAcc: num(r.place_acc), placeCal: num(r.place_cal), of: num(r.of),
        best: r.best_released, vsBest: num(r['vs_best_%']), pBest: numOrNull(r.p_best), better, tables,
        vsBase: num(r['vs_kumo_small_%']), pBase: numOrNull(r.p_kumo_small),
      },
    };
  }
  const models: BenchData['models'] = {};
  for (const r of parseCsv(lbCsv)) {
    const c = cells[cellKey(r.bench, r.task as Task, num(r.m))];
    if (!c) throw new Error(`leaderboards.csv: cell ${r.bench} ${r.task} ${r.m} is not in results.csv`);
    c.rows.push({ id: r.model, mr: num(r.mean_rank), place: num(r.place) });
    c.field = num(r.field);
    models[r.model] ??= { n: NAMES[r.model] ?? r.model, role: r.model === OURS ? 'ours' : r.model === BASE ? 'base' : 'released' };
  }
  for (const c of Object.values(cells)) {
    const v = c.rows.find((x) => x.id === OURS);
    if (!v || v.place !== c.res.place) throw new Error(`cell ${c.b} ${c.t} ${c.m}: valli's place differs between the two files`);
    c.rows.sort((a, b) => a.place - b.place || a.mr - b.mr);
  }
  const benches = BENCHES.map((b) => ({
    ...b, ms: [...new Set(Object.values(cells).filter((c) => c.b === b.k).map((c) => c.m))].sort((x, y) => x - y),
  })).filter((b) => b.ms.length);
  const choices = parseCsv(choicesCsv).map((r) => ({
    bench: r.benchmark, table: r.table, chosen: r.chosen, kind: r.kind,
    n0: r.n0 === 'inf' ? null : num(r.n0),   // inf: "full", the fine-tuned weights as they are (no mixing)
    steps: num(r.fine_tune_steps),
  }));
  return { source: SOURCE, benches, models, cells, choices };
}

let loaded: Promise<BenchData> | undefined;
/** The valli 1.0 benchmark, loaded once per page view. */
export function loadBenchmarks(): Promise<BenchData> {
  loaded ??= Promise.all([
    import('./data/benchmarks/v1/leaderboards.csv?raw'),
    import('./data/benchmarks/v1/results.csv?raw'),
    import('./data/benchmarks/v1/choices.csv?raw'),
  ]).then(([lb, res, ch]) => buildData(lb.default, res.default, ch.default));
  return loaded;
}

/** Each model's mean place over the cells it is ranked in. */
export function meanPlaces(d: BenchData) {
  const acc: Record<string, number[]> = {};
  for (const c of Object.values(d.cells)) for (const r of c.rows) (acc[r.id] ??= []).push(r.place);
  return Object.entries(acc).map(([id, ps]) => ({
    id, cells: ps.length, mean: ps.reduce((s, x) => s + x, 0) / ps.length,
    firsts: ps.filter((p) => p === 1).length, top3: ps.filter((p) => p <= 3).length,
  }));
}

export const HERO_N = 15;

/** Pretrained tabular foundation models (family "TFM" in the benchmark's models.csv, kept in data/benchmarks/v0/):
 *  the landing chart's x axis is pretraining compute, which models trained per table (trees, linear, ...) do not have. */
const PRETRAINED = new Set([
  'causilo', 'exaone_tabular', 'iltm', 'kumo_tabular', 'kumo_tabular_medium', 'kumo_tabular_small', 'limix_16m', 'limix_2',
  'limix_2m', 'mitra_v1', 'mitra_v2', 'orion_bix', 'orion_msp', 'orion_msp_v1_5', 'realtabpfn_v2_5', 'tabdpt', 'tabfm_v1_0',
  'tabfm_v1_1', 'tabicl_v1_1', 'tabicl_v2', 'tabldm', 'tabpfn_v2', 'tabpfn_v2_5', 'tabpfn_v2_6', 'tabpfn_v3', 'tabpfn_v3_5',
  'tabstar', 'tabswift',
]);

/** The landing chart: valli and the pretrained tabular foundation models ranked in every cell, by mean place over all
 *  of them, against the compute it took to train each one (valli: one build per table, on top of released
 *  Kumo-small). */
export function heroData(d: BenchData) {
  const nCells = Object.keys(d.cells).length;
  const everywhere = meanPlaces(d).filter((x) => x.cells === nCells && (x.id === OURS || PRETRAINED.has(x.id)))
    .sort((a, b) => a.mean - b.mean).slice(0, HERO_N);
  if (!everywhere.some((x) => x.id === OURS)) throw new Error('valli is not among the models ranked in every cell');
  const build = VALLI_BUILD_TIME;
  const models = everywhere.map(({ id, mean }) => {
    const ours = id === OURS;
    const [h, hl, src] = ours
      ? [build.minutes / 60, `~${Math.round(build.minutes)} min per table`, `measured valli build: ${build.detail}, on top of released Kumo-small`]
      : COMPUTE[id] ?? [null, 'not published', NOT_PUBLISHED[id] ?? 'no training compute found in published material'];
    return { n: d.models[id].n, ours, place: mean, h, hl, src, rps: RPS[id] ?? null };
  });
  return { source: d.source, nCells, models };
}
