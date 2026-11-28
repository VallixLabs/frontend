# How to show the results (for the frontend team)

All numbers come from `out/metrics.csv` (one row per context × scope × task × field × model × metric, with a 95%
interval) and `out/hero_hover.csv`. Redraw everything from these files; the PNGs here are drafts.

Context grid: 8, 16, 32, 64, 128, 256, 512, 1024 labelled rows ("context") for every model on every benchmark. A
table is used at every context it can supply (small tables drop out at large contexts; `n_tables` says how many were
used). Benchmarks: TabArena, real scientific, real business (all real-world tables). Competitors are in-context
models (they predict from the labelled rows without training on the user's table); `field = in_context` is the
default view, `field = all` adds classical baselines and fine-tuning models.

## Hero

- One chart: x = compute to build the model (H100-equivalent GPU-hours, log scale); y = the chosen quality measure.
- In the chart itself: the points, the model names, the frontier line, valli highlighted with dotted lines to both
  axes. No other text.
- Below the chart: only what x and y mean (one line each).
- **On hover over a model, show only three short lines** (`hero_hover.csv`, columns `hover_1`, `hover_2`, `hover_3`):
  e.g. "Kumo-Tabular L · NVIDIA" / "23,148 H100-hours to train (published)" / "Elo 1,145". Nothing else.
  (`x_how` and `y_how` hold the full derivation, for a methods page if wanted, not for the hover.)
- Versions are made for each quality measure (`metric` in `hero_hover.csv`): `elo`, `avg_rank`, `accuracy`, `auc`.

## Page 1: Leaderboard

- Rows: models. Columns: one per context (8 ... 1024); each cell is the model's **place** (1 = best) at that
  context, from `metric = avg_rank` (rank the models by average rank within the context). Clicking a column header
  sorts by it.
- Selectors: task (classification / regression / both) and benchmark (overall / TabArena / real scientific /
  real business).
- Optional second number in each cell on hover: Elo and its interval (`metric = elo`).

## Page 2: Accuracy

- Same selectors and context selector. Bar chart (or table) of the averaged metrics, valli in green
  (#2f5d3a), the rest grey:
  - classification: ROC-AUC (`auc`, headline: robust to imbalanced tables), accuracy (`accuracy`), log loss
    (`logloss`, lower is better);
  - regression: R² (`r2`), RMSE as a fraction of the target's standard deviation (`rmse_n`, lower is better),
    CRPS as a fraction of the standard deviation (`crps_n`, lower is better).
- Averages: each table counts equally within its benchmark, each benchmark equally in "overall".
- Note to show: the real business classification tables are 84-95% one class, so plain accuracy there is close to
  the majority-class rate for every model; ROC-AUC separates them.

## Page 3: Calibration

- Same selectors. Classification: expected calibration error (`ece`, lower is better) and Brier score (`brier`);
  reliability curves from `reliability_bins.csv`. Regression: quantile calibration error (`cal_err`), coverage of
  the 90% interval (`cov90`, target 0.90); quantile-calibration curves from `quantile_calibration.csv`.

## Directions

Higher is better: elo, accuracy, auc, r2, cov90 (closest to 0.90 is best). Lower is better: avg_rank, logloss,
brier, ece, rmse_n, crps_n, mae, cal_err.
