# Benchmark results on the 8-1024 grid (3 Dec 2026)

This folder replaces `hero_v3/`. It holds every model we ran, including the tuned baselines and the training
foundation models that were still running for `hero_v3`. Same valli (model id `kumo_small_pst1`, display name valli).
How to show it: `FRONTEND.md`.

- **Grid:** 8, 16, 32, 64, 128, 256, 512 and 1,024 labelled rows. iid splits, 30 repetitions, 256 held-out rows each.
  Every model sees the same tables, labelled rows and held-out rows.
- **Benchmarks:** TabArena, real scientific, real business; synthetic is a separate check. All 50 real tables are used
  up to 256 rows, 44 at 512 and 37 at 1,024 (`eligibility.csv`).
- **Models:** 50 (`models.csv`): valli, 28 in-context foundation models, 16 baselines trained per table, and 5
  training / GP-like foundation models. EBM and the Gaussian process were not included.

## Where valli stands

Elo on all three real benchmarks together (`scope = overall`, `task = all`). Brackets are 95% intervals.

**Among the in-context foundation models** (1,000 = their average):

| labelled rows | tables | valli's place | valli | best other model |
|---|---|---|---|---|
| 8 | 50 | 1 of 29 | 1,207 [1,172, 1,247] | TabPFN v2 1,156 |
| 16 | 50 | 1 of 29 | 1,227 [1,193, 1,266] | TabPFN v2 1,140 |
| 32 | 50 | 1 of 29 | 1,234 [1,202, 1,275] | Causilo 1.5 1,141 |
| 64 | 50 | 1 of 29 | 1,237 [1,194, 1,291] | Kumo-Tabular L 1,162 |
| 128 | 50 | 3 of 29 | 1,210 [1,166, 1,276] | Causilo 1.5 1,228 |
| 256 | 50 | 5 of 29 | 1,189 [1,144, 1,252] | Causilo 1.5 1,309 |
| 512 | 44 | 7 of 29 | 1,171 [1,101, 1,262] | Causilo 1.5 1,318 |
| 1,024 | 37 | 6 of 29 | 1,170 [1,098, 1,248] | Causilo 1.5 1,328 |

**Among all models, random forest = 1,000** (the TabArena convention; the main hero):

| labelled rows | valli's place | valli | best other model |
|---|---|---|---|
| 8 | 1 of 48 | 1,208 [1,148, 1,282] | TabPFN v2 1,165 |
| 16 | 1 of 49 | 1,298 [1,238, 1,364] | TabPFN v2 1,218 |
| 32 | 1 of 49 | 1,397 [1,342, 1,482] | Causilo 1.5 1,310 |
| 64 | 1 of 49 | 1,500 [1,439, 1,597] | Causilo 1.5 1,423 |
| 128 | 3 of 49 | 1,585 [1,505, 1,692] | Causilo 1.5 1,601 |
| 256 | 5 of 49 | 1,662 [1,574, 1,803] | Causilo 1.5 1,772 |
| 512 | 7 of 49 | 1,713 [1,570, 1,932] | Causilo 1.5 1,850 |
| 1,024 | 6 of 49 | 1,690 [1,505, 1,991] | Causilo 1.5 1,830 |

Average rank gives the same places.

### One benchmark or one task at a time

These are the views behind the leaderboard's selectors.

- **Up to 64 rows on the real benchmarks:** valli is first in 80 of 96 views (Elo; 4 scopes × 3 tasks × 2 fields × 4
  contexts).
- **Up to 64 rows on synthetic:** first in all 24 views.

The 16 real views up to 64 rows where valli is not first:

| benchmark | task | rows | valli's place | first |
|---|---|---|---|---|
| real scientific | both | 8 | 4th (both fields) | TabPFN 2.5 |
| real scientific | regression | 8 | 4th (both fields) | TabPFN 2.5 |
| real scientific | classification | 8 / 16 / 32 | 6th / 4th / 2nd (in-context) | TabSwift / TabPFN v2 / TabPFN v2 |
| real scientific | classification | 8 / 16 / 32 | 9th / 5th / 2nd (all models) | linear / linear / TabPFN v2 |
| real business | regression | 8 | 2nd (both fields) | Kumo-Tabular L |
| TabArena | regression | 8 | 2nd (both fields) | TabPFN 2.6 (by 1-4 Elo) |
| TabArena | regression | 64 | 3rd (both fields) | Kumo-Tabular L |

Real scientific classification is a single table, so those views rest on one table.

- **From 128 rows on the real benchmarks:** valli is first in 6 of 96 views.
- **From 128 rows on synthetic:** first in 12 of 24 views.

## Files

- `hero.png` / `hero.svg`: **32 labelled rows**, Elo with random forest = 1,000. `hero_m64.*`: the same at 64 rows.
  - x = compute to build the model, in H100-equivalent hours (`cost.csv`, `cost_inputs.csv`).
  - The hover's three lines are in `hero_hover.csv`.
- `alternates/`: the hero by average rank, average accuracy and average ROC-AUC at 32 and 64 rows, plus Elo among the
  in-context models only (`*_incontext`).
- `metrics.csv`: every number for the leaderboard, accuracy and calibration pages.
  - One row per context × benchmark × task × field × model × metric, with a 95% interval.
- `reliability_bins.csv`, `quantile_calibration.csv`: the calibration curves.
- `per_table.csv`: every metric per model × table × context.
- `scores_per_split.csv.gz`: every scored held-out split.
- `eligibility*.csv`: which tables are used at which context.

The PNG/SVG charts are drafts; redraw from the CSVs.
