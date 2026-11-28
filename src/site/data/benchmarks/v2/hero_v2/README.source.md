# Hero (v2, 28 Nov 2026)

`hero.png` / `hero.svg`: quality against compute to build the model, at 50 labelled rows per table, for the
best-known in-context tabular foundation models and valli. Redraw it from the data; show on hover only the
three short lines in `hero_hover.csv` (`hover_1`: name · company, `hover_2`: H100-hours to train, published or
estimated, `hover_3`: Elo). See `FRONTEND.md` for all pages.

- **x:** GPU-hours to train the model, in H100 equivalents: published where available, otherwise estimated from
  parameters × training tables (`cost.csv`, inputs and sources in `cost_inputs.csv`).
- **y (hero):** Elo, as on TabArena: fitted to every head-to-head comparison among the in-context models on the same
  held-out rows (lower log loss for classification, lower CRPS for regression wins). Field average = 1,000.
  50 real-world tables (TabArena, real scientific, real business); each table counts equally within its benchmark,
  each benchmark equally overall.
- `alternates/`: the same chart with average rank, average accuracy and average ROC-AUC.
- valli is marked with dotted lines to both axes. Hover: three short lines per model (`hero_hover.csv`, `hover_1..3`).

**What Elo is.** A rating from chess. Every time two models are scored on the same held-out split of the same
table, the one with the lower error "wins". Elo turns all those wins and losses into one number per model so that
the difference between two ratings predicts how often one beats the other:
P(A beats B) = 1 / (1 + 10^(−(Elo_A − Elo_B) / 400)). A 100-point gap means the higher model wins about 64% of the
time; 200 points, about 76%. valli (1,236) against TabPFN-3.5 or Kumo-Tabular L (1,145): +91, so valli is expected to
win about 63% of head-to-head comparisons with either.

**The hero's Elo is not an average of three benchmark Elos.** It is one Elo fitted to all comparisons from the three
benchmarks together, weighted so that each benchmark counts one third and each table counts equally within its
benchmark. Per benchmark (each fitted on its own, `metrics_m50.csv`, scope column):

| benchmark | tables | valli | best other | Kumo-Tabular S |
|---|---|---|---|---|
| all three | 50 | **1,236** [1,200, 1,277] | TabPFN-3.5 1,145 | 1,093 |
| TabArena | 39 | **1,204** [1,178, 1,239] | TabPFN-3.5 1,153 | 1,071 |
| real scientific | 5 | **1,317** [1,226, 1,410] | TabPFN-3 1,228 | 1,145 |
| real business | 6 | **1,223** [1,153, 1,334] | Kumo-Tabular L 1,138 | 1,088 |

All numbers with 95% intervals: `metrics_m50.csv` (scope × task × field × model × metric).

## What the numbers say at 50 labelled rows (in-context models)

| measure | valli | best other model |
|---|---|---|
| Elo | **1,236** [1,200, 1,277] | TabPFN-3.5 1,145, Kumo-Tabular L 1,145 |
| average rank (1 = best) | **6.5** | TabPFN-3.5 8.9 |
| accuracy (classification) | 0.810 (tied first) | TabPFN v2 0.810 |
| ROC-AUC (classification) | 0.769 (6th; top six within 0.004) | LimiX-2-1016 0.773 |
| R² (regression) | 0.623 (2nd) | TabPFN-3 0.626 |

valli's clear lead is in the quality of its predicted probabilities and uncertainty (log loss, CRPS), which Elo and
average rank score. On accuracy, ROC-AUC and R² it is level with the best models (differences far inside the
intervals). That is why the hero uses Elo.

The full 8-1024-row grid is being run for every model; these files will be regenerated on it.
