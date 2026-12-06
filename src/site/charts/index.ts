/**
 * The chart library: every chart the benchmark pages can use, by name. Ask for a chart by its name ("put a bump-chart of
 * Elo places on the Leaderboard"); each takes a plain spec (no data format of its own), so any benchmark file can feed
 * it. Previews of every chart, drawn from the grid benchmark: public/charts/<name>.png; live, with hover: the gallery
 * at /charts on the dev server (src/site/charts/Gallery.tsx). Catalogue and specs: README.md here.
 */
import { lineByContext } from './lineByContext';
import { dotInterval } from './dotInterval';
import { calibrationOverlay } from './calibrationOverlay';
import { sortTable } from './sortTable';
import { heatmap } from './heatmap';
import { gapDots } from './gapDots';
import { barInterval } from './barInterval';
import { calibrationMultiples } from './calibrationMultiples';
import { bumpChart } from './bumpChart';
import { slopeChart } from './slopeChart';
import { intervalBand } from './intervalBand';
import { winLossBars } from './winLossBars';
import { perTableStrip } from './perTableStrip';
import { tradeoffScatter } from './tradeoffScatter';
import { computeScatter } from './computeScatter';

export { THEME, heat } from './theme';
export { fmt, ordinal, type Chart, type Better, type Tip } from './core';
export {
  lineByContext, dotInterval, calibrationOverlay, sortTable, heatmap, gapDots, barInterval, calibrationMultiples,
  bumpChart, slopeChart, intervalBand, winLossBars, perTableStrip, tradeoffScatter, computeScatter,
};

export type ChartInfo = { name: string; title: string; from: 'valli results.html' | 'our site' | 'new'; shows: string };

/** The catalogue, in the order the gallery shows it. */
export const CATALOGUE: ChartInfo[] = [
  { name: 'line-by-context', title: 'Line by context', from: 'valli results.html', shows: 'One line per model across the numbers of labelled rows (Elo or any measure): valli thick green, the rest grey, hover for names.' },
  { name: 'dot-interval', title: 'Dot and interval', from: 'valli results.html', shows: 'Models sorted best first, a dot at the value and a line over the 95% interval; the axis spans the data, so close values separate.' },
  { name: 'calibration-overlay', title: 'Calibration overlay', from: 'valli results.html', shows: 'Reliability or quantile calibration curves of valli and up to three models on one plot, against the diagonal.' },
  { name: 'rank-table', title: 'Rank table', from: 'valli results.html', shows: 'The leaderboard: models × labelled rows, each cell a place (or Elo, or average rank); click a column to sort, hover for the numbers.' },
  { name: 'metric-table', title: 'Metric table', from: 'valli results.html', shows: 'Models × measures at one setting, best value per column in bold, sortable.' },
  { name: 'place-heatmap', title: 'Place heat map', from: 'valli results.html', shows: 'valli’s place on every table at every number of labelled rows, darker = better; a click opens a table.' },
  { name: 'gap-dots', title: 'Gap dots', from: 'valli results.html', shows: 'A difference per setting against a zero line (e.g. valli minus the best other model), green ahead, terracotta behind, with intervals when known.' },
  { name: 'compute-scatter', title: 'Compute scatter', from: 'our site', shows: 'The landing chart: quality against the compute to build each model, with the frontier and valli marked.' },
  { name: 'bar-interval', title: 'Bars with intervals', from: 'our site', shows: 'Horizontal bars from zero with 95% whiskers, sorted best first: lengths compare honestly.' },
  { name: 'calibration-multiples', title: 'Calibration small multiples', from: 'our site', shows: 'One small calibration panel per model with its score; for more than four models.' },
  { name: 'bump-chart', title: 'Bump chart', from: 'new', shows: 'Places across the numbers of labelled rows: who overtakes whom as the context grows.' },
  { name: 'slope-chart', title: 'Slope chart', from: 'new', shows: 'Every model at two settings joined by a line: who rises and who falls between them.' },
  { name: 'interval-band', title: 'Interval band', from: 'new', shows: 'Up to four models across the labelled rows with their 95% intervals as bands: where a lead is clear of the noise.' },
  { name: 'win-loss-bars', title: 'Win–loss bars', from: 'new', shows: 'valli against each model: tables ahead, level and behind.' },
  { name: 'per-table-strip', title: 'Per-table strip', from: 'new', shows: 'Each model’s score on every table as dots, with the median: the spread behind an average.' },
  { name: 'tradeoff-scatter', title: 'Trade-off scatter', from: 'new', shows: 'Every model at two measures at once (e.g. ROC-AUC against calibration error), best corner marked.' },
];
