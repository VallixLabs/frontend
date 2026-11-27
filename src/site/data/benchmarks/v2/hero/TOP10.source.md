# Top-10 tabular foundation models, November 2026 (research of 28 Nov 2026)

Sources: the live TabArena and BeyondArena leaderboards (CSV snapshot of the Hugging Face space, last modified
25 Nov 2026, fetched 28 Nov; copies in /tmp/tfm_lb_dl/), and the baseline lists of the latest reports (Kumo-Tabular,
TabPFN-3.5, TabPFN-4 preview, Mitra-v2, LimiX-2, TabFM, EXAONE, Causilo). Ranking by families; the top 4-5 overlap
within their 95% intervals, so their order is partly judgement.

| # | model | org | availability | evidence | on our benchmark |
|---|---|---|---|---|---|
| 1 | LimiX-2 (1016 checkpoint) | Stable AI & Tsinghua | open, non-commercial | TabArena #1 (2007 Elo); BeyondArena #5 | yes, but the original LimiX-2 checkpoint, no-retrieval config: re-run 1016 |
| 2 | Kumo-Tabular L (M, S) | NVIDIA | open (OpenMDW-1.1) | TabArena #2 (1979); BeyondArena #1 (1432) | yes |
| 3 | TabPFN-3.5 | Prior Labs | open non-commercial + API | TabArena #5 (1872); BeyondArena #3 | yes (not -Fast, -Thinking) |
| 4 | Seldon | Neuralk-AI | gated weights (research licence) | TabArena #4 (1912); BeyondArena #4 | **no** |
| 5 | Inpriora | Ant Group | open, Apache-2.0 | TabArena #6 (1838) | **no** |
| 6 | TabFM | Google Research | non-commercial | TabArena #10 (1796); most-cited baseline | yes (1.0, 1.1) |
| 7 | Causilo 1.0 | Nums AI | non-commercial | TabArena #11 (1784); BeyondArena #6 | yes |
| 8 | EXAONE Tabular 1.0 | LG AI Research | non-commercial | TabArena #14 (1746) | yes |
| 9 | TabICLv2 | Inria | open, BSD-3 | TabArena #21 (1567); in every report's baselines | yes |
| 10 | TabPFN-3 | Prior Labs | open non-commercial | TabArena #18 (1630); baseline in Mitra-v2, LimiX-2 | yes |

**Rule (user, 28 Nov): competitors are in-context models only** — models that predict from the labelled rows without
training on the user's table. Mitra-v2 (TabArena #13) is left out: its default deployment fine-tunes and bags eight
copies per table (arXiv 2609.04540, Sec. 3.1). valli itself fine-tunes one Kumo-Tabular S per table (28 GPU-minutes);
that set-up is counted in its cost on the hero's x-axis.

Next: Lattice (TabArena #9, no paper), TabPFN-4 (waitlist only), Chakra-Tab (API, an ensemble of TFMs), TabSil.

The hero shows the eight benchmarked members. To complete it: confirm Seldon and Inpriora predict in context, run them
and LimiX-2-1016 on the 50-row benchmark.
