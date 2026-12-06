# Chart library

Every chart the benchmark pages can use, by name, in the site's look. To put one on a page, name it: "a `bump-chart` of
places on the Leaderboard". Each chart is a function `name(host, spec)` that draws into an element and returns
`{ update(spec), destroy() }`. A spec is plain data (labels, values, intervals), not a benchmark file format, so any
new benchmark can feed any chart.

```ts
import { bumpChart } from './charts';
const chart = bumpChart(el, { xs: [8, 16, 32], xLabel: 'labelled rows', series: [{ id: 'kumo_small_pst1', label: 'valli', ours: true, places: [1, 1, 1] }, …] });
```

- **Previews:** `public/charts/<name>.png`, one per chart, drawn from the grid benchmark.
- **Live, with hover:** the gallery at `/charts` on the dev server (`npm run dev`). It is not in the production build.
- **Example data:** `gallery/examples.json`, made by `scripts/chart-examples.py` from the valli team's `results.html`.

## The charts

| name | from | shows | spec (main fields) |
|---|---|---|---|
| `line-by-context` | valli results.html | one line per model across the numbers of labelled rows; valli thick green, others grey (hover for names) | `xs`, `series[{label, ours, highlight, values, tips}]`, `xLabel`, `yLabel`, `fmt` |
| `dot-interval` | valli results.html | models best first, dot at the value, line over the 95% interval; axis spans the data | `rows[{label, ours, v, lo, hi}]`, `metric`, `better`, `ref`, `max` |
| `calibration-overlay` | valli results.html | reliability or quantile calibration curves of valli and up to 3 models, against the diagonal | `kind`, `series[{label, ours, points[{x, y, share}]}]` |
| `rank-table` | valli results.html | the leaderboard: models × labelled rows, each cell a place / Elo / average rank; sortable; hover for numbers | `sortTable`: `columns[{key, label, sub, better, markBest}]`, `rows[{label, ours, cells}]`, `sort`, `group` |
| `metric-table` | valli results.html | models × measures at one setting, best per column in bold; sortable | `sortTable`, as above |
| `place-heatmap` | valli results.html | valli's place on every table × labelled rows, darker = better; click a cell | `heatmap`: `rows`, `cols`, `cells[row][col] = {text, of, f, tip}`, `onSelect` |
| `gap-dots` | valli results.html | a difference per setting against a zero line, green ahead / terracotta behind, intervals when known | `points[{label, v, lo, hi}]`, `better`, `sides`, `zero` |
| `compute-scatter` | our site | the landing chart: quality against compute to build, frontier, valli marked | `data` (the hero data, `herodata.ts`) |
| `bar-interval` | our site | bars from zero with 95% whiskers, best first | `rows[{label, ours, v, lo, hi}]`, `metric`, `better` |
| `calibration-multiples` | our site | one small calibration panel per model, with its score | `kind`, `panels[{label, ours, score, points}]` |
| `bump-chart` | new | places across the numbers of labelled rows: who overtakes whom | `xs`, `series[{label, ours, highlight, places, tips}]`, `counts` |
| `slope-chart` | new | every model at two settings joined by a line: who rises, who falls | `left`, `right`, `rows[{label, ours, highlight, a, b}]`, `better` |
| `interval-band` | new | up to 4 models across labelled rows with 95% bands; hover lists all at the nearest x | `xs`, `series[{label, ours, values, lo, hi}]` |
| `win-loss-bars` | new | valli against each model: tables ahead / level / behind | `rows[{label, win, tie, loss}]`, `subject`, `unit` |
| `per-table-strip` | new | each model's score on every table as dots, with the median | `rows[{label, ours, points[{v, label}]}]`, `metric`, `better` |
| `tradeoff-scatter` | new | every model at two measures, best corner marked, labels kept apart | `points[{label, ours, highlight, x, y}]`, `xBetter`, `yBetter` |

The two tables are one component (`sortTable`). `better` is `'higher'`, `'lower'` or `{ target: 0.9 }`. It also takes `nameAt` (the name column's position), columns with `sortable: false` or `look: 'muted'`, cells with `strong` (bold by your own rule), a `tip` on each name, and two-line headers (`sub` with "\n").

## Look

The tokens are in `theme.ts` and follow the site:

- **valli:** green `#2e5c36`, always with a second cue (thicker line, bold label, tinted row, legend).
- **Every other model:** grey `#b9b6ad`.
- **Named comparators** (at most three, in this order): blue `#2d6fb7`, orange `#cf7129`, magenta `#b0447e`.
- **Diverging charts:** green ahead, terracotta `#a2553f` behind.
- **Heat map:** one green ramp.
- **Type:** Source Sans 3 for words, IBM Plex Mono for numbers.

The comparator colours passed the dataviz palette validator together with valli's green: colour-blind ΔE ≥ 9.7, normal-vision ΔE ≥ 18, contrast ≥ 3:1. valli's green is below that validator's chroma floor, which is why it always carries a second cue.

The valli team's `FRONTEND.md` asks for valli in `#008300`. Switching to it means changing `THEME.ours` (and `oursBg`).

Every chart redraws at its container's width, keeps text at a readable size on phones, and plays a short intro unless the reader prefers reduced motion. Labels go in as text, never as HTML.
