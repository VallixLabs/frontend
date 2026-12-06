# How to show the results (for the frontend team)

> **Build the site to look and behave exactly like `results.html` in this folder (5 Dec 2026).**
> Open it in any browser; it is one self-contained file with all the data inside. It is the reference design: copy
> its four pages (Leaderboard, Accuracy, Calibration, Per table), their layout, selectors, sortable tables, charts,
> hover tooltips and wording. Do not add pages, model descriptions or rounding beyond what it shows.
>
> - Our model is **valli** (model id `kumo_small_pst1`), the only model of ours to show. Highlight it in green
>   (`#008300`); every other model stays grey.
> - Every number in `results.html` comes from the CSV files in this folder (`metrics.csv`, `per_table.csv`,
>   `reliability_bins.csv`, `quantile_calibration.csv`, `models.csv`), so the live site can be built from the CSVs
>   and checked against `results.html`.

Redraw everything from the files in this folder; the PNG/SVG charts here are drafts. All values are raw: nothing has
been rounded for display or left out. 50 models: valli, 28 in-context foundation models, 16 baselines trained per
table, and 5 training / GP-like foundation models. (EBM and the Gaussian process were not included.)

## Files

| file | what it holds |
|---|---|
| `metrics.csv` | every leaderboard and page number: one row per context (`m`) × benchmark (`scope`) × task × field × model × metric, with a 95% interval (`lo`, `hi`), `n_tables`, `field_size` |
| `reliability_bins.csv` | classification calibration curves: 15 confidence bins per model × context × benchmark |
| `quantile_calibration.csv` | regression calibration curves: 9 quantile levels per model × context × benchmark |
| `hero_hover.csv` | hero points and the three hover lines |
| `models.csv` | model id → display name, group, and a note on how it was run |
| `per_table.csv` | every metric per model × table × context (mean over the 30 splits) |
| `scores_per_split.csv.gz` | every scored held-out split (788,705 rows): the rawest level |
| `eligibility.csv`, `eligibility_synthetic.csv` | which tables are used at which context |
| `cost.csv`, `cost_inputs.csv` | the hero's x values and their sources |

## Words used in the files

- **Context (`m`)**: the number of labelled rows the model gets: 8, 16, 32, 64, 128, 256, 512, 1024. Every model is
  scored on the same tables, the same labelled rows and the same 256 held-out rows, 30 times per table and context.
  A table is used at every context it can supply, so large contexts have fewer tables (`n_tables`).
- **Benchmark (`scope`)**: `overall` = the three real-world benchmarks together (TabArena, real scientific, real
  business); `tabarena`, `scientific`, `business`, `synthetic` one benchmark each; `synthetic_cont` = synthetic
  without the three regression tables whose target takes only 2, 3 or 8 values (a check, not for the main page).
  In `overall` each table counts equally within its benchmark and each benchmark counts one third.
- **Task**: `classification`, `regression`, or `all` (both).
- **Field**: `in_context` = the in-context foundation models + valli (the competitors; default view). `all` adds
  every other model we ran: the baselines trained on each table and the training / GP-like foundation models.
  Rankings and Elo are computed within the field, so the same model can have a different place in the two fields.
- **Groups** (`models.csv`): valli; in-context foundation model (28); gradient-based, trained per table (XGBoost,
  LightGBM, CatBoost, their tuned versions, RealMLP, TabM, NGBoost, PerpetualBooster); other classical, trained per
  table (random forest, Extra Trees, linear model, k-NN, and on real scientific two physics baselines); training
  foundation model (Mitra v1 and Mitra-v2, run here without fine-tuning; iLTM, classification only; TabSTAR, which
  fine-tunes on each table and appears from 64–128 labelled rows, because it cannot run on fewer); GP-like (xRFM).

## Hero

- One chart: x = compute to build the model (H100-equivalent GPU-hours, log scale); y = the chosen measure.
- In the chart: the points, the model names, the frontier line, valli highlighted with dotted lines to both axes.
  No other text.
- Below the chart: only what x and y mean, one line each.
- **On hover over a model, show only three short lines** (`hover_1`, `hover_2`, `hover_3` in `hero_hover.csv`), for
  example "Kumo-Tabular L · NVIDIA" / "23,148 H100-hours to train (published)" / "Elo 1,414". Nothing else.
  (`x_how`, `y_how` hold the full derivation, for a methods page if wanted, not for the hover.)
- The main hero is 32 labelled rows, Elo with random forest = 1,000 (the TabArena convention), real-world benchmarks
  (`scope = overall`). Versions for 64 rows and for average rank, accuracy and ROC-AUC are in `alternates/`.

## Page 1: Leaderboard

- Rows: models. Columns: one per context (8 … 1024). Each cell: the model's **place** (1 = best) at that context,
  from `metric = avg_rank` (sort the field by average rank within the context and number them 1, 2, 3 …).
- Clicking a column header sorts by that column.
- Selectors: **task** (classification / regression / both) and **benchmark** (overall / TabArena / real scientific /
  real business / synthetic). A toggle for the field (in-context models only, or all models).
- A model that cannot run at a context (for example TabSTAR below 64 rows) has no row there: show "–".
- Optional, on hover over a cell: Elo with its interval (`metric = elo`).

## Page 2: Accuracy

- Same selectors, plus a context selector. Bar chart (or table) of the averaged metrics; valli in green (#2f5d3a),
  the rest grey.
  - Classification: **ROC-AUC** (`auc`, the headline: it is not fooled by tables where one class dominates),
    accuracy (`accuracy`), log loss (`logloss`, lower is better).
  - Regression: **R²** (`r2`), RMSE as a fraction of the target's standard deviation (`rmse_n`, lower is better),
    CRPS as a fraction of the standard deviation (`crps_n`, lower is better).
- Note to show on the business benchmark: its classification tables are 84–95% one class, so plain accuracy is close
  to the majority rate for every model; ROC-AUC separates the models.

## Page 3: Calibration

- Same selectors and context selector.
- Classification: expected calibration error (`ece`, lower is better) and Brier score (`brier`, lower is better) as
  bars; reliability curve per model from `reliability_bins.csv`: x = `mean_confidence`, y = `accuracy`, one point
  per bin (`share` = fraction of predictions in the bin; skip empty bins), with the diagonal y = x as "perfectly
  calibrated".
- Regression: quantile calibration error (`cal_err`, lower is better) and coverage of the 90% interval (`cov90`,
  best = 0.90) as bars; quantile-calibration curve per model from `quantile_calibration.csv`: x = `level`, y =
  `observed`, with the diagonal y = x.

## Directions

Higher is better: elo, accuracy, auc, r2. Closest to 0.90 is best: cov90. Lower is better: avg_rank, logloss, brier,
ece, rmse_n, crps_n, mae, cal_err.

## Small print

- A few splits are refused by a model (for example CatBoost, NGBoost or TabLDM on 8–16 labelled rows where every
  label, or every feature, is the same). A model is shown for a benchmark and context only if it scored at least
  95% of the splits; all shown models are then compared on the splits they all scored. Curves use each model's own
  scored splits.
- Synthetic: 24 generated tables. Three of its 12 regression tables have a target with only 2, 3 or 8 values, and two
  classification tables are 94–97% one class; `synthetic_cont` shows the regression results without the three.
  Its generators come from the same family as those used to build valli (the exact tables were held out), so treat
  synthetic as a check, not a headline.
- The business table "shoppers" is the same source data as TabArena's "online_shoppers_intention" (duplicates
  removed); in `overall` that data counts in two benchmarks.
- Elo values are not comparable with the public TabArena leaderboard: it gives each model the whole training fold
  (usually thousands of rows), scores binary tasks by ROC-AUC and regression by RMSE, and has a different set of
  models. Only orderings can be compared.
