/**
 * The numbers behind the Benchmarks page: the valli team's benchmark files for the frontend (github VallixLabs/valli
 * @ deddeca, benchmarks/raw/data/), copied verbatim into data/benchmarks/v2/ and read here as CSV at run time (lazy
 * `?raw` imports, so they load with the page). Definitions: data/benchmarks/v2/README.source.md.
 *   leaderboard.csv           one row per benchmark × task × labelled rows (m) × field × model
 *   overall.csv               the three benchmarks together (each one third), both tasks, m = 50 and 200
 *   overall_by_task.csv       the same, per task
 *   valli_by_m.csv            valli's place at every m, with the best other model
 *   models.csv                display name, kind and how each model was run, per benchmark
 *   reliability_bins.csv      reliability diagrams (classification)  } loaded when the Calibration slide is first
 *   quantile_calibration.csv  quantile calibration (regression)      } shown (1.3 MB together)
 * Nothing here invents a number: rows are parsed, and the page only chooses, sorts and formats them.
 *
 * The previous data (valli 1.0's first published benchmark, data/benchmarks/v1/) and its loader (benchdata.v1.ts) are
 * kept as a backup and not read.
 */

export const SOURCE = { repo: 'VallixLabs/valli', commit: 'deddeca', path: 'benchmarks/raw/' };

export type Task = 'classification' | 'regression';
export type Field = 'in_context' | 'all';
/** A mean and its 95% bootstrap interval (null where the file has none). */
export type Ci = { v: number | null; lo: number | null; hi: number | null };

export type LbRow = {
  bench: string; task: Task; m: number; field: Field; model: string; name: string; kind: string; ranked: boolean;
  place: number | null; meanRank: number | null; win: Ci; acc: Ci; cal: Ci; cov90: number | null;
  coverage: number; tables: number; tasksUsed: number; fieldSize: number; fieldTables: number; fieldTasks: number;
};
export type OverallRow = {
  m: number; field: Field; place: number; model: string; name: string; kind: string; win: Ci; meanRank: number;
  clfAcc: number | null; clfCal: number | null; regAcc: number | null; regCal: number | null; regCov90: number | null; fieldSize: number;
};
export type OverallTaskRow = {
  m: number; field: Field; task: Task; model: string; name: string; kind: string; fieldSize: number; place: number;
  acc: Ci; cal: Ci; win: Ci;
};
export type ValliByM = {
  bench: string; task: Task; m: number; field: Field; fieldSize: number; tables: number; ran: boolean;
  place: number | null; win: number | null; acc: number | null; cal: number | null;
  best: { name: string; kind: string; place: number | null; win: number | null; acc: number | null; cal: number | null };
};
export type RelBin = { bench: string; m: number; model: string; lo: number; hi: number; rows: number; x: number | null; y: number | null; ece: number | null; tasks: number; pooled: number };
export type QcPoint = { bench: string; m: number; model: string; level: number; y: number | null; qce: number | null; tasks: number; pooled: number };
export type Calibration = { rel: RelBin[]; qc: QcPoint[] };

export type BenchData = {
  source: typeof SOURCE;
  lb: LbRow[];
  overall: OverallRow[];
  overallTask: OverallTaskRow[];
  byM: ValliByM[];
  /** model id -> benchmark -> how the model was run there ("" when nothing to note) */
  notes: Record<string, Record<string, string>>;
  calibration: () => Promise<Calibration>;
};

/** RFC 4180 CSV (quoted fields allowed) -> rows of named text fields. Refuses a file without the expected columns. */
export function parseCsv(text: string, need: string[] = []): Record<string, string>[] {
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
  const missing = need.filter((k) => !head.includes(k));
  if (missing.length) throw new Error(`benchmark file without the columns ${missing.join(', ')}`);
  return body.map((r) => Object.fromEntries(head.map((h, j) => [h, r[j] ?? ''])));
}

const num = (s: string) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`not a number: "${s}"`); return v; };
const opt = (s: string) => (s === '' || s.toLowerCase() === 'nan' ? null : num(s));
const bool = (s: string) => { if (s !== 'True' && s !== 'False') throw new Error(`not True/False: "${s}"`); return s === 'True'; };
const ci = (r: Record<string, string>, k: string): Ci => ({ v: opt(r[k]), lo: opt(r[k + '_lo']), hi: opt(r[k + '_hi']) });
const task = (s: string) => { if (s !== 'classification' && s !== 'regression') throw new Error(`unknown task "${s}"`); return s as Task; };
const field = (s: string) => { if (s !== 'in_context' && s !== 'all') throw new Error(`unknown field "${s}"`); return s as Field; };

export function buildData(t: { lb: string; overall: string; overallTask: string; byM: string; models: string }): Omit<BenchData, 'calibration'> {
  const lb = parseCsv(t.lb, ['bench', 'task', 'm', 'field', 'model', 'name', 'kind', 'ranked', 'place', 'mean_rank', 'win_rate', 'acc', 'cal', 'cov90', 'field_size']).map((r) => ({
    bench: r.bench, task: task(r.task), m: num(r.m), field: field(r.field), model: r.model, name: r.name, kind: r.kind,
    ranked: bool(r.ranked), place: opt(r.place), meanRank: opt(r.mean_rank), win: ci(r, 'win_rate'), acc: ci(r, 'acc'),
    cal: ci(r, 'cal'), cov90: opt(r.cov90), coverage: num(r.coverage), tables: num(r.tables), tasksUsed: num(r.tasks_used),
    fieldSize: num(r.field_size), fieldTables: num(r.field_tables), fieldTasks: num(r.field_tasks),
  }));
  const overall = parseCsv(t.overall, ['m', 'field', 'place', 'model', 'win_rate', 'clf_acc', 'reg_acc']).map((r) => ({
    m: num(r.m), field: field(r.field), place: num(r.place), model: r.model, name: r.name, kind: r.kind, win: ci(r, 'win_rate'),
    meanRank: num(r.mean_rank), clfAcc: opt(r.clf_acc), clfCal: opt(r.clf_cal), regAcc: opt(r.reg_acc), regCal: opt(r.reg_cal),
    regCov90: opt(r.reg_cov90), fieldSize: num(r.field_size),
  }));
  const overallTask = parseCsv(t.overallTask, ['m', 'field', 'task', 'model', 'place', 'acc', 'cal', 'win_rate']).map((r) => ({
    m: num(r.m), field: field(r.field), task: task(r.task), model: r.model, name: r.name, kind: r.kind, fieldSize: num(r.field_size),
    place: num(r.place), acc: ci(r, 'acc'), cal: ci(r, 'cal'), win: ci(r, 'win_rate'),
  }));
  const byM = parseCsv(t.byM, ['bench', 'task', 'm', 'field', 'valli_ran', 'valli_place', 'best_other_name']).map((r) => ({
    bench: r.bench, task: task(r.task), m: num(r.m), field: field(r.field), fieldSize: num(r.field_size), tables: num(r.tables),
    ran: bool(r.valli_ran), place: opt(r.valli_place), win: opt(r.valli_win_rate), acc: opt(r.valli_acc), cal: opt(r.valli_cal),
    best: { name: r.best_other_name, kind: r.best_other_kind, place: opt(r.best_other_place), win: opt(r.best_other_win_rate), acc: opt(r.best_other_acc), cal: opt(r.best_other_cal) },
  }));
  const notes: BenchData['notes'] = {};
  for (const r of parseCsv(t.models, ['model', 'bench', 'run_note'])) (notes[r.model] ??= {})[r.bench] = r.run_note;
  // The pages show valli everywhere it ran: its rows must be there and ranked (README: valli is run up to m = 200).
  for (const r of byM) {
    const v = lb.find((x) => x.bench === r.bench && x.task === r.task && x.m === r.m && x.field === r.field && x.model === 'valli');
    if (r.ran !== !!v || (v && v.place !== r.place)) throw new Error(`valli at ${r.bench} ${r.task} m=${r.m} ${r.field}: leaderboard.csv and valli_by_m.csv disagree`);
  }
  return { source: SOURCE, lb, overall, overallTask, byM, notes };
}

let loaded: Promise<BenchData> | undefined;
/** The benchmark, loaded once per page view; the calibration curves on first use. */
export function loadBenchmarks(): Promise<BenchData> {
  let calib: Promise<Calibration> | undefined;
  const calibration = () => calib ??= Promise.all([
    import('./data/benchmarks/v2/reliability_bins.csv?raw'),
    import('./data/benchmarks/v2/quantile_calibration.csv?raw'),
  ]).then(([rb, qc]) => ({
    rel: parseCsv(rb.default, ['bench', 'm', 'model', 'bin', 'bin_lo', 'bin_hi', 'rows', 'mean_confidence', 'observed_accuracy', 'pooled_ece_10bins']).map((r) => ({
      bench: r.bench, m: num(r.m), model: r.model, lo: num(r.bin_lo), hi: num(r.bin_hi), rows: num(r.rows),
      x: opt(r.mean_confidence), y: opt(r.observed_accuracy), ece: opt(r.pooled_ece_10bins), tasks: num(r.tasks_pooled), pooled: num(r.rows_pooled),
    })),
    qc: parseCsv(qc.default, ['bench', 'm', 'model', 'nominal_level', 'observed_fraction', 'pooled_qce_7levels']).map((r) => ({
      bench: r.bench, m: num(r.m), model: r.model, level: num(r.nominal_level), y: opt(r.observed_fraction),
      qce: opt(r.pooled_qce_7levels), tasks: num(r.tasks_pooled), pooled: num(r.rows_pooled),
    })),
  }));
  loaded ??= Promise.all([
    import('./data/benchmarks/v2/leaderboard.csv?raw'),
    import('./data/benchmarks/v2/overall.csv?raw'),
    import('./data/benchmarks/v2/overall_by_task.csv?raw'),
    import('./data/benchmarks/v2/valli_by_m.csv?raw'),
    import('./data/benchmarks/v2/models.csv?raw'),
  ]).then(([lb, overall, overallTask, byM, models]) => ({
    ...buildData({ lb: lb.default, overall: overall.default, overallTask: overallTask.default, byM: byM.default, models: models.default }),
    calibration,
  }));
  return loaded;
}
