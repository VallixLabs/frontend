import { columns, rowsOf } from './benchdata';

/**
 * Anvayah's benchmark (table structure recognition) for the Benchmarks page: data/benchmarks/anvayah/results.csv, a
 * cell-for-cell copy of section 1 of VallixLabs/anvayah benchmarks/pdf-input.md (the out-of-sample tables, read from
 * their words), made by scripts/anvayah-bench.py; see data/benchmarks/anvayah/README.md. Nothing is computed here.
 */
export const ANV_SOURCE = { repo: 'VallixLabs/anvayah', commit: '32f18d4', path: 'benchmarks/pdf-input.md', section: 1 };

export type AnvCorpus = { key: string; label: string; short: string; tables: number };
export type AnvSystem = { id: string; name: string; maker: string; params: number; ours: boolean };
/** [mean, lo, hi]; lo = hi = mean where the source gives no interval */
export type AnvScore = [number, number, number];
export type AnvData = {
  source: typeof ANV_SOURCE;
  corpora: AnvCorpus[];
  systems: AnvSystem[];
  /** the metrics the file holds, in page order */
  metrics: string[];
  score(corpus: string, metric: string, system: string): AnvScore | null;
};

const SHORT: Record<string, string> = { 'pubtables-1m': 'PubT-1M', 'pubtables-v2': 'PubT-v2', scitsr: 'SciTSR', 'fintabnet-c': 'FinTab.c' };
// metric -> its column(s); percentages become fractions. TEDS / TEDS-S are read when the file has them.
const COLS: [string, string, string?, string?, number?][] = [
  ['grits_top', 'grits_top'], ['grits_con', 'grits_con'], ['cell', 'cell', 'cell_lo', 'cell_hi'],
  ['teds', 'teds'], ['teds_s', 'teds_s'], ['exact', 'exact_pct', undefined, undefined, 100], ['cols', 'cols_exact_pct', undefined, undefined, 100],
];

const num = (s: string) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`anvayah results.csv: not a number: "${s}"`); return v; };

export function buildAnvayah(text: string): AnvData {
  const [h, ...body] = rowsOf(text);
  const c = columns(h, ['dataset', 'dataset_label', 'n_tables', 'system', 'name', 'maker', 'parameters'], 'anvayah results.csv');
  const have = COLS.filter(([, col]) => h.includes(col));
  const corpora: AnvCorpus[] = [], systems: AnvSystem[] = [], scores = new Map<string, AnvScore>();
  for (const r of body) {
    const ds = r[c.dataset], id = r[c.system];
    if (!corpora.some((x) => x.key === ds)) corpora.push({ key: ds, label: r[c.dataset_label], short: SHORT[ds] ?? r[c.dataset_label], tables: num(r[c.n_tables]) });
    if (!systems.some((x) => x.id === id)) systems.push({ id, name: r[c.name], maker: r[c.maker], params: num(r[c.parameters]), ours: id === 'anvayah' });
    for (const [k, col, lo, hi, div = 1] of have) {
      const s = r[h.indexOf(col)];
      if (s === '') continue;
      const v = num(s) / div;
      scores.set(`${ds}|${k}|${id}`, lo && hi ? [v, num(r[h.indexOf(lo)]) / div, num(r[h.indexOf(hi)]) / div] : [v, v, v]);
    }
  }
  if (!systems.some((s) => s.ours)) throw new Error('anvayah results.csv: no row for Anvayah');
  return {
    source: ANV_SOURCE, corpora, systems,
    metrics: have.map(([k]) => k).filter((k) => [...scores.keys()].some((x) => x.split('|')[1] === k)),
    score: (corpus, metric, system) => scores.get(`${corpus}|${metric}|${system}`) ?? null,
  };
}

let loaded: Promise<AnvData> | undefined;
export function loadAnvayah(): Promise<AnvData> {
  loaded ??= import('./data/benchmarks/anvayah/results.csv?raw').then((m) => buildAnvayah(m.default));
  return loaded;
}
