# Benchmark data behind the website

| folder | what | source | read by the site |
|---|---|---|---|
| `grid/` | the valli team's benchmark on the 8-1,024-row grid (50 models): `metrics.csv` (every leaderboard, accuracy and calibration number), `reliability_bins.csv`, `quantile_calibration.csv`, `per_table.csv` (every metric per model × table × labelled rows), `models.csv`, and the landing chart's `hero_hover.csv`, copied verbatim; plus `per_table_ranks.csv`, the per-table places copied out of the team's `results.html` by `scripts/per-table-ranks.py` (no CSV carries them; the team computed them from unrounded per-split scores) | github VallixLabs/valli @ b495fff (data unchanged since d5c751f), `benchmarks/raw/grid/` (definitions: `README.source.md`; how to show every page and the hero: `FRONTEND.source.md`, which asks for the site to look and behave like `results.html`) | yes: `src/site/benchdata.ts` (Benchmarks page), `src/site/herodata.ts` (landing chart) |
| `v2/hero/` | the first hero's `cost.csv`, `winrate_by_context_icl.csv` (win rate at 50 labelled rows), kept as a backup | github VallixLabs/valli @ 79b7127, `benchmarks/raw/hero/` (`SOURCES.source.md`, `TOP10.source.md`) | no (`herodata.winrate.ts`, `fx/bench-fig1.winrate.js`) |
| `v1/` | valli 1.0's first published benchmark: `leaderboards.csv`, `results.csv`, `choices.csv`, kept as a backup | github VallixLabs/valli @ 300e323, `benchmarks/` | no (`benchdata.v1.ts`, `fx/benchmarks.v1.js`, `fx/bench-fig1.v1.js`) |
| `v0/` | the benchmark before valli 1.0, kept as a backup | github kaustubh202/valli @ 9c677dac2fad410e891861acc4abf217be72fa4b, `benchmarks/`: the files `scripts/export_benchmarks.py` read | no |

`grid/` leaves out what the pages do not show: `scores_per_split.csv.gz` (21 MB, every scored split), `results.html`
(8.6 MB, the reference page with its data inside), `eligibility*.csv`, `cost*.csv` (the hero's x values are in
`hero_hover.csv`) and the PNG/SVG drafts. To update it, copy the same files from a newer valli checkout and check the
pages (and run `scripts/per-table-ranks.py` on the new `results.html`): `benchdata.ts` and `herodata.ts` refuse files without the expected columns, unknown tasks, fields or metrics, a
model missing from `models.csv`, or a model twice in one result.

The previous benchmark files (`benchmarks/raw/data/` and `hero_v2/` @ 9448147, which the site read until the grid) were
replaced, not kept.

`v0/` holds `models.csv`, `leaderboards/*.csv`, `curves/*_{reliability,pred_vs_actual}.csv` as they were, and
`records/*.csv.gz`: the original `records/*.parquet` written out as CSV (same rows and columns; gzipped, 31 MB
uncompressed). `README.source.md` is that folder's own README. The site rendered it from `../benchmarks.json` and
`../hero.json` (built by the now commented-out `scripts/export_benchmarks.py`) with `fx/benchmarks.v0.js` and
`fx/bench-fig1.v0.js`; none of these are imported any more.
