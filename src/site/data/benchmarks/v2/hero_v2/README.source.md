# Hero (v2, 28 Nov 2026)

`hero.png` / `hero.svg`: quality against compute to build the model, at 50 labelled rows per table, for the
best-known in-context tabular foundation models and valli. Redraw it from the data; show on hover only the
three short lines in `hero_hover.csv` (`hover_1`: name · company, `hover_2`: H100-hours to train, published or
estimated, `hover_3`: Elo). See `FRONTEND.md` for all pages.

> **Leakage audit (28 Nov 2026):** none of the 50 evaluation tables has rows in the real-table data of the model valli
> serves for it (checked by dataset id, alias, name, columns, shape and row content; the 75-id exclusion list was
> applied). Two tables (ames, ta46964) were seen indirectly by the PriorFM network during its own training, but the
> models valli serves for them did not train on them. Without those two tables valli is still first: Elo 1,396 (+90
> over the next model); without all 8 tables whose check is weaker, 1,404 (+73). The content check cannot detect
> rescaled or re-encoded copies, and Kumo-Tabular S's own pretraining data (shared by every Kumo model) was not
> audited. Full audit: PriorFM repo, `hero/leakage/AUDIT.md`.

- **x:** GPU-hours to train the model, in H100 equivalents: published where available, otherwise estimated from
  parameters × training tables (`cost.csv`, inputs and sources in `cost_inputs.csv`).
- **y (hero): Elo with random forest = 1,000, the convention of the TabArena leaderboard** (and of the TALENT boards
  in recent reports). Fitted to every head-to-head comparison on the same held-out rows among every model we ran
  (49, incl. tuned classical baselines; lower log loss for classification, lower CRPS for regression wins), weighted
  so each table counts equally within its benchmark and each benchmark one third. 50 real-world tables (TabArena,
  real scientific, real business). `metrics_m50.csv`, field `all`.
- `alternates/`: the same chart with Elo among the in-context models only (1,000 = their average,
  `hero_elo_m50_incontext`), average rank, average accuracy and average ROC-AUC.
- valli is marked with dotted lines to both axes.

**What Elo is.** A rating from chess. Every time two models are scored on the same held-out split of the same
table, the one with the lower error "wins". Elo turns all those wins and losses into one number per model so that
the difference between two ratings predicts how often one beats the other:
P(A beats B) = 1 / (1 + 10^(−(Elo_A − Elo_B) / 400)). A 100-point gap means the higher model wins about 64% of the
time; 200 points, about 76%. valli (1,420) against TabPFN-3.5 or Kumo-Tabular L (1,327): +93, so valli is expected to
win about 63% of head-to-head comparisons with either.

**The hero's Elo is one fit over all three benchmarks**, not an average of three. Fitted per benchmark (random forest
= 1,000 in each):

| benchmark | tables | valli | best other | Kumo-Tabular S |
|---|---|---|---|---|
| all three | 50 | **1,420** [1,364, 1,496] | TabPFN-3.5 1,327 | 1,285 |
| TabArena | 39 | **1,337** [1,260, 1,409] | TabPFN-3.5 1,290 | 1,206 |
| real scientific | 5 | **1,457** [1,379, 1,699] | TabPFN-3 1,373 | 1,306 |
| real business | 6 | **1,489** [1,357, 1,729] | Kumo-Tabular L 1,402 | 1,362 |

Every model on the hero is above random forest; on this scale XGBoost is 886 and LightGBM 821 at 50 rows (with so
few rows, tree models have little to learn from).

Elo values are not comparable with the public TabArena leaderboard: it gives each model the whole training fold
(usually thousands of rows), scores binary tasks by ROC-AUC and regression by RMSE, and has a different pool. Only
orderings can be compared; at 1,000 labelled rows on TabArena's tables our ordering matches the leaderboard's.

## What the numbers say at 50 labelled rows (in-context models)

| measure | valli | best other model |
|---|---|---|
| Elo (random forest = 1,000) | **1,420** [1,364, 1,496] | TabPFN-3.5 1,327, Kumo-Tabular L 1,327 |
| average rank (1 = best) | **6.5** | TabPFN-3.5 8.9 |
| accuracy (classification) | 0.810 (tied first) | TabPFN v2 0.810 |
| ROC-AUC (classification) | 0.769 (6th; top six within 0.004) | LimiX-2-1016 0.773 |
| R² (regression) | 0.623 (2nd) | TabPFN-3 0.626 |

valli's clear lead is in the quality of its predicted probabilities and uncertainty (log loss, CRPS), which Elo and
average rank score. On accuracy, ROC-AUC and R² it is level with the best models (differences far inside the
intervals). That is why the hero uses Elo.

The full 8-1024-row grid is being run for every model; these files will be regenerated on it.
