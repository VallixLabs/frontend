/**
 * Reading a file into a table. CSV, TSV and JSON are read here in the browser; a PDF page is read by Anvayah on the
 * server (studioApi.parsePdf, then `tableFromPdf`); Excel and spreadsheets are not supported yet.
 * Ported from the Claude Design file `studio-api.js`.
 */
import type { ColumnInfo, ParsedPdf, RowPage } from './api';

export type Column = { name: string; type: 'number' | 'text'; missing: number };
/** `rows` may be only the first rows (a table loaded back from the server); `nRows` is how many it has. `bytes` is
 * null when the size isn't known. */
export type Table = { name: string; bytes: number | null; sample: boolean; nRows: number; columns: Column[]; rows: string[][] };

export const ACCEPT = ['csv', 'tsv', 'json', 'xlsx', 'xls', 'ods', 'pdf'];
/** What the browser can read without Anvayah's server. */
const LOCAL = ['csv', 'tsv', 'json'];

export class TableReadError extends Error {
  code: 'backend' | 'unreadable' | 'empty';
  constructor(code: 'backend' | 'unreadable' | 'empty') {
    super(code);
    this.code = code;
  }
}

const MISSING = new Set(['', 'na', 'n/a', 'nan', 'null', 'none', '-']);
export const isMissing = (v: unknown) => v == null || MISSING.has(String(v).trim().toLowerCase());

function parseDelimited(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell === '') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.length > 1 || row[0] !== '') rows.push(row); }
  return rows;
}

function sniff(text: string): string {
  const nl = text.indexOf('\n');
  const line = text.slice(0, nl > 0 ? nl : 2000);
  const counts = [',', ';', '\t', '|'].map((d) => [d, line.split(d).length - 1] as const).sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

function fromJSON(text: string): string[][] | null {
  let data: unknown;
  try { data = JSON.parse(text); }
  catch { data = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l)); } // NDJSON
  if (data && !Array.isArray(data) && typeof data === 'object') {
    const arr = Object.values(data as Record<string, unknown>).find((v) => Array.isArray(v));
    data = arr || [data];
  }
  if (!Array.isArray(data) || !data.length) return null;
  const cell = (v: unknown) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  if (Array.isArray(data[0])) return (data as unknown[][]).map((r) => r.map(cell));
  const keys: string[] = [];
  for (const o of data) if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!keys.includes(k)) keys.push(k);
  return [keys, ...data.map((o) => keys.map((k) => cell(o && (o as Record<string, unknown>)[k])))];
}

/** A column is a number column when at least 90% of its filled cells are numbers. */
function readColumn(rows: string[][], i: number): Omit<Column, 'name'> {
  let num = 0, filled = 0, missing = 0;
  for (const r of rows) {
    const v = r[i] ?? '';
    if (isMissing(v)) { missing++; continue; }
    filled++;
    if (v !== '' && Number.isFinite(Number(v.replace(/,/g, '')))) num++;
  }
  return { type: filled && num / filled >= 0.9 ? 'number' : 'text', missing };
}

function build(name: string, header: string[], body: string[][], bytes: number, sample: boolean): Table {
  const seen = new Map<string, number>();
  const names = header.map((h, i) => {
    const n = String(h || '').trim() || 'column_' + (i + 1);
    const c = seen.get(n) || 0;
    seen.set(n, c + 1);
    return c ? n + '_' + (c + 1) : n;
  });
  const rows = body.map((r) => names.map((_, i) => (r[i] == null ? '' : String(r[i]).trim())));
  const columns = names.map((n, i): Column => ({ name: n, ...readColumn(rows, i) }));
  return { name, bytes, sample, nRows: rows.length, columns, rows };
}

export async function readTable(file: File): Promise<Table> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!LOCAL.includes(ext) || file.size > 40e6) throw new TableReadError('backend');
  let grid: string[][] | null;
  try {
    const text = (await file.text()).replace(/^﻿/, '');
    grid = ext === 'json' ? fromJSON(text) : parseDelimited(text, ext === 'tsv' ? '\t' : sniff(text));
  } catch {
    throw new TableReadError('unreadable');
  }
  if (!grid || grid.length < 2) throw new TableReadError('empty');
  return build(file.name, grid[0], grid.slice(1), file.size, false);
}

/** A PDF page Anvayah read, as a table (column types read from its rows, as for a file). */
export function tableFromPdf(p: ParsedPdf, bytes: number): Table {
  return build(p.filename, p.columns, p.rows, bytes, false);
}

/**
 * A generated demo table (customer churn), so the Studio can be tried without a file. The numbers are made up
 * from a fixed formula; the table is labelled "Sample data" wherever it is shown.
 */
export function sampleTable(): Table {
  let s = 20261126;
  const r = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const header = ['customer_id', 'region', 'segment', 'plan', 'tenure_months', 'monthly_spend', 'visits_30d', 'support_tickets', 'nps', 'churned'];
  const plans: Record<string, number> = { basic: 1, pro: 1.8, team: 2.6, enterprise: 4.2 };
  const rows: string[][] = [];
  for (let i = 0; i < 1000; i++) {
    const plan = pick(Object.keys(plans)), tenure = 1 + Math.floor(r() * 72), tickets = Math.floor(Math.pow(r(), 2) * 9), nps = Math.floor(r() * 11);
    const spend = (18 + r() * 110) * plans[plan], visits = Math.floor(r() * 40 * (0.4 + nps / 10));
    const z = -1.1 + 0.32 * tickets - 0.035 * tenure - 0.22 * (nps - 5) - 0.012 * visits;
    const churned = r() < 0.08 ? '' : r() < 1 / (1 + Math.exp(-z)) ? 'yes' : 'no';
    rows.push(['C-' + (10001 + i), pick(['EU', 'APAC', 'AMER', 'LATAM', 'MEA']), pick(['retail', 'smb', 'mid-market', 'enterprise']), plan, String(tenure), spend.toFixed(2), String(visits), String(tickets), String(nps), churned]);
  }
  const bytes = rows.reduce((n, row) => n + row.join(',').length + 1, header.join(',').length + 1);
  return build('sample-customer-churn.csv', header, rows, bytes, true);
}

/** The table as CSV for the backend: one line per row (newlines inside cells become spaces), quoted where needed. */
export function toCsv(t: Table): string {
  const q = (v: string) => {
    const x = v.replace(/[\r\n]+/g, ' ');
    return /[",;\t|]/.test(x) || x !== x.trim() ? '"' + x.replace(/"/g, '""') + '"' : x;
  };
  return [t.columns.map((c) => q(c.name)), ...t.rows.map((r) => r.map(q))].map((r) => r.join(',')).join('\n') + '\n';
}

/**
 * A project's table loaded back from its run on the server: its first page of rows, with column types read from
 * those rows as for a file (so the table looks as it did before the reload) and missing counts over the whole table.
 */
export function tableFromRun(columns: ColumnInfo[], page: RowPage, name: string, sample: boolean): Table {
  const rows = page.rows.map((r) => r.cells);
  return {
    name, bytes: null, sample, nRows: page.total, rows,
    columns: columns.map((c, i) => ({ name: c.name, type: readColumn(rows, i).type, missing: c.n_missing })),
  };
}

/** "data.xlsx" -> "data.csv": the name the backend files the upload under. */
export const csvName = (name: string) => (name.replace(/\.[^./\\]+$/, '') || 'table') + '.csv';
