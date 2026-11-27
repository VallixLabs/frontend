# Benchmark data behind the website

| folder | what | source | read by the site |
|---|---|---|---|
| `v1/` | valli 1.0's published benchmark: `leaderboards.csv`, `results.csv`, `choices.csv`, copied verbatim | github VallixLabs/valli @ 300e323, `benchmarks/` (definitions: its `benchmarks/README.md`) | yes: `src/site/benchdata.ts` (Research page, landing chart) |
| `v0/` | the previous benchmark (before valli 1.0), kept as a backup | github kaustubh202/valli @ 9c677dac2fad410e891861acc4abf217be72fa4b, `benchmarks/`: the files `scripts/export_benchmarks.py` read | no |

`v0/` holds `models.csv`, `leaderboards/*.csv`, `curves/*_{reliability,pred_vs_actual}.csv` as they were, and
`records/*.csv.gz`: the original `records/*.parquet` written out as CSV (same rows and columns; gzipped, 31 MB
uncompressed). `README.source.md` is that folder's own README. The site rendered it from `../benchmarks.json` and
`../hero.json` (built by the now commented-out `scripts/export_benchmarks.py`) with `fx/benchmarks.v0.js` and
`fx/bench-fig1.v0.js`; none of these are imported any more.

To update `v1/`, copy the three CSVs from a newer valli checkout and check the page: `benchdata.ts` refuses files
whose cells or valli's places disagree between `leaderboards.csv` and `results.csv`.
