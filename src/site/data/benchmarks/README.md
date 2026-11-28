# Benchmark data behind the website

| folder | what | source | read by the site |
|---|---|---|---|
| `v2/` | the valli team's benchmark files for the frontend: `leaderboard.csv`, `overall.csv`, `overall_by_task.csv`, `valli_by_m.csv`, `reliability_bins.csv`, `quantile_calibration.csv`, `models.csv`; the landing chart's `hero_v2/hero_hover.csv` (Elo against build compute); and the first hero's `hero/cost.csv`, `hero/winrate_by_context_icl.csv` (win rate, kept as a backup); copied verbatim | github VallixLabs/valli @ 9448147 (`data/` and `hero/` unchanged since 79b7127), `benchmarks/raw/data/`, `benchmarks/raw/hero_v2/` and `benchmarks/raw/hero/` (definitions: `README.source.md`; the landing chart: `hero_v2/README.source.md`, and how to show every page: `hero_v2/FRONTEND.source.md`; the first hero's sources: `hero/SOURCES.source.md`, `hero/TOP10.source.md`) | yes: `src/site/benchdata.ts` (Benchmarks page), `src/site/herodata.ts` (landing chart); the `hero/` files only by the backup `herodata.winrate.ts` |
| `v1/` | valli 1.0's first published benchmark: `leaderboards.csv`, `results.csv`, `choices.csv`, kept as a backup | github VallixLabs/valli @ 300e323, `benchmarks/` | no (`benchdata.v1.ts`, `fx/benchmarks.v1.js`, `fx/bench-fig1.v1.js`) |
| `v0/` | the benchmark before valli 1.0, kept as a backup | github kaustubh202/valli @ 9c677dac2fad410e891861acc4abf217be72fa4b, `benchmarks/`: the files `scripts/export_benchmarks.py` read | no |

`v2/` leaves out what the pages do not show: `benchmarks/raw/data/per_dataset.csv` (3 MB, per-dataset metrics), the
heroes' other inputs and drafts (`hero/`, `hero_v2/`: `cost_inputs.csv`, `params.csv`, the PNG/SVG figures), and
`hero_v2/metrics_m50.csv` (every measure at 50 rows; `FRONTEND.source.md` describes pages built on its coming
8-1,024-row version). To update `v2/`, copy the same files from a newer valli
checkout and check the page: `benchdata.ts` refuses files without the expected columns, or where valli's places differ
between `leaderboard.csv` and `valli_by_m.csv`.

`v0/` holds `models.csv`, `leaderboards/*.csv`, `curves/*_{reliability,pred_vs_actual}.csv` as they were, and
`records/*.csv.gz`: the original `records/*.parquet` written out as CSV (same rows and columns; gzipped, 31 MB
uncompressed). `README.source.md` is that folder's own README. The site rendered it from `../benchmarks.json` and
`../hero.json` (built by the now commented-out `scripts/export_benchmarks.py`) with `fx/benchmarks.v0.js` and
`fx/bench-fig1.v0.js`; none of these are imported any more.
