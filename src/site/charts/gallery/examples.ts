/**
 * One example of every chart in the library, drawn from the grid benchmark: the slices of the valli team's reference
 * page that scripts/chart-examples.py copied into examples.json (VallixLabs/valli @ b495fff,
 * benchmarks/raw/grid/results.html, the same numbers as the CSVs), and the landing chart's own data. The only numbers
 * worked out here are places (order by average rank, as the team defines them), valli's Elo minus the best other
 * model's, and per-table wins and losses (comparisons of the team's per-table places); each example's note says so.
 */
import type { Chart } from '../core';
import { fmt, ordinal } from '../core';
import { lineByContext } from '../lineByContext';
import { dotInterval } from '../dotInterval';
import { calibrationOverlay } from '../calibrationOverlay';
import { sortTable, type TableRow } from '../sortTable';
import { heatmap } from '../heatmap';
import { gapDots } from '../gapDots';
import { barInterval } from '../barInterval';
import { calibrationMultiples } from '../calibrationMultiples';
import { bumpChart } from '../bumpChart';
import { slopeChart } from '../slopeChart';
import { intervalBand } from '../intervalBand';
import { winLossBars } from '../winLossBars';
import { perTableStrip } from '../perTableStrip';
import { tradeoffScatter } from '../tradeoffScatter';
import { computeScatter } from '../computeScatter';
import type { HeroData } from '../../herodata';

type V3 = [number, number, number];
export type Examples = {
  source: { repo: string; commit: string; file: string };
  ours: string; ms: number[];
  models: Record<string, [string, string]>;
  metrics: Record<string, Record<string, Record<string, V3>>>;
  ntab: Record<string, number>;
  rel: Record<string, [number | null, number | null, number][]>;
  tables: Record<string, Record<string, string[]>>;
  ranks: Record<string, { r: Record<string, [number, number]>; units: number }>;
  per: Record<string, Record<string, Record<string, number>>>;
};
export type Example = { name: string; data: string; draw: (host: HTMLElement) => Chart<never> };

export function examples(E: Examples, hero: HeroData): Example[] {
  const V = E.ours, nm = (id: string) => E.models[id]?.[0] ?? id;
  const cell = (task: string, m: number) => E.metrics[`overall|${task}|in_context|${m}`];
  const places = (c: Record<string, Record<string, V3>>) => {
    const out: Record<string, number> = {}, ids = Object.keys(c).filter((k) => c[k].avg_rank);
    for (const k of ids) out[k] = 1 + ids.filter((o) => c[o].avg_rank[0] < c[k].avg_rank[0]).length;
    return out;
  };
  const MS = E.ms, all = (m: number) => cell('all', m), c32 = cell('classification', 32), pl32 = places(c32);
  const byPlace = (c: Record<string, Record<string, V3>>) => { const p = places(c); return Object.keys(p).sort((a, b) => p[a] - p[b]); };
  const othersByPlace = byPlace(c32).filter((k) => k !== V);
  // the three comparators the new charts name, the same in each: Causilo 1.5 (first from 128 rows), TabPFN v2 (second
  // at 8 and 16), Kumo-Tabular L (the largest NVIDIA model)
  const PICK = ['causilo_1_5', 'tabpfn_v2', 'kumo_tabular'];
  const ids = [...new Set(MS.flatMap((m) => Object.keys(all(m))))];
  const iv = (x: V3, f: (v: number) => string) => `${f(x[0])} (95%: ${f(x[1])} to ${f(x[2])})`;
  const SRC = `${E.source.repo} @ ${E.source.commit}, ${E.source.file}`;
  const relPts = (id: string) => (E.rel[`overall|32|${id}`] ?? []).filter((p) => p[2] > 0 && p[0] != null && p[1] != null).map(([x, y, share]) => ({ x: x!, y: y!, share }));
  const placesBy = MS.map((m) => places(all(m)));

  return [
    {
      name: 'line-by-context',
      data: `Elo by labelled rows, the three real benchmarks, both tasks, the 29 in-context models (1,000 = their average). ${SRC}.`,
      draw: (h) => lineByContext(h, {
        xs: MS, xLabel: 'labelled rows', yLabel: 'Elo', fmt: fmt.int,
        series: ids.map((id) => ({
          id, label: nm(id), ours: id === V,
          values: MS.map((m) => all(m)[id]?.elo?.[0] ?? null),
          tips: MS.map((m, i) => all(m)[id] ? [`95%: ${fmt.int(all(m)[id].elo[1])} to ${fmt.int(all(m)[id].elo[2])}`, `place ${placesBy[i][id]} of ${Object.keys(all(m)).length}`] : null),
        })),
      }) as Chart<never>,
    },
    {
      name: 'dot-interval',
      data: `ROC-AUC at 32 labelled rows, the three real benchmarks, classification (${E.ntab['overall|classification|in_context|32']} tables), in-context models, best first. ${SRC}.`,
      draw: (h) => dotInterval(h, {
        metric: 'ROC-AUC', better: 'higher', fmt: fmt.f3, max: 1,
        rows: Object.keys(c32).sort((a, b) => c32[b].auc[0] - c32[a].auc[0]).map((id) => ({ id, label: nm(id), ours: id === V, v: c32[id].auc[0], lo: c32[id].auc[1], hi: c32[id].auc[2], tip: [`place ${pl32[id]} by average rank`] })),
      }) as Chart<never>,
    },
    {
      name: 'calibration-overlay',
      data: `Reliability curves at 32 labelled rows, the three real benchmarks: valli and the three best-placed other in-context models (classification). Bins with no predictions skipped. ${SRC}.`,
      draw: (h) => calibrationOverlay(h, { kind: 'reliability', series: [V, ...othersByPlace.slice(0, 3)].map((id) => ({ id, label: nm(id), ours: id === V, points: relPts(id) })) }) as Chart<never>,
    },
    {
      name: 'rank-table',
      data: `Place by average rank at every number of labelled rows, the three real benchmarks, both tasks, in-context models. Hover a cell for Elo and average rank with their 95% intervals. ${SRC}.`,
      draw: (h) => sortTable(h, {
        group: 'Labelled rows', sort: '32',
        columns: MS.map((m) => ({ key: String(m), label: m.toLocaleString('en-US'), sub: `${E.ntab[`overall|all|in_context|${m}`]} tables`, better: 'lower' as const, markBest: true })),
        rows: ids.map((id): TableRow => ({
          id, label: nm(id), ours: id === V,
          cells: Object.fromEntries(MS.map((m, i) => {
            const x = all(m)[id];
            return [String(m), x ? { text: String(placesBy[i][id]), v: placesBy[i][id], tip: [`${m} rows: place ${placesBy[i][id]} of ${Object.keys(all(m)).length}`, `Elo ${iv(x.elo, fmt.int)}`, `average rank ${iv(x.avg_rank, fmt.f2)}`] } : null];
          })),
        })),
      }) as Chart<never>,
    },
    {
      name: 'metric-table',
      data: `Every classification measure at 32 labelled rows, the three real benchmarks, in-context models; best per column in bold. ${SRC}.`,
      draw: (h) => {
        const cols: [string, string, 'higher' | 'lower', (v: number) => string][] = [['auc', 'ROC-AUC', 'higher', fmt.f3], ['accuracy', 'Accuracy', 'higher', fmt.f3], ['logloss', 'Log loss', 'lower', fmt.f3], ['brier', 'Brier', 'lower', fmt.f3], ['ece', 'ECE', 'lower', fmt.f3], ['avg_rank', 'Avg. rank', 'lower', fmt.f2], ['elo', 'Elo', 'higher', fmt.int]];
        return sortTable(h, {
          sort: 'auc',
          columns: [...cols.map(([key, label, better]) => ({ key, label, better, markBest: true })), { key: 'place', label: 'Place', better: 'lower' as const }],
          rows: Object.keys(c32).map((id): TableRow => ({
            id, label: nm(id), ours: id === V,
            cells: { ...Object.fromEntries(cols.map(([k, label, , f]) => [k, c32[id][k] ? { text: f(c32[id][k][0]), v: c32[id][k][0], tip: [`${label} ${iv(c32[id][k], f)}`] } : null])), place: { text: String(pl32[id]), v: pl32[id] } },
          })),
        }) as Chart<never>;
      },
    },
    {
      name: 'place-heatmap',
      data: `valli’s place among the in-context models on each TabArena classification table, at every number of labelled rows (the team’s per-table places: average rank over the splits every compared model scored). ${SRC}.`,
      draw: (h) => {
        const tabs = E.tables.tabarena.classification;
        return heatmap(h, {
          rowHeader: 'TabArena table', scale: ['1st', 'last'], selected: { row: tabs[0], col: '32' },
          rows: tabs.map((ds) => ({ id: ds, label: ds })), cols: MS.map((m) => ({ key: String(m), label: m.toLocaleString('en-US') })),
          cells: Object.fromEntries(tabs.map((ds) => [ds, Object.fromEntries(MS.map((m) => {
            const r = E.ranks[`${ds}|${m}|in_context`], x = r?.r[V];
            if (!r || !x) return [String(m), null];
            const n = Object.keys(r.r).length;
            return [String(m), { text: String(x[1]), of: String(n), f: (x[1] - 1) / Math.max(1, n - 1), tip: [`valli ${ordinal(x[1])} of ${n}`, `average rank ${x[0]} over ${r.units} splits`] }];
          }))])),
        }) as Chart<never>;
      },
    },
    {
      name: 'gap-dots',
      data: `valli’s Elo minus the best other in-context model’s, at every number of labelled rows (the three real benchmarks, both tasks). A difference of two values from the files; they give no interval for it, so none is drawn. ${SRC}.`,
      draw: (h) => gapDots(h, {
        better: 'higher', fmt: fmt.signed, xLabel: 'labelled rows', yLabel: 'Elo gap', sides: ['valli ahead', 'valli behind'], zero: 'level with the best other model',
        points: MS.map((m) => {
          const c = all(m), best = Object.keys(c).filter((k) => k !== V).sort((a, b) => c[b].elo[0] - c[a].elo[0])[0];
          return { label: m.toLocaleString('en-US'), v: c[V].elo[0] - c[best].elo[0], tip: [`valli ${fmt.int(c[V].elo[0])}, ${nm(best)} ${fmt.int(c[best].elo[0])}`] };
        }),
      }) as Chart<never>,
    },
    {
      name: 'compute-scatter',
      data: `The landing chart: Elo with random forest = 1,000 at ${hero.m} labelled rows against the compute to build each model (VallixLabs/valli @ d5c751f, benchmarks/raw/grid/hero_hover.csv).`,
      draw: (h) => computeScatter(h, { data: hero }) as Chart<never>,
    },
    {
      name: 'bar-interval',
      data: `Accuracy at 32 labelled rows, the three real benchmarks, classification, in-context models, best first. ${SRC}.`,
      draw: (h) => barInterval(h, {
        metric: 'Accuracy', better: 'higher', fmt: fmt.pct, axisFmt: fmt.pct0,
        rows: Object.keys(c32).sort((a, b) => c32[b].accuracy[0] - c32[a].accuracy[0]).map((id) => ({ id, label: nm(id), ours: id === V, v: c32[id].accuracy[0], lo: c32[id].accuracy[1], hi: c32[id].accuracy[2], tip: [`place ${pl32[id]} by average rank`] })),
      }) as Chart<never>,
    },
    {
      name: 'calibration-multiples',
      data: `Reliability curves at 32 labelled rows, the three real benchmarks: valli and the five best-placed other in-context models (classification); the number is each model’s ECE. ${SRC}.`,
      draw: (h) => calibrationMultiples(h, { kind: 'reliability', panels: [V, ...othersByPlace.slice(0, 5)].map((id) => ({ id, label: nm(id), ours: id === V, score: `ECE ${fmt.f3(c32[id].ece[0])}`, points: relPts(id) })) }) as Chart<never>,
    },
    {
      name: 'bump-chart',
      data: `Place by average rank at every number of labelled rows, the three real benchmarks, both tasks, in-context models; three comparators named. ${SRC}.`,
      draw: (h) => bumpChart(h, { xs: MS, xLabel: 'labelled rows', series: ids.map((id) => ({ id, label: nm(id), ours: id === V, highlight: PICK.includes(id), places: MS.map((_, i) => placesBy[i][id] ?? null) })).sort((a, b) => PICK.indexOf(a.id) - PICK.indexOf(b.id)) }) as Chart<never>,
    },
    {
      name: 'slope-chart',
      data: `Place by average rank at 32 and at 1,024 labelled rows, the three real benchmarks, both tasks, in-context models. ${SRC}.`,
      draw: (h) => slopeChart(h, {
        left: '32 rows', right: '1,024 rows', metric: 'Place', better: 'lower', fmt: (v) => ordinal(v),
        rows: ids.map((id) => ({ id, label: nm(id), ours: id === V, highlight: PICK.includes(id), a: placesBy[MS.indexOf(32)][id] ?? null, b: placesBy[MS.indexOf(1024)][id] ?? null })).sort((a, b) => PICK.indexOf(a.id) - PICK.indexOf(b.id)),
      }) as Chart<never>,
    },
    {
      name: 'interval-band',
      data: `Elo with its 95% interval at every number of labelled rows, the three real benchmarks, both tasks, among the in-context models. ${SRC}.`,
      draw: (h) => intervalBand(h, {
        xs: MS, xLabel: 'labelled rows', yLabel: 'Elo', fmt: fmt.int,
        series: [V, ...PICK].map((id) => ({ id, label: nm(id), ours: id === V, values: MS.map((m) => all(m)[id]?.elo[0] ?? null), lo: MS.map((m) => all(m)[id]?.elo[1] ?? null), hi: MS.map((m) => all(m)[id]?.elo[2] ?? null) })),
      }) as Chart<never>,
    },
    {
      name: 'win-loss-bars',
      data: `valli against each in-context model on the real tables at 32 labelled rows: tables where valli’s per-table place is better, equal or worse (the team’s per-table places; tables where both were compared). Sorted by the share of tables where valli is behind. ${SRC}.`,
      draw: (h) => {
        const tabs = Object.values(E.tables).flatMap((t) => [...t.classification, ...t.regression]);
        const rows = Object.keys(c32).length ? ids.filter((id) => id !== V).map((id) => {
          let win = 0, tie = 0, loss = 0;
          for (const ds of tabs) { const r = E.ranks[`${ds}|32|in_context`]?.r; if (!r?.[V] || !r[id]) continue; const d = r[V][1] - r[id][1]; if (d < 0) win++; else if (d > 0) loss++; else tie++; }
          return { id, label: nm(id), win, tie, loss };
        }) : [];
        const share = (r: { win: number; tie: number; loss: number }) => r.loss / Math.max(1, r.win + r.tie + r.loss);
        return winLossBars(h, { subject: 'valli', unit: 'tables', rows: rows.sort((a, b) => share(b) - share(a) || b.loss - a.loss) }) as Chart<never>;
      },
    },
    {
      name: 'per-table-strip',
      data: `ROC-AUC on each real classification table at 32 labelled rows (mean over its splits): valli and the five best-placed other in-context models. ${SRC}.`,
      draw: (h) => {
        const tabs = Object.values(E.tables).flatMap((t) => t.classification);
        return perTableStrip(h, {
          metric: 'ROC-AUC', better: 'higher', fmt: fmt.f3, unit: 'table',
          rows: [V, ...othersByPlace.slice(0, 5)].map((id) => ({ id, label: nm(id), ours: id === V, points: tabs.map((ds) => ({ v: E.per[`${ds}|32`]?.[id]?.auc, label: ds })).filter((p): p is { v: number; label: string } => p.v != null) })),
        }) as Chart<never>;
      },
    },
    {
      name: 'tradeoff-scatter',
      data: `ROC-AUC against expected calibration error at 32 labelled rows, the three real benchmarks, classification, in-context models. ${SRC}.`,
      draw: (h) => tradeoffScatter(h, {
        xLabel: 'ECE', yLabel: 'ROC-AUC', xBetter: 'lower', yBetter: 'higher', fmtX: fmt.f3, fmtY: fmt.f3,
        points: Object.keys(c32).map((id) => ({ id, label: nm(id), ours: id === V, highlight: PICK.includes(id), x: c32[id].ece[0], y: c32[id].auc[0] })).sort((a, b) => PICK.indexOf(a.id) - PICK.indexOf(b.id)),
      }) as Chart<never>,
    },
  ];
}
