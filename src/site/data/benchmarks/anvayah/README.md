# Anvayah benchmark data

`results.csv` feeds the Anvayah part of the Benchmarks page (`src/site/anvayahdata.ts`, drawn by `src/site/fx/benchmarks.js`).

- **Source.** Section 1 of `benchmarks/pdf-input.md` in VallixLabs/anvayah, at commit 32f18d4. That section is the out-of-sample
  benchmark: 126,242 tables, read from their words. The file covers four datasets: PubTables-1M (n = 50,000), PubTables-v2
  (n = 50,000), SciTSR (strict, n = 7,017) and FinTabNet.c (n = 15,742). The values are copied cell for cell by
  `scripts/anvayah-bench.py`, which fails on any system or column it does not know:

      python3 scripts/anvayah-bench.py ../anvayah

- **Columns.**
  - GriTS-Top and GriTS-Con.
  - Cell accuracy, with its 95% bootstrap interval (`cell_lo`, `cell_hi`).
  - Exact tables (%) and columns exact (%).
  - The source gives no interval for any other column.
- **Rows.** Anvayah and the nine external systems. Left out:
  - "Anvayah (no verification)", the same network as Anvayah;
  - layout4, with and without the corpus span convention. layout4 is the rule engine Anvayah's verification uses, and it
    has no parameters for the size charts.
- **Sizes.** Parameters and makers come from `benchmarks/charts/sizes.json` and `COMPANY` in `benchmarks/charts/build_charts.py`
  (untracked in the anvayah checkout when copied). `size_basis` records how each size was obtained: counted from the
  weights, stated on the model card, or taken from the model's name.
- **TEDS.** Section 1 has no TEDS or TEDS-S. TEDS exists only on other samples (1,000-table subsets of PubTables-1M and
  FinTabNet.c, and original FinTabNet). It is not mixed in here. Add `teds` / `teds_s` columns once they are scored on these
  tables; the page shows any metric the file holds.
- **Fairness note (not on the page).** MinerU2.5-Pro, PaddleOCR-VL-1.6, GLM-OCR and granite-docling read the image only and
  are scored on their own text. Their GriTS-Con and cell accuracy therefore also count transcription differences; GriTS-Top is
  the fair structure comparison for them (`pdf-input.md`, section 1).
