# Benchmark results: data files for the frontend

Every number on the results pages comes from the CSV files in `data/`. The PNG/SVG files in `figures/` are
reference drafts only; redraw them from the CSVs. `LEADERBOARD.md` and `LEADERBOARD_ALL_M.md` are readable
versions of the same tables.

Our model is called **valli** (model id `valli`). Do not describe how valli works on these pages.

## In plain words

- **valli** is set up once per company (a one-time set-up of about 28 GPU-minutes) and then predicts in context, like the in-context models.
- **Mitra v1, Mitra-v2, iLTM and TabSTAR are fine-tuning models.** They are not competitors and are not in the
  default view. They appear only under "show all models", with `kind = "fine-tuning foundation model"`.
- **Small benchmarks:** Real scientific has 1 classification table and 4 regression tables; Real business has 3
  tables per task. With so few tables we cannot resample tables, so the 95% intervals in those cells show
  only the spread across repeated draws of the labelled rows (repetitions), not the spread across datasets.
  Present them as "interval over repetitions".
- **The synthetic control `mackey_glass` (a chaotic time series inside the scientific suite) is excluded** from
  every leaderboard, overall table, interval and figure, because these pages describe real-world data. Its
  per-dataset rows stay in `data/per_dataset.csv` with `synthetic_control = True`; do not show them.
- **Two new in-context models, Inpriora and LimiX-2-1016, are not in these files yet.** Their runs were still in
  progress when the files were built (28 Nov). The files will be regenerated with them once the runs finish, so
  places and win rates may shift.

## What we want shown

1. **Headline context: 50 labelled rows** (`m = 50`). Add a selector for the other context sizes in the data
   (8, 16, 25, 32, 50, 64, 100, 200, 400, 500, 1000; which ones exist depends on the benchmark). valli has no
   results above m = 200; show "not run" there, never a blank place.
2. **A simple leaderboard per benchmark** (TabArena, Real scientific, Real business), one tab per task
   (classification, regression): place, model, win rate, accuracy (R² for regression), calibration error.
   Source: `data/leaderboard.csv`. Plus one overall leaderboard (`data/overall.csv`).
3. **Accuracy bar chart** per benchmark and task: horizontal bars of mean accuracy / R², sorted best first,
   valli in green `#2f5d3a`, every other model grey, 95% interval as a thin whisker.
4. **Calibration error bar chart**, same layout (ECE for classification, quantile calibration error for
   regression). Lower is better, so sort ascending.
5. **Reliability diagrams** (classification): valli next to the top in-context foundation models (by place),
   as small multiples: x = mean confidence in the bin, y = observed accuracy, dashed diagonal = perfect
   calibration; print the pooled ECE in each panel. Source: `data/reliability_bins.csv`.
6. **Quantile calibration plots** (regression): x = nominal quantile level, y = observed share of true values
   below the predicted quantile, dashed diagonal. Source: `data/quantile_calibration.csv`.

**Default competitor set:** in-context foundation models (`kind == "in-context foundation model"`) plus valli,
i.e. rows with `field == "in_context"`. Add a toggle "show all models" that switches to `field == "all"`, which
adds fine-tuning foundation models and classical models. Use the `place`, `mean_rank` and `win_rate` of the
field being shown (they are recomputed within each field; do not filter the `all` rows and reuse their places).

Style used in the drafts: background `#f5f3ee`, text font Lato, numbers in Cousine, valli `#2f5d3a`, others
grey `#b9b6ad`.

## Terms

- **Task**: one dataset, one scenario (for example `iid`, `forecast`, `new_county`), one repetition. The model
  sees `m` labelled rows (the context) and predicts the held-out query rows of that task.
- **Benchmarks** (`bench`): `tabarena` (TabArena, 29 classification + 10 regression tables), `scientific`
  (Real scientific: 1 classification + 4 regression tables; the synthetic control `mackey_glass` is excluded),
  `business` (Real business: 3 + 3 tables).
- **Kind** (`kind`):
  - `valli`: our model.
  - `in-context foundation model`: pretrained model that does no training on the user's table (TabPFN family,
    Kumo-Tabular, TabICL, LimiX, TabFM, EXAONE Tabular, Causilo, TabDPT, TabSwift, Xiaomi-TabLDM, Orion).
  - `fine-tuning foundation model`: pretrained model built to train on each table (Mitra v1, Mitra-v2, iLTM,
    TabSTAR). Not competitors; shown only with "show all models".
  - `classical (trained per table)`: XGBoost, CatBoost, LightGBM, random forest, RealMLP, TabM, EBM, k-NN,
    linear model, Gaussian process, domain models, etc.
  - Run details are in `data/models.csv` (`run_note`): on Real business, Mitra v1/v2 and iLTM were run
    inference-only; on TabArena and Real scientific they trained on each task. TabSTAR was not run on Real business.
- **Field** (`field`): the set of models compared. `all` = every model that completed at least 95% of the
  cell's tasks, plus valli. `in_context` = in-context foundation models with at least 95%, plus valli.
- **Ranked** (`ranked`): False for models that completed fewer than 95% of the tasks. They have no place, mean
  rank or win rate; their metric means cover only the tasks they completed and are not comparable. Show them
  greyed out with a note, or hide them.
- **Primary metric** (`primary`): log loss (natural log) for classification; CRPS divided by the standard
  deviation of the target for regression. Lower is better. Unitless.
- **Mean rank**: per task, the models in the field are ranked by the primary metric (1 = best, ties averaged);
  averaged over the tasks every ranked model in the field completed. Lower is better. **Place** = 1 + the number
  of models with a lower mean rank.
- **Win rate**: per task, the share of head-to-head comparisons won against the other models in the field (ties
  count one half), averaged over the same tasks. 0 to 1, higher is better. Within one cell it orders models
  exactly as the mean rank does. Show as a percentage.
- **Accuracy** (`acc`, classification): share of query rows whose most probable class is correct. 0 to 1, higher
  is better.
- **R²** (`acc`, regression): coefficient of determination of the point prediction on the query rows. At most 1,
  higher is better; can be negative.
- **ECE** (`cal`, classification): expected calibration error of the top-class probability, 15 equal-width
  bins, computed per task and then averaged. 0 to 1, lower is better.
- **Quantile calibration error** (`cal`, regression): mean over p = 0.05, 0.10, ..., 0.95 of |share of true
  values below the predicted p-quantile − p|, per task, then averaged. 0 to 0.5, lower is better.
- **cov90** (regression): share of true values inside the predicted central 90% interval. Ideal 0.90; below
  means intervals too narrow, above means too wide.
- **95% intervals** (`*_lo`, `*_hi`): bootstrap, 1,000 draws. Cells with 5 or more tables resample tables;
  cells with fewer tables (all Real scientific and Real business cells) resample tasks within each table, so
  their intervals show the spread over repetitions only. Overall files resample tables within
  each benchmark.

## Files in `data/`

### `leaderboard.csv`: one row per bench × task × m × field × model

| Column | Meaning |
|---|---|
| bench, task, m, field | the cell and the field (see Terms) |
| model, name, kind | model id, display name, kind |
| ranked | True if the model completed at least 95% of the cell's tasks |
| place | place within the field (empty if not ranked) |
| mean_rank | mean rank (lower is better) |
| win_rate, win_rate_lo, win_rate_hi | win rate and its 95% interval (0 to 1) |
| primary, primary_lo, primary_hi | mean primary metric and 95% interval (lower is better) |
| acc, acc_lo, acc_hi | mean accuracy (classification) or R² (regression) and 95% interval |
| cal, cal_lo, cal_hi | mean ECE (classification) or quantile calibration error (regression) and 95% interval |
| cov90 | mean 90% interval coverage (regression only) |
| coverage | share of the cell's tasks the model completed |
| tables | number of tables the model completed tasks on |
| tasks_completed | tasks the model completed |
| tasks_used | tasks behind the means (ranked models: the tasks every ranked model completed) |
| field_size | number of ranked models in the field |
| field_tables, field_tasks | tables and tasks in the cell |
| common_tasks | tasks every ranked model in the field completed |

All means weight every task equally.

### `per_dataset.csv`: one row per bench × task × m × field × model × dataset

Same metrics as `leaderboard.csv` (`mean_rank`, `win_rate`, `primary`, `acc`, `cal`, `cov90`, `tasks_used`)
for each dataset separately, on the same tasks. `dataset` is the dataset id (TabArena ids are `ta<OpenML task
id>`). `synthetic_control` is True only for `mackey_glass` (ranked among the models that completed at least 95%
of its own tasks); leave those rows out of the pages.

### `overall.csv`: all three benchmarks together, m = 50 and 200

Each benchmark counts one third; datasets count equally within a benchmark; classification and regression
tables are pooled within a benchmark. Field: models with at least 95% of the tasks in all six benchmark × task
cells, plus valli (so classification-only models are absent).

| Column | Meaning |
|---|---|
| m, field, place, model, name, kind | as above |
| win_rate, win_rate_lo, win_rate_hi | overall win rate and 95% interval |
| mean_rank | overall mean rank |
| clf_acc, clf_cal | classification accuracy and ECE (benchmarks equal, datasets equal within benchmark) |
| reg_acc, reg_cal, reg_cov90 | regression R², quantile calibration error, 90% coverage (same weighting) |
| field_size | number of models in the field |

### `overall_by_task.csv`: all three benchmarks together, per task, m = 50 and 200

Field: models with at least 95% of the tasks in all three cells of that task, plus valli. Same weighting as
`overall.csv`. Columns: `m, field, task, model, name, kind, field_size, place` (by win rate), and
`acc, cal, primary, win_rate`, each with `_lo` / `_hi` (95% interval). Use it for an overall accuracy chart.

### `valli_by_m.csv`: valli's place at every context size

One row per bench × task × m × field: `valli_ran` (False above m = 200), `valli_place`, `valli_mean_rank`,
`valli_win_rate`, `valli_acc`, `valli_cal`, and the best other model in the field by mean rank
(`best_other_model`, `best_other_name`, `best_other_kind`, `best_other_place`, `best_other_mean_rank`,
`best_other_win_rate`, `best_other_acc`, `best_other_cal`), with `field_size` and `tables`. m = 8 to 64 come from
a separate low-context run with 13 other models only.

### `reliability_bins.csv`: reliability diagrams (classification)

One row per bench × m × model × bin, for every model and every m. Query rows are pooled over all tasks behind
the leaderboard means (ranked models: the tasks every ranked model in the `all` field completed).

| Column | Meaning |
|---|---|
| bin, bin_lo, bin_hi | bin index 0 to 9 and its confidence range (10 equal-width bins of the top-class probability) |
| rows | query rows in the bin |
| mean_confidence | mean top-class probability in the bin (x) |
| observed_accuracy | share of those rows predicted correctly (y) |
| pooled_ece_10bins | ECE of the pooled rows over these 10 bins (same for all bins of a model; print it in the panel) |
| tasks_pooled, rows_pooled | tasks and query rows pooled |

Empty bins have `rows = 0` and empty x / y; skip them. The drafts also hide bins with fewer than 20 rows (one or
two rows give spikes to 0 or 1 that mean nothing); please do the same. The pooled ECE differs from the leaderboard ECE (which is
per task with 15 bins, then averaged); label it "pooled ECE".

### `quantile_calibration.csv`: quantile calibration plots (regression)

One row per bench × m × model × level, pooled like the reliability file. `nominal_level` (x: 0.05, 0.10, 0.25,
0.50, 0.75, 0.90, 0.95, the levels every run saved), `observed_fraction` (y: share of true values at or below
the predicted quantile), `pooled_qce_7levels` (mean |observed − nominal| over these levels; differs from the
leaderboard's per-task 19-level error), `tasks_pooled`, `rows_pooled`.

### `models.csv`

`model, name, bench, kind, run_note`: display name, kind and how the model was run, per benchmark.

## Other files in this folder (not for display)

- `check_metrics_from_preds.csv`: per task, the difference between each stored metric and the same metric
  recomputed from the saved predictions and true labels (`d_primary`, `d_acc`, `d_cal`, `d_cov90`).
- `check_missing_preds.csv`: scored tasks whose saved predictions are missing (0.5% of tasks; none for the models
  in the reliability drafts). Such tasks count in the leaderboard but not in the calibration curves.
- `calib_log.txt`, `leaderboard_log.txt`: run logs.

The code is in `hero/bench/`: `leaderboard.py` (leaderboard files), `calib.py` (calibration files and the check),
`figures.py` (drafts), `common.py` (names, kinds, loading).
