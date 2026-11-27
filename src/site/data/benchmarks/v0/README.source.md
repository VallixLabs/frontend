# benchmarks

Every value we measured for the current pipeline: five evaluations, four axes (rank, accuracy,
calibration, predicted vs actual). Definitions, column meanings, the headline tables and how to read
them: [../docs/BENCHMARKS.md](../docs/BENCHMARKS.md).

- `records/<evaluation>.parquet`: one row per model x dataset x scenario x m x repetition, every metric
- `leaderboards/<evaluation>.csv`: one row per task x m x model: place, mean of every metric
- `curves/`: graph-ready reliability (classification) and predicted-vs-actual (regression) bins
- `figures/`: the same as PNG for ours, its reference and the best released model
- `datasets.csv`, `models.csv`: what every dataset and model is
- `headline.py`: prints the headline tables
- `summaries/`: the research repository's text outputs these numbers come from (`eval_final.txt`;
  `step4b_result.txt`: the same-model tests with sign-flip p-values over tables)

Exported by `PP/evals/export_valli.py` in the research repository (PriorFM, branch checks/2026-10-03).

Metrics only: no rows of any dataset are included.
