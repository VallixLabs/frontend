# The hero graph: where every number comes from (28 November 2026)

## Current hero (`make_hero.py`, first-hero design)

- **Models:** the best-known in-context tabular foundation models of November 2026 that we have benchmarked
  (`TOP10.md`), plus the whole Kumo-Tabular family. Competitors predict in context (no training on the user's
  table); fine-tuning models (Mitra, iLTM, TabSTAR) and classical baselines are not competitors.
- **y:** head-to-head win rate at 50 labelled rows against the 21 in-context foundation models (Inpriora added 28 Nov), on 50 real-world
  tables (TabArena 39, real scientific 5, real business 6; the synthetic control `mackey_glass` is excluded); each
  benchmark counts one third, each dataset equally within it. `winrate_by_context_icl.csv` (`winrate_by_context.py
  --icl`), with 95% intervals (`lo`, `hi`) and paired differences to valli.
- **x:** compute to build the model, H100-equivalent GPU-hours: published where available, otherwise
  k × parameters × training tables (`cost_model.py` → `cost.csv`, columns `train_mid`, `train_lo`, `train_hi`;
  inputs and sources in `cost_inputs.csv`). valli = Kumo-Tabular S's training + PriorFM (1,585), plus a one-time
  set-up of 28 GPU-minutes per company (one valli per company).
- **Headline:** valli 75.8% [72.1, 79.3]; Kumo-Tabular L 65.3% (+10.5 [+6.1, +15.2]) built with 15× valli's
  compute; Kumo-Tabular S 58.2% (+17.6); Inpriora 50.0%. valli is first at every context size from 8 to 100 rows and third at 200.

The sections below record earlier versions of the figure and the research behind every number.

`hero_pareto.png` / `hero_pareto.svg`, made by `make_hero.py` from `winrate_by_context.csv` (y, made by
`winrate_by_context.py`) and `params.csv` (x). Every released tabular foundation model we benchmarked (20) is on it.

## y: quality at 50 labelled rows

**What one comparison is.** The evaluation unit is one held-out split of one table: (dataset, scenario, repetition).
Every model gets the same 50 labelled context rows and predicts the same held-out rows; it is scored once with the
leaderboard metric (log loss for classification, CRPS divided by the target's standard deviation for regression).
Within a unit, each model is compared with each other model of the field: a win if its error is lower, a half for a
tie. Only the ordering is used, so metrics and datasets with different scales cannot dominate.

**Field.** One fixed field of 35 models in every unit: the released models (foundation models and tuned classical
baselines) that completed at least 95% of the units of every benchmark at 50 rows, plus valli. Units where any of them
is missing are dropped, so every model is scored on exactly the same units.

**Averaging.** Win share per unit → mean over a dataset's units → equal weight per dataset within its benchmark →
equal weight per benchmark (TabArena 39 tables, real scientific 6, real business 6; one third each). Classification and
regression datasets are pooled within a benchmark. Synthetic benchmarks are left out (PriorFM's generators have a home
advantage there). Data: part B of final evaluation 8 (RESEARCH_LOG entries 167-168), scored once.

**Interval.** Tables resampled within each benchmark, 1,000 draws, the same draws for every model, so differences are
paired.

**Why 50 rows.** It is the only small-data context run on all three benchmarks (25 and 100: no TabArena; 8-32: no
business), and its field is the largest of the three-benchmark contexts. It was chosen after the results were known;
every context is reported here so the choice can be checked:

| labelled rows | benchmarks | field | valli rank | valli − Kumo-Tabular L [95%] | valli − best other released [95%] |
|---|---|---|---|---|---|
| 8 | TabArena, scientific | 14 | 1 | +14.2 [+8.9, +20.7] | +5.3 [+0.2, +10.5] (TabPFN v2) |
| 16 | TabArena, scientific | 14 | 1 | +16.2 [+9.1, +24.0] | +11.7 [+5.3, +18.1] (TabPFN v2) |
| 25 | scientific, business | 40 | 1 | +10.1 [+4.7, +16.4] | +7.6 [+2.5, +13.3] (TabPFN-3) |
| 32 | TabArena, scientific | 14 | 1 | +11.5 [+5.0, +18.7] | same (Kumo-L) |
| **50** | **all three** | **35** | **1** | **+7.0 [+3.7, +10.9]** | **same (Kumo-L)** |
| 64 | TabArena, scientific | 14 | 1 | +7.3 [+1.4, +13.0] | same (Kumo-L) |
| 100 | scientific, business | 40 | 1 | +3.8 [+0.7, +6.9] | same (Kumo-L) |
| 200 | all three | 35 | **3** | −3.2 [−6.3, +0.2] | same (Kumo-L) |

At 50 rows valli's lead over every released model has a 95% interval above zero: Kumo-Tabular L +3.7 to +10.9,
TabPFN-3.5 +4.2 to +12.4, Kumo-Tabular M +4.8 to +12.2, TabPFN-3 +5.9 to +11.8, and larger for the rest
(`winrate_by_context.csv`, columns d_vs_valli_lo/hi).

**Known asymmetry.** valli sets aside up to 1,000 labelled rows of each table (a quarter of it) to choose its prior
and its mixing strength; the released models see only the context rows. This is stated on the figure.

**Sensitivity to the averaging** (`winrate_variants.py`, all context sizes 25-200 pooled): valli is first under every
definition; its lead over Kumo-Tabular L is +4.1 with equal weight per setting and a varying field (the previous
figure), +4.2 with a fixed field, +2.2 with equal weight per dataset, +3.6 [+1.1, +6.2] per dataset then per
benchmark, and +1.9 [−0.3, +4.1] on the contexts all benchmarks share (50 and 200 pooled). The per-context table
above is the cleaner view: the lead is large with few rows and gone by 200.

Per-setting facts (datasets, units, scenarios, repetitions, field): `y_cells.csv`; the datasets: `y_datasets.csv`.

## x: model size

Parameters of the released checkpoint, summed over the tensors of the weight files by us
(`real_scientific_eval/docs/count_params.py` → `param_counts.json`; table in `real_scientific_eval/docs/MODELS.md`),
checked against the reports where they state a size (`params.csv`). When the classifier and regressor differ, a bar
spans both and the point is their geometric mean. valli's deployed model is one fine-tuned Kumo-Tabular S per table
(27.5M / 28.5M); PriorFM (9,181,184 parameters, counted from `experiments/stage1/PFM02e_main/last.pt`) is used once
at build time and is named on the figure.

**Why size and not training compute.** The user asked for one quantity that exists for every model. Training compute
does not: the full reads below and a second component search (28 Nov 2026; parameters, tables seen, rows × features,
steps × batch, hardware, checkpoints; reports, model cards, config files, training repositories) give these
components:

| model | parameters | tables seen | steps × batch | hardware × time |
|---|---|---|---|---|
| Kumo-Tabular S / M / L | yes | derivable (steps × batch per stage) | yes | yes (H100-h per stage) |
| TabICLv2 | yes | ≈35M | 500K/40K/10K × 64 | 24.5 H100-days per model |
| TabPFN v2 | yes | ≈130M per model | ≈2M × 64 | 8 RTX 2080 Ti × ≈2 weeks |
| TabSwift | yes | 150K × 512 | yes | 8 RTX 5090 × ≈7 days |
| Xiaomi-TabLDM | yes | not stated | steps yes, batch not stated | 8 A100 × 11-14 days (scope unclear) |
| TabDPT | yes | 600K × 256 (real tables, retrieved) | yes | A100, count and time not stated |
| EXAONE Tabular | yes | ≈30M cls + ≈10M reg | not stated | not stated |
| Causilo | yes | ≈36M | not stated | not stated |
| TabFM 1.0 / 1.1 | yes | "hundreds of millions" (card) | rows per step 2^22, steps not stated | not stated |
| TabPFN-3 | yes | not stated (">8 trillion tokens", undefined) | not stated | not stated (LUMI acknowledged) |
| TabPFN-2.5, Real-2.5, 2.6, 3.5 | yes | not stated | not stated | not stated |
| LimiX-2M, LimiX-16M, LimiX-2 | yes | not stated (LimiX-1 scaling series in undefined "tokens") | not stated | not stated |

Only the parameter count exists for all 20, and we measure it ourselves. It is also the standard axis of a
quality-versus-size frontier: training compute grows with size times data, and every prediction costs in proportion to
size. Training-compute research kept for the record below (it was the previous x-axis).

## Previous x-axis (archived): compute to build the model

The GPU-hours each paper reports for its FINAL training run(s), converted to H100-equivalent hours by peak dense
FP16/BF16 tensor throughput with FP32 accumulate (NVIDIA datasheets and architecture whitepapers):

| GPU | dense FP16/BF16 tensor, FP32 acc. (TFLOPS) | factor vs H100 SXM | source |
|---|---|---|---|
| H100 SXM 80GB | 989.5 (= 1,979 sparse / 2) | 1 | nvidia.com/en-us/data-center/h100 ("1,979 teraFLOPS*", "* With sparsity") |
| A100 40/80GB | 312 | 0.315 | NVIDIA A100 datasheet |
| RTX 6000 Ada | 364.2 | 0.368 | NVIDIA Ada ProViz whitepaper v1.1, Table 2 |
| RTX 5090 | 209.5 | 0.212 | NVIDIA RTX Blackwell whitepaper, Table 3 |
| RTX 2080 Ti | 53.8 (reference) | 0.054 | NVIDIA Turing whitepaper, Table 1 |

Peak ratios are a convention, not measured speed. The TabICLv2 authors state an empirical "one H100-hour is roughly
equivalent to 2 A100-hours" (peak ratio 3.2): under such a rule older GPUs move right by about 2x. No conclusion of
the graph changes: TabPFN v2 stays left of Kumo-Tabular S, and the Kumo-Tabular comparison is in native H100-hours.

| model | reported | H100-equivalent hours | source |
|---|---|---|---|
| Kumo-Tabular S | classifier 792 + regressor 781 H100-h | 1,573 | arXiv 2611.23001, Table 2; Sec. 4: "Training a single checkpoint took about 800, 3,600, and 11,600 GPU-hours" |
| Kumo-Tabular M | 3,630 + 3,556 H100-h | 7,186 | same |
| Kumo-Tabular L | 11,617 + 11,531 H100-h | 23,148 | same |
| valli | Kumo-Tabular S (1,573 H100-h) + PriorFM 32.1 GPU-h + EI01 round 0.4 + two pool models 0.4 (RTX 6000 Ada) | 1,585 | our logs: experiments/stage1/PFM02e_main (40,000 steps, 2 GPUs, 16.1 h), PP/grpo/out/EI01.log, PP/evals/out/kumo_ft/global_*/log.json; per table: 28 GPU-minutes of search (PP/evals/out/ps_tree/timing.csv) |
| TabPFN v2 | two final models, one run each of 8 RTX 2080 Ti x ~2 weeks | 292 | Nature 2025, Methods "Training details": "We trained our final models ... the models used for TabPFN are trained on around 130,000,000 synthetically generated datasets each. One training run requires around 2 weeks on one node with eight Nvidia RTX 2080 Ti GPUs." |
| TabICLv2 | 24.5 H100-days per model, two models | 1,176 | arXiv 2602.11139, Sec. 4.1: "On H100 GPUs with 80GB memory ... totaling 24.5 GPU-days per model"; App. A.4: "We train separate checkpoints for classification and regression tasks." |
| Xiaomi-TabLDM | two models, each 8 A100 x ((7-10) + 2 + 2) days | 1,331-1,693 | arXiv 2609.03880, Sec. 2.2: "We pretrain classification and regression models separately"; "Pre-training runs on 8 A100 GPUs (80 GB): around 7–10 days for Stage 1, and 2 days each for Stage 2 and Stage 3" |
| TabSwift | one model (classification and regression heads), 8 RTX 5090 x ~7 days + ~6 h heads | 295 | arXiv 2606.07345, Sec. 4.2: "on 8 NVIDIA RTX 5090 GPUs, which takes approximately 7 days"; "which takes about 6 hours on the same hardware" (a 2,000-step long-context continuation has no stated time) |

Rule applied to every model: the compute of all final checkpoints needed to cover classification and regression
(Kumo-Tabular, TabICLv2, TabPFN v2 and Xiaomi-TabLDM train one model per task; TabSwift one model for both). The
training sections of all five papers were read directly from the full texts (27 Nov 2026).

Not published (searched papers in full, appendices, model cards, repositories, blogs): TabPFN-2.5, RealTabPFN-2.5,
TabPFN-2.6, TabPFN-3, TabPFN-3.5, TabPFN-4 (preview), TabDPT, LimiX (all), TabFM 1.0/1.1, EXAONE Tabular, Causilo,
Orion. These are shown at their true quality in the side column. Company-level figures exist but are not per model:
Prior Labs, job post of 18 Nov 2026: "We spend tens of millions per year on GPU compute to train tabular foundation
models"; EuroHPC LUMI-G allocation of 9,600,000 hours for 2026 (the page has given both "GPU hours" and "node hours").

Mitra, iLTM, TabSTAR and Orion were not run on every real-data setting of the benchmark, so they cannot be placed on
the same y. Coverage in final evaluation 8: Mitra v1 has 30% of the TabArena tasks and Mitra v2 6%. iLTM, Orion-MSP
and Orion-BiX are classification only. TabSTAR has 93% of the tasks in TabArena classification at m=50, below the 95%
rule.

**Training compute of the models outside the plot.** Each paper below was read end to end, every line including the
appendices (27 Nov 2026). A first keyword scan had missed iLTM's spelled-out "seven-day limit" and Mitra v1's two
released checkpoints; the full reads found both.

| model | what the paper says (verbatim) | H100-equivalent |
|---|---|---|
| Mitra v1 (arXiv 2510.21204v1) | B.3.2: "For pretraining Mitra, we use eight 40GB A100 GPUs. Mitra is trained on 45 million synthetically generated datasets. This training takes approximately 60 hours on 8 GPUs (Nvidia A100s)." Footnote 1: "We released both classifier (autogluon/mitra-classifier) and regressor (autogluon/mitra-regressor) model weights". The paper does not say whether the 60 hours cover one checkpoint or both. | 151-302 (480-960 A100-h: one run, or one per checkpoint) |
| Mitra v2 (arXiv 2609.04540v1) | Table 1: "Training hardware ... 4 nodes × 8 H200"; "cls ≈14,000 / reg ≈14,000+3,000 FT" steps. Sec. 2.5: 32 ranks, 2,048 tasks per update. Sec. 5: "Accelerator hours, energy, and the realized prior mixture frequencies are likewise not recoverable from the current metadata." No wall-clock anywhere; the pretraining pipeline is not released (App. A.2). | not published |
| iLTM (arXiv 2511.15941v2) | Sec. 4.2: "This configuration yields strong performance while running in a single A5500 GPU with 24 GB." Sec. 3.4: "Our meta-training runs typically converge within ∼400 000 steps with a gradient accumulation size A = 40". Sec. 5.6: preprocessing variants differ in how many updates "they can accumulate ... in the seven-day limit". | not converted: about 7 days on one RTX A5500 (168 GPU-h) if the released run used the full limit, which the paper does not state; no sourced A5500 tensor throughput is in our conversion table |
| Orion-MSP (arXiv 2511.02818v3) | App. A.2: Stage 1 "25K steps, 2,048 datasets", Stage 2 "2K steps, 512 datasets", Stage 3 "50 steps, 512 datasets". App. A.3: "Our implementation is built on PyTorch and trained on NVIDIA H200 GPUs." No count, no time. | not published |
| Orion-BiX (arXiv 2512.00181v2; v1 differs only in citations and one caption) | Names no GPU, count, duration or step count. Sec. 2.5 only: "(optionally) distributed data parallelism", "DDP and checkpoint management make multi-GPU training robust". | not published |

Mitra v1 has a usable figure and iLTM a stated bound. Both would sit left of TabPFN v2 on x, but neither can be placed
on the shared y (coverage above).

The TabDPT training sections (Sec. 4.2 and App. C, read in full) give "78M-parameter variant, with 16 transformer layers
pre-trained for 600K steps", batch size 256, context and query length 1,024, and "All training and inference is done on
Nvidia A100 GPUs with 40 GB of memory"; Sec. 4.7 adds "The cost of pre-training TFMs is not included in this
comparison". No GPU count or time, so TabDPT stays in the side column.

The TabPFN-4 preview page (priorlabs.ai, 19 Nov 2026) was also read in full. Its only hardware statements are inference
timings: an RTX PRO 6000, 38 minutes for 10 million rows, and seconds per 1,000 test rows. It says nothing about
training hardware, duration or compute.

**How "not published" was checked (27 Nov 2026).** The full texts were downloaded and scanned twice for any statement
of training hardware, duration or compute: GPU, TPU and accelerator names, GPU-hours/days, "trained/pretrained for/on",
nodes, clusters, FLOPs, and any hours, days, weeks or months. Every hit was read by hand. Files: TabPFN-2.5 (arXiv
2511.08667v2), TabPFN-3 (2605.13986, latest), TabPFN-3.5 (2609.17895, latest), the TabPFN-4 preview page
(priorlabs.ai), LimiX (2509.03505v2), LimiX-2M (2606.04485), LimiX-2 (2609.17488), TabFM (2609.37959v1), EXAONE
Tabular (2608.25774), Causilo (2609.22866), TabDPT (2410.18164v3). Every hit is inference timing, memory, benchmark
hardware or an AutoML budget; the only training statements are qualitative (TabPFN-2.5 "compute-intensive training
runs", TabPFN-3.5 "reducing training cost", LimiX-2 "differences in ... training compute preclude attributing the
gaps") or name a GPU without count or time (TabDPT: "All training and inference is done on Nvidia A100 GPUs with 40 GB
of memory"). Model cards, READMEs, blogs and EuroHPC award pages were read by the research agents (copies kept under
/tmp/tabpfn_cost_dl and /tmp/tfm_costs at the time).

Two more scans followed: one for durations written in words ("seven-day", "two weeks") and cluster or accelerator names,
and one for every numeric duration (hours, days, weeks, months). Every hit was read by hand, and all were tuning budgets,
time limits, inference timing or acknowledgements. Then every side-column paper was read end to end, every line including
appendices. The readers returned verbatim quotes with line numbers, and every quote below was checked against the source
text with grep. What the full reads add:

| model | training facts the paper does state (verbatim) | GPU-hours? |
|---|---|---|
| TabPFN-2.5 (2511.08667v2) | "We first trained ≈ 100 models on a broad but sparse grid of hyperparameter configurations", then "full, compute-intensive training runs"; separate depths for the regression (18) and classification (24) models | no hardware, time, steps or data volume |
| TabPFN-3 (2605.13986) | "our final TabPFN-3 model was trained on more than 8 trillion tokens" (a "token" is not defined); separate classifier and regressor checkpoints (53M / 58M parameters); LUMI acknowledged (project EHPC-AIF-2025LS17-014) with no hours, and not tied to pretraining | no; a 6·N·D FLOP figure would need an assumed token definition and utilisation, so it is not plotted |
| TabPFN-3.5 (2609.17895) | "One run therefore yields a single checkpoint covering both tasks"; 220M parameters; same LUMI project; "The implementation details of TabPFN-3.5-Plus and TabPFN-3.5-Thinking are proprietary and are intentionally not described in this report." | no |
| TabFM (2609.37959v1) | four-stage curriculum "holding tokens per optimization step fixed at 2^22 ≈ 4.19M"; one joint checkpoint, "TabFM 408.7 M" parameters | no step count, hardware or time |
| EXAONE Tabular (2608.25774) | "classification processes approximately 30 million synthetic table instances, while regression processes approximately 10 million"; bf16; separately trained 20.8M / 21.1M models | no |
| Causilo (2609.22866) | "Pretrained on approximately 36M synthetic tables"; 36.08M / 37.08M parameter models | no |
| LimiX (2509.03505v2) | scaling series "with parameter counts ranging from 1.05M to 16.53M ... trained on datasets spanning 1 × 10^11 to 1.7 × 10^12 tokens"; a later line says "from approximately 10^11 to 10^13"; "token" not defined; the released LimiX-16M is not tied to a point of the series | no |
| LimiX-2M (2606.04485) | released model 1.92M parameters; only relative claims, e.g. "while reducing training and in[ference cost]" | no |
| LimiX-2 (2609.17488) | "configurations ranging from 12.5M to 406.22M parameters" (six sizes trained for the scaling fit); "keeping controlled scaling experiments computationally manageable"; "differences in architectures, pretraining distributions, and training compute preclude attributing the gaps" | no |

Data volumes (tokens, tables) are not compute without the per-step cost and hardware, which none of these papers give.
The "training compute not published" labels stand.

## What the graph claims, and its limits

- On real data, valli wins more head-to-head comparisons than any released model, including Kumo-Tabular L, which took
  15 times its compute to build (23,148 vs 1,585 H100-equivalent hours).
- valli is 8.5 points above Kumo-Tabular S, the model it starts from, for 0.8% more build compute.
- valli also uses labelled rows of each table to choose its prior (up to 1,000), which the released models do not use,
  and 28 GPU-minutes of search per table.
- Tested at 8 to 200 labelled rows (this graph: 25 to 200); beyond a few hundred rows larger models lead.
