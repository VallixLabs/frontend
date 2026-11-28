/**
 * The landing chart's numbers: the valli team's hero (github VallixLabs/valli @ cad98d6, benchmarks/raw/hero_v2/),
 * copied verbatim into data/benchmarks/v2/hero_v2/ and read here as CSV at run time (a lazy `?raw` import, so it loads
 * with the landing page only):
 *   hero_hover.csv   one row per model × quality measure (`metric`: elo, avg_rank, accuracy, auc) at 50 labelled rows:
 *                    y with its 95% interval, x = compute to build the model (H100-equivalent GPU-hours, published or
 *                    estimated, with a range), and the three short hover lines (`hover_1..3`)
 * How to show it: hero_v2/FRONTEND.source.md ("Hero"); what the numbers mean: hero_v2/README.source.md. Nothing here
 * invents a number: rows are parsed and passed on as they are.
 *
 * The previous chart (win rate, data/benchmarks/v2/hero/) is kept, not imported, in herodata.winrate.ts.
 */

export const OURS = 'kumo_small_pst1';   // valli's id in the hero files (name: "valli")

/** The quality measure on y. README.source.md: "That is why the hero uses Elo." */
export const HERO_METRIC = 'elo';

/** What y and x mean, one line each, as under the team's hero_v2/hero.png (FRONTEND.source.md: "Below the chart:
 *  only what x and y mean"). The short forms are for phones. */
export const Y_MEANS = 'y — Elo with random forest = 1,000, as on TabArena: from all head-to-head comparisons on the same held-out rows among every model we ran, incl. tuned classical baselines (lower log loss or CRPS wins). 50 labelled rows per table; held-out rows of real-world tables (TabArena, real scientific, real business).';
export const X_MEANS = 'x — GPU-hours to train the model, in H100 equivalents: as published, otherwise estimated from parameters × training tables.';
export const Y_SHORT = 'y — Elo with random forest = 1,000 (as on TabArena), from head-to-head comparisons on held-out rows of real-world tables, 50 labelled rows per table.';
export const X_SHORT = 'x — GPU-hours to train, in H100 equivalents: published, or estimated.';

/** Labelled rows of each table valli's set-up may use, which the other models do not see (hero/SOURCES.source.md,
 *  "Known asymmetry": "valli sets aside up to 1,000 labelled rows of each table … This is stated on the figure."). */
export const VALLI_SETUP_ROWS = 1000;

export type HeroModel = {
  id: string; n: string; company: string; ours: boolean;
  /** the quality measure at `m` labelled rows, with its 95% interval */
  y: number; yLo: number; yHi: number;
  /** compute to build, H100-equivalent GPU-hours, with its range */
  x: number; xLo: number; xHi: number;
  /** the three hover lines: name · company, H100-hours to train, the measure */
  hover: [string, string, string];
};
export type HeroData = {
  metric: string; m: number; models: HeroModel[];
  yMeans: string; xMeans: string; yShort: string; xShort: string; setupRows: number;
};

/** RFC 4180 CSV (quoted fields allowed) -> rows of named text fields. Refuses a file without the expected columns. */
function parseCsv(text: string, need: string[]): Record<string, string>[] {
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
  if (missing.length) throw new Error(`hero_hover.csv without the columns ${missing.join(', ')}`);
  return body.map((r) => Object.fromEntries(head.map((h, j) => [h, r[j] ?? ''])));
}

const num = (s: string) => { const v = Number(s); if (s === '' || Number.isNaN(v)) throw new Error(`not a number: "${s}"`); return v; };

export function buildHero(hoverCsv: string, metric = HERO_METRIC): HeroData {
  const rows = parseCsv(hoverCsv, ['model', 'name', 'company', 'metric', 'm', 'y', 'y_lo', 'y_hi', 'x', 'x_lo', 'x_hi', 'hover_1', 'hover_2', 'hover_3'])
    .filter((r) => r.metric === metric);
  if (!rows.length) throw new Error(`hero_hover.csv: no rows for ${metric}`);
  const ms = [...new Set(rows.map((r) => num(r.m)))];
  if (ms.length !== 1) throw new Error(`hero_hover.csv: ${metric} at more than one context size`);
  if (new Set(rows.map((r) => r.model)).size !== rows.length) throw new Error(`hero_hover.csv: a model twice for ${metric}`);
  if (!rows.some((r) => r.model === OURS)) throw new Error('hero_hover.csv: no row for valli');
  const models = rows.map((r) => ({
    id: r.model, n: r.name, company: r.company, ours: r.model === OURS,
    y: num(r.y), yLo: num(r.y_lo), yHi: num(r.y_hi), x: num(r.x), xLo: num(r.x_lo), xHi: num(r.x_hi),
    hover: [r.hover_1, r.hover_2, r.hover_3] as [string, string, string],
  }));
  return { metric, m: ms[0], models, yMeans: Y_MEANS, xMeans: X_MEANS, yShort: Y_SHORT, xShort: X_SHORT, setupRows: VALLI_SETUP_ROWS };
}

let loaded: Promise<HeroData> | undefined;
/** The hero's data, loaded once per page view. */
export function loadHero(): Promise<HeroData> {
  loaded ??= import('./data/benchmarks/v2/hero_v2/hero_hover.csv?raw').then((h) => buildHero(h.default));
  return loaded;
}
