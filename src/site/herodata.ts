/**
 * The landing chart's numbers: the valli team's hero on the 8-1,024-row grid (github VallixLabs/valli @ d5c751f,
 * benchmarks/raw/grid/), copied verbatim into data/benchmarks/grid/ and read here as CSV at run time (a lazy `?raw`
 * import, so it loads with the landing page only):
 *   hero_hover.csv   one row per model × quality measure (`metric`: elo, avg_rank, accuracy, auc) × labelled rows (32,
 *                    64) × field (`in_context`, or `all`: every model the team ran, Elo only): y with its 95% interval,
 *                    x = compute to build the model (H100-equivalent GPU-hours, published or estimated, with a range),
 *                    and the three short hover lines (`hover_1..3`)
 * The team's spec: grid/FRONTEND.source.md ("Hero": 32 labelled rows, Elo with random forest = 1,000, the three real
 * benchmarks together); what the numbers mean: grid/README.source.md. Nothing here invents a number: rows are parsed
 * and passed on as they are; the only thing added is the company line over the names of NVIDIA's, Prior Labs' and
 * Google's models (`by`, from the file's `company` column).
 *
 * The first hero (win rate, data/benchmarks/v2/hero/) is kept, not imported, in herodata.winrate.ts.
 */

export const OURS = 'kumo_small_pst1';   // valli's id in the hero files (name: "valli")

/** The hero (FRONTEND.source.md): Elo with random forest = 1,000 (field `all`, the TabArena convention) at 32
 *  labelled rows. The file also has 64 rows, and Elo among the in-context models only (field `in_context`). */
export const HERO = { metric: 'elo', m: 32, field: 'all' };

/** The companies the chart names over their models' names (the file's `company` -> the name shown); the other models
 *  are labelled by name only. The hover keeps every company's full name. */
const BRAND: Record<string, string> = { NVIDIA: 'NVIDIA', 'Prior Labs': 'Prior Labs', 'Google Research': 'Google' };
/** "NVIDIA’s", "Prior Labs’", "Google’s": the line written in bold over each model's name. */
const possessive = (s: string) => (s.endsWith('s') ? s + '’' : s + '’s');

export type HeroModel = {
  id: string; n: string; company: string; ours: boolean;
  /** the company line over the name on the chart, e.g. "NVIDIA’s" ("" for the models labelled by name only) */
  by: string;
  /** the quality measure at `m` labelled rows, with its 95% interval */
  y: number; yLo: number; yHi: number;
  /** compute to build, H100-equivalent GPU-hours, with its range */
  x: number; xLo: number; xHi: number;
  /** the three hover lines: name · company, H100-hours to train, the measure */
  hover: [string, string, string];
};
export type HeroData = {
  metric: string; m: number; models: HeroModel[];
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

export function buildHero(hoverCsv: string, { metric, m, field } = HERO): HeroData {
  const rows = parseCsv(hoverCsv, ['model', 'name', 'company', 'metric', 'm', 'field', 'y', 'y_lo', 'y_hi', 'x', 'x_lo', 'x_hi', 'hover_1', 'hover_2', 'hover_3'])
    .filter((r) => r.metric === metric && num(r.m) === m && r.field === field);
  const what = `${metric} at ${m} rows (${field})`;
  if (!rows.length) throw new Error(`hero_hover.csv: no rows for ${what}`);
  if (new Set(rows.map((r) => r.model)).size !== rows.length) throw new Error(`hero_hover.csv: a model twice for ${what}`);
  if (!rows.some((r) => r.model === OURS)) throw new Error('hero_hover.csv: no row for valli');
  const models = rows.map((r) => ({
    id: r.model, n: r.name, company: r.company, ours: r.model === OURS, by: BRAND[r.company] ? possessive(BRAND[r.company]) : '',
    y: num(r.y), yLo: num(r.y_lo), yHi: num(r.y_hi), x: num(r.x), xLo: num(r.x_lo), xHi: num(r.x_hi),
    hover: [r.hover_1, r.hover_2, r.hover_3] as [string, string, string],
  }));
  return { metric, m, models };
}

let loaded: Promise<HeroData> | undefined;
/** The hero's data, loaded once per page view. */
export function loadHero(): Promise<HeroData> {
  loaded ??= import('./data/benchmarks/grid/hero_hover.csv?raw').then((h) => buildHero(h.default));
  return loaded;
}
