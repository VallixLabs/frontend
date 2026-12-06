/**
 * The numbers behind the Benchmarks page: the valli team's benchmark on the 8-1,024-row grid (github VallixLabs/valli
 * @ d5c751f, benchmarks/raw/grid/), copied verbatim into data/benchmarks/grid/ and read here as CSV at run time (lazy
 * `?raw` imports, so they load with the page). Definitions: data/benchmarks/grid/README.source.md; how the team asks
 * the pages to show them: data/benchmarks/grid/FRONTEND.source.md.
 *   metrics.csv               one row per labelled rows (m) × benchmark (scope) × task × field × model × metric, with
 *                             its 95% interval, the tables behind it and the size of the field
 *   models.csv                display name, group and a note on how each model was run
 *   reliability_bins.csv      reliability curves (classification)          } loaded when the Calibration slide is
 *   quantile_calibration.csv  quantile calibration curves (regression)     } first shown (3.4 MB together)
 *   per_table.csv             every metric per model × table × labelled rows } loaded when the Per table slide is
 *   per_table_ranks.csv       places per table (from results.html; see scripts/per-table-ranks.py) } first shown
 * Nothing here invents a number: rows are parsed, and the page only chooses, sorts and formats them. The one thing
 * derived is a model's place, which the team defines as its order by average rank within the field (`place()`).
 * Updated by: copying the same files from a newer valli checkout and running scripts/per-table-ranks.py.
 */

export const SOURCE = { repo: 'VallixLabs/valli', commit: 'd5c751f', path: 'benchmarks/raw/grid/' };
/** valli's id in the team's files (display name "valli"). */
export const OURS = 'kumo_small_pst1';

export const SCOPES = ['overall', 'tabarena', 'scientific', 'business', 'synthetic', 'synthetic_cont'] as const;
export type Scope = (typeof SCOPES)[number];
/** `all` is both tasks together. */
export type Task = 'all' | 'classification' | 'regression';
export type Field = 'in_context' | 'all';
export const METRICS = ['elo', 'avg_rank', 'accuracy', 'auc', 'logloss', 'brier', 'ece', 'r2', 'rmse_n', 'crps_n', 'mae', 'cal_err', 'cov90'] as const;
export type Metric = (typeof METRICS)[number];

/** One model's value of one metric in one cell, with its 95% interval. */
export type Val = { model: string; v: number; lo: number | null; hi: number | null };
/** Every model's value of one metric at m labelled rows, one benchmark, task and field. */
export type Cell = { nTables: number; fieldSize: number; rows: Val[] };
export type Model = { id: string; name: string; group: string; note: string };

export type RelBin = { lo: number; hi: number; share: number; x: number | null; y: number | null };
export type QcPoint = { level: number; y: number | null };
export type Calibration = {
  /** reliability bins of one model at m rows on one benchmark, in bin order */
  rel(m: number, scope: Scope, model: string): RelBin[];
  /** quantile calibration points of one model at m rows on one benchmark, by level */
  qc(m: number, scope: Scope, model: string): QcPoint[];
};

/** The Per table slide's data. */
export type PerTable = {
  /** benchmark -> task -> its tables, sorted */
  tables: Record<string, Record<'classification' | 'regression', string[]>>;
  /** `${dataset}|${m}` -> model -> metric means over the model's own scored splits, and `n` = those splits */
  per: Map<string, Map<string, Record<string, number>>>;
  /** `${dataset}|${m}|${field}` -> the splits every compared model scored, and model -> [average rank, place] */
  ranks: Map<string, { units: number; r: Map<string, [number, number]> }>;
};

export type BenchData = {
  source: typeof SOURCE;
  /** valli's model id */
  ours: string;
  /** the numbers of labelled rows in the files, ascending */
  ms: number[];
  models: Record<string, Model>;
  cell(m: number, scope: Scope, task: Task, field: Field, metric: Metric): Cell | undefined;
  place: typeof place;
  calibration: () => Promise<Calibration>;
  perTable: () => Promise<PerTable>;
};

/** RFC 4180 CSV (quoted fields allowed) -> rows of fields; the first row is the header. */
function rowsOf(text: string): string[][] {
  // The large files have no quotes: splitting is then exact and much faster than the character loop.
  if (!text.includes('"')) return text.split(/\r?\n/).filter((l) => l !== '').map((l) => l.split(','));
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
  return rows;
}

/** Column positions by name; refuses a file without the expected columns. */
function columns(head: string[], need: string[], file: string): Record<string, number> {
  const missing = need.filter((k) => !head.includes(k));
  if (missing.length) throw new Error(`${file} without the columns ${missing.join(', ')}`);
  return Object.fromEntries(need.map((k) => [k, head.indexOf(k)]));
}

const num = (s: string) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`not a number: "${s}"`); return v; };
const opt = (s: string) => (s === '' || s.toLowerCase() === 'nan' ? null : num(s));
const key = (...p: (string | number)[]) => p.join('|');

export function buildData(t: { metrics: string; models: string }): Omit<BenchData, 'calibration' | 'perTable'> {
  const [mh, ...mb] = rowsOf(t.models);
  const mc = columns(mh, ['model', 'name', 'group', 'note'], 'models.csv');
  const models: Record<string, Model> = {};
  for (const r of mb) models[r[mc.model]] = { id: r[mc.model], name: r[mc.name], group: r[mc.group], note: r[mc.note] };
  if (!models[OURS]) throw new Error('models.csv: no row for valli');

  const [h, ...body] = rowsOf(t.metrics);
  const c = columns(h, ['m', 'scope', 'task', 'field', 'model', 'metric', 'value', 'lo', 'hi', 'n_tables', 'field_size'], 'metrics.csv');
  const cells = new Map<string, Cell>(), ms = new Set<number>();
  for (const r of body) {
    const task = r[c.task], field = r[c.field], metric = r[c.metric] as Metric;
    if (task !== 'all' && task !== 'classification' && task !== 'regression') throw new Error(`metrics.csv: unknown task "${task}"`);
    if (field !== 'in_context' && field !== 'all') throw new Error(`metrics.csv: unknown field "${field}"`);
    if (!METRICS.includes(metric)) throw new Error(`metrics.csv: unknown metric "${metric}"`);
    if (!models[r[c.model]]) throw new Error(`metrics.csv: model "${r[c.model]}" is not in models.csv`);
    const m = num(r[c.m]), k = key(m, r[c.scope], task, field, metric);
    ms.add(m);
    let cell = cells.get(k);
    if (!cell) cells.set(k, cell = { nTables: num(r[c.n_tables]), fieldSize: num(r[c.field_size]), rows: [] });
    else if (cell.nTables !== num(r[c.n_tables]) || cell.fieldSize !== num(r[c.field_size])) throw new Error(`metrics.csv: ${k} has more than one table count or field size`);
    if (cell.rows.some((x) => x.model === r[c.model])) throw new Error(`metrics.csv: ${r[c.model]} twice in ${k}`);
    cell.rows.push({ model: r[c.model], v: num(r[c.value]), lo: opt(r[c.lo]), hi: opt(r[c.hi]) });
  }
  return {
    source: SOURCE, ours: OURS, models, ms: [...ms].sort((a, b) => a - b), place,
    cell: (m, scope, task, field, metric) => cells.get(key(m, scope, task, field, metric)),
  };
}

/**
 * Places from a cell of average ranks (FRONTEND.source.md: "sort the field by average rank within the context and number
 * them"): 1 + the number of models with a lower average rank, so tied models share a place.
 */
export function place(avgRank: Cell | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (avgRank) for (const r of avgRank.rows) out.set(r.model, 1 + avgRank.rows.filter((o) => o.v < r.v).length);
  return out;
}

function buildCalibration(rb: string, qc: string): Calibration {
  const rel = new Map<string, RelBin[]>(), q = new Map<string, QcPoint[]>();
  const [rh, ...rbody] = rowsOf(rb);
  const r = columns(rh, ['m', 'scope', 'model', 'bin', 'bin_lo', 'bin_hi', 'share', 'mean_confidence', 'accuracy'], 'reliability_bins.csv');
  for (const x of rbody) {
    const k = key(num(x[r.m]), x[r.scope], x[r.model]);
    let a = rel.get(k);
    if (!a) rel.set(k, a = []);
    a[num(x[r.bin])] = { lo: num(x[r.bin_lo]), hi: num(x[r.bin_hi]), share: num(x[r.share]), x: opt(x[r.mean_confidence]), y: opt(x[r.accuracy]) };
  }
  const [qh, ...qbody] = rowsOf(qc);
  const p = columns(qh, ['m', 'scope', 'model', 'level', 'observed'], 'quantile_calibration.csv');
  for (const x of qbody) {
    const k = key(num(x[p.m]), x[p.scope], x[p.model]);
    let a = q.get(k);
    if (!a) q.set(k, a = []);
    a.push({ level: num(x[p.level]), y: opt(x[p.observed]) });
  }
  q.forEach((a) => a.sort((u, v) => u.level - v.level));
  return {
    rel: (m, scope, model) => (rel.get(key(m, scope, model)) ?? []).filter(Boolean),
    qc: (m, scope, model) => q.get(key(m, scope, model)) ?? [],
  };
}

const PT_METRICS = ['auc', 'accuracy', 'logloss', 'brier', 'ece', 'r2', 'rmse_n', 'crps_n', 'mae', 'cal_err', 'cov90'];
function buildPerTable(perCsv: string, ranksCsv: string): PerTable {
  const [ph, ...pb] = rowsOf(perCsv);
  const c = columns(ph, ['model', 'bench', 'task', 'dataset', 'm', 'n_splits', ...PT_METRICS], 'per_table.csv');
  const per: PerTable['per'] = new Map(), where = new Map<string, [string, string]>();
  for (const r of pb) {
    const k = key(r[c.dataset], num(r[c.m]));
    let byModel = per.get(k);
    if (!byModel) per.set(k, byModel = new Map());
    const v: Record<string, number> = { n: num(r[c.n_splits]) };
    for (const mt of PT_METRICS) { const x = opt(r[c[mt]]); if (x != null) v[mt] = x; }
    byModel.set(r[c.model], v);
    where.set(r[c.dataset], [r[c.bench], r[c.task]]);
  }
  const [rh, ...rb] = rowsOf(ranksCsv);
  const q = columns(rh, ['dataset', 'm', 'field', 'units', 'model', 'avg_rank', 'place'], 'per_table_ranks.csv');
  const ranks: PerTable['ranks'] = new Map();
  for (const r of rb) {
    const k = key(r[q.dataset], num(r[q.m]), r[q.field]);
    let e = ranks.get(k);
    if (!e) ranks.set(k, e = { units: num(r[q.units]), r: new Map() });
    e.r.set(r[q.model], [num(r[q.avg_rank]), num(r[q.place])]);
  }
  // the tables: those with places, by benchmark and task
  const tables: PerTable['tables'] = {};
  const ranked = new Set([...ranks.keys()].map((k) => k.split('|')[0]));
  for (const [ds, [bench, task]] of where) {
    if (!ranked.has(ds) || (task !== 'classification' && task !== 'regression')) continue;
    ((tables[bench] ??= { classification: [], regression: [] })[task]).push(ds);
  }
  for (const t of Object.values(tables)) { t.classification.sort(); t.regression.sort(); }
  return { tables, per, ranks };
}

let loaded: Promise<BenchData> | undefined;
/** The benchmark, loaded once per page view; the calibration curves on first use. */
export function loadBenchmarks(): Promise<BenchData> {
  let calib: Promise<Calibration> | undefined;
  const calibration = () => calib ??= Promise.all([
    import('./data/benchmarks/grid/reliability_bins.csv?raw'),
    import('./data/benchmarks/grid/quantile_calibration.csv?raw'),
  ]).then(([rb, qc]) => buildCalibration(rb.default, qc.default));
  let pt: Promise<PerTable> | undefined;
  const perTable = () => pt ??= Promise.all([
    import('./data/benchmarks/grid/per_table.csv?raw'),
    import('./data/benchmarks/grid/per_table_ranks.csv?raw'),
  ]).then(([per, ranks]) => buildPerTable(per.default, ranks.default));
  loaded ??= Promise.all([
    import('./data/benchmarks/grid/metrics.csv?raw'),
    import('./data/benchmarks/grid/models.csv?raw'),
  ]).then(([metrics, models]) => ({ ...buildData({ metrics: metrics.default, models: models.default }), calibration, perTable }));
  return loaded;
}
