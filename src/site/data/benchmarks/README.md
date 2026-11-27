# Benchmark data behind the website

| folder | what | source | read by the site |
|---|---|---|---|
| `v2/` | the valli team's benchmark files for the frontend: `leaderboard.csv`, `overall.csv`, `overall_by_task.csv`, `valli_by_m.csv`, `reliability_bins.csv`, `quantile_calibration.csv`, `models.csv`, and the landing chart's `hero/cost.csv`, `hero/winrate_by_context_icl.csv`, copied verbatim | github VallixLabs/valli @ deddeca, `benchmarks/raw/data/` and `benchmarks/raw/hero/` (definitions: `README.source.md`; the landing chart's sources: `hero/SOURCES.source.md`, `hero/TOP10.source.md`) | yes: `src/site/benchdata.ts` (Benchmarks page), `src/site/herodata.ts` (landing chart) |
| `v1/` | valli 1.0's first published benchmark: `leaderboards.csv`, `results.csv`, `choices.csv`, kept as a backup | github VallixLabs/valli @ 300e323, `benchmarks/` | no (`benchdata.v1.ts`, `fx/benchmarks.v1.js`, `fx/bench-fig1.v1.js`) |
| `v0/` | the benchmark before valli 1.0, kept as a backup | github kaustubh202/valli @ 9c677dac2fad410e891861acc4abf217be72fa4b, `benchmarks/`: the files `scripts/export_benchmarks.py` read | no |

`v2/` leaves out two files of `benchmarks/raw/data/` that the pages do not show: `per_dataset.csv` (3 MB, per-dataset
metrics) and the hero's other inputs (`benchmarks/raw/hero/`). To update `v2/`, copy the same files from a newer valli
checkout and check the page: `benchdata.ts` refuses files without the expected columns, or where valli's places differ
between `leaderboard.csv` and `valli_by_m.csv`.

`v0/` holds `models.csv`, `leaderboards/*.csv`, `curves/*_{reliability,pred_vs_actual}.csv` as they were, and
`records/*.csv.gz`: the original `records/*.parquet` written out as CSV (same rows and columns; gzipped, 31 MB
uncompressed). `README.source.md` is that folder's own README. The site rendered it from `../benchmarks.json` and
`../hero.json` (built by the now commented-out `scripts/export_benchmarks.py`) with `fx/benchmarks.v0.js` and
`fx/bench-fig1.v0.js`; none of these are imported any more.
