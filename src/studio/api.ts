/**
 * The Studio's slice of the backend API (backend/app/routes.py, types as in backend/app/schemas.py).
 *
 * A "run" is one uploaded table on the server. Predicting = POST /runs/{id}/infer with a model: the backend splits
 * the rows with a target value into context (70%) and held-out rows (30%), and the model predicts each held-out
 * row from the context, so every prediction can be compared with the real value. Baking = the same call with
 * model "valli": it starts a Valli build for the table, whose progress is reported in the Valli arm's note until
 * the model exists; that model then serves the predictions (Valli in the Studio's model list).
 *
 * The samples (SAMPLES) are tables on the server: their first rows have a target, the others "?". Their runs are
 * `predict_only`: the model predicts the "?" rows with every labelled row as context, so there is nothing to score
 * against; and Valli comes with a model baked in advance for each sample (`valli_baked`), so it predicts at once.
 */
import { request } from '../signin/api';

export type ModelKey = 'tabicl' | 'tabpfn' | 'kumo' | 'valli';
export type Task = 'classification' | 'regression';

export type Check = { label: string; value: string; ok: boolean };
export type ColumnInfo = { name: string; type: 'num' | 'cat'; cardinality: number; card_label: string; n_missing: number };
export type ArmScore = { loss: number | null; acc: number | null; cal: number | null; n_episodes: number };
export type Arm = { key: string; name: string; note: string; served: boolean; bias: string; scores: Record<string, ArmScore> };
/** Regression: `confidence` is the half-width of the 95% prediction interval, in the target's units. */
export type Prediction = { row: number; actual: string | number; predicted: string | number; confidence: number | '' };

export type Result = {
  model: ModelKey; contexts: number[]; arms: Arm[]; seconds: number; summary: string; task: Task;
  metric_name: string; point_name: string; cal_name: string; n_predictions: number; preview: Prediction[];
};

export type Run = {
  id: string; name: string; filename: string; source: 'upload' | 'paste' | 'demo'; target: string; task: Task;
  columns: ColumnInfo[]; checks: Check[]; compatible: boolean; state: 'empty' | 'rejected' | 'ready' | 'scored';
  n_rows: number; n_features: number; n_classes: number; class_names: string[]; shape: string; rows: string[][];
  elapsed: string; result: Result | null; unavailable: Partial<Record<ModelKey, string>>;
  /** a sample: the rows without a target are predicted, nothing is held out */
  predict_only: boolean;
  /** Valli has a model for this target (built, or baked in advance for a sample) */
  valli_baked: boolean;
};

export type JoinedRow = { i: number; cells: string[]; pred: Omit<Prediction, 'row'> | null };
export type RowPage = { offset: number; limit: number; total: number; columns: string[]; target: string; scored: boolean; rows: JoinedRow[] };
type PredictionPage = { offset: number; limit: number; total: number; rows: Prediction[] };
export type ModelStatus = { status: 'cold' | 'training' | 'ready' | 'error'; error: string | null; available: ModelKey[] };
/** One of the user's runs, newest first (GET /api/runs). The server keeps a user's 20 latest, in memory. */
export type HistoryRow = { id: string; name: string; table: string; state: Run['state'] };

/** One PDF page read by Anvayah as a table (POST /api/parse/pdf): `page` is 1-based; `header_rows` rows of the page
 * became the column names. */
export type ParsedPdf = { filename: string; page: number; page_count: number; columns: string[]; rows: string[][]; header_rows: number; seconds: number; credits_left?: number | null };

/** One cell of Anvayah's grid; row and column ends are inclusive (a header over two columns has col_end = col_start + 1). */
export type LayoutCell = { row_start: number; row_end: number; col_start: number; col_end: number; text: string; is_column_header: boolean };
/** One PDF page read by Anvayah, exactly as it laid the table out (POST /api/anvayah/parse): nothing flattened. */
export type ParsedLayout = { filename: string; page: number; page_count: number; n_rows: number; n_cols: number; cells: LayoutCell[]; seconds: number; credits_left?: number | null };

const json = <T,>(r: Response) => r.json() as Promise<T>;
const pdfForm = (file: File, page: number) => {
  const form = new FormData();
  form.append('file', file, file.name);
  form.append('page', String(page));
  return form;
};
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const studioApi = {
  /** Which model servers are answering right now. */
  modelStatus: async () => json<ModelStatus>(await request('/api/model')),

  /**
   * Read one page of a PDF as a table with Anvayah (Anvayah-OCR, on the server). The whole page is taken as the table,
   * so the page should hold only the table. Refusals of the PDF itself (encrypted, damaged, no such page, no table on
   * the page) come back as an ApiError (422) whose message says why.
   */
  parsePdf: async (file: File, page: number) => json<ParsedPdf>(await request('/api/parse/pdf', { method: 'POST', body: pdfForm(file, page) })),

  /** The same read, returned as Anvayah laid the table out (spanning cells, header marks; the Anvayah playground). */
  parseLayout: async (file: File, page: number) => json<ParsedLayout>(await request('/api/anvayah/parse', { method: 'POST', body: pdfForm(file, page) })),

  /** The user's runs still on the server. */
  history: async () => (await json<{ history: HistoryRow[] }>(await request('/api/runs'))).history,

  /** Upload a table (as CSV) and get its run: columns, compatibility checks, default target (last column). */
  createRun: async (csv: string, filename: string) => {
    const form = new FormData();
    form.append('file', new Blob([csv], { type: 'text/csv' }), filename);
    return json<Run>(await request('/api/runs', { method: 'POST', body: form }));
  },

  /** Open a sample (SAMPLES): the server makes the run from its own copy of the table, with Valli's model baked. */
  createSampleRun: async (id: SampleId) => {
    const form = new FormData();
    form.append('demo_id', id);
    return json<Run>(await request('/api/runs', { method: 'POST', body: form }));
  },

  getRun: async (id: string) => json<Run>(await request(`/api/runs/${encodeURIComponent(id)}`)),

  /** Change the column to predict. The server re-checks the table and drops any result or build for the old one. */
  setTarget: async (id: string, target: string) => json<Run>(await request(`/api/runs/${encodeURIComponent(id)}/target`, post({ target }))),

  infer: async (id: string, model: ModelKey) =>
    json<{ result: Result; state: string }>(await request(`/api/runs/${encodeURIComponent(id)}/infer`, post({ model }))),

  /** Table rows joined with the model's answer for the held-out ones (at most 200 per page). */
  rows: async (id: string, offset = 0, limit = 200) =>
    json<RowPage>(await request(`/api/runs/${encodeURIComponent(id)}/rows?offset=${offset}&limit=${limit}`)),

  /** Every held-out prediction of the run's current result, page by page (200 per request). */
  allPredictions: async (id: string): Promise<Prediction[]> => {
    const out: Prediction[] = [];
    for (let offset = 0; offset < 100_000; offset += 200) {
      const page = await json<PredictionPage>(await request(`/api/runs/${encodeURIComponent(id)}/predictions?offset=${offset}&limit=200`));
      out.push(...page.rows);
      if (page.rows.length < 200 || out.length >= page.total) break;
    }
    return out;
  },
};

/** The sample tables (synthetic; backend demos.SAMPLES): predict the rows whose target is "?". */
export const SAMPLES = [
  { id: 'store_revenue', name: 'New store revenue', file: 'sample-store-revenue.csv', note: 'Revenue of 50 new sites from 25 known ones' },
  { id: 'credit_risk', name: 'Credit risk', file: 'sample-credit-risk.csv', note: 'Default risk of 40 applicants from 60 known ones' },
] as const;
export type SampleId = (typeof SAMPLES)[number]['id'];

/**
 * The Studio's model choices and the backend model each one runs on. Valli bakes a model for the table (a Valli
 * build) and then predicts with it. Skandha has no server yet, so it is listed but cannot be chosen.
 */
export const PREDICT_MODELS: { id: 'valli' | 'tabicl' | 'tabpfn' | 'kumo' | 'skandha'; key: ModelKey | null; name: string; note: string; needsBake?: boolean }[] = [
  { id: 'valli', key: 'valli', name: 'Valli', note: 'Bakes a model on your table first', needsBake: true },
  { id: 'tabicl', key: 'tabicl', name: 'TabICL', note: 'Ready to use' },
  // The Prior Labs License (Section 10) asks for this notice wherever TabPFN is offered.
  { id: 'tabpfn', key: 'tabpfn', name: 'TabPFN', note: 'Ready to use · Built with PriorLabs-TabPFN' },
  { id: 'kumo', key: 'kumo', name: 'Kumo-large', note: 'Ready to use' },
  { id: 'skandha', key: null, name: 'Skandha', note: 'Not connected yet' },
];
export type PredictModel = (typeof PREDICT_MODELS)[number]['id'];

/** Valli's build stages, as the backend names them in the Valli arm's note, in the order they run. */
const BAKE_STAGES: [string, string][] = [
  ['preparing the table', 'Reading your table'],
  ['PriorFM proposes generators', 'Working out what produced it'],
  ['testing the generators with short fine-tunes', 'Testing candidate priors'],
  ['choosing one model', 'Choosing your model'],
  ['checking on held-out rows', 'Checking it on your rows'],
];

export type BakeState =
  | { kind: 'queued'; position: number | null }
  | { kind: 'running'; progress: number; stage: string }
  | { kind: 'done' }
  | { kind: 'failed'; reason: string };

/**
 * Where a Valli build stands, read from a run's result (from POST /infer or GET /runs/{id}). The backend reports a build only through
 * the Valli arm's note while the result is a Valli one; a finished build shows as scores on that arm.
 */
export function bakeState(r: Result | null): BakeState | null {
  if (!r || r.model !== 'valli') return null;
  const arm = r.arms.find((a) => a.key === 'valli');
  if (!arm) return null;
  if (r.n_predictions > 0 || Object.keys(arm.scores).length > 0) return { kind: 'done' };
  const note = arm.note;
  if (note.startsWith('queued')) {
    const m = /position (\d+)/.exec(note);
    return { kind: 'queued', position: m ? Number(m[1]) : null };
  }
  const m = /^building a model for this table: (\d+)% done(?:, (.+))?$/.exec(note);
  if (m) {
    const stage = BAKE_STAGES.find(([k]) => k === m[2]);
    return { kind: 'running', progress: Number(m[1]) / 100, stage: stage ? stage[1] : 'Building your model' };
  }
  return { kind: 'failed', reason: note || 'The build stopped without a reason.' };
}
