"""Anvayah's benchmark for the Benchmarks page: src/site/data/benchmarks/anvayah/results.csv.

Copies section 1 of the Anvayah benchmark pages (anvayah/benchmarks/pdf-input.md: the out-of-sample tables, read from
their words) cell for cell, for PubTables-1M, PubTables-v2, SciTSR (strict) and FinTabNet.c, and adds each system's size
and maker as anvayah/benchmarks/charts/ states them (sizes.json; COMPANY in build_charts.py).

    python3 scripts/anvayah-bench.py ../anvayah

Rows kept: Anvayah and the nine external systems. Left out: "Anvayah (no verification)" (the same network as Anvayah)
and layout4 with or without the corpus span convention (Anvayah's own rule engine, which its verification uses; the
convention row is told the dataset's convention and is not ranked on the source page).
"""
import csv
import json
import re
import sys
from pathlib import Path

ANV = Path(sys.argv[1] if len(sys.argv) > 1 else '../anvayah').resolve()
OUT = Path(__file__).resolve().parent.parent / 'src/site/data/benchmarks/anvayah/results.csv'

DATASETS = [  # (heading on the source page, key, label on the site)
    ('PubTables-1M', 'pubtables-1m', 'PubTables-1M'),
    ('PubTables-v2', 'pubtables-v2', 'PubTables-v2'),
    ('SciTSR (strict)', 'scitsr', 'SciTSR'),
    ('FinTabNet.c', 'fintabnet-c', 'FinTabNet.c'),
]
SYSTEMS = {  # system cell on the source page -> (id, name on the site, size key in sizes.json, maker)
    'Anvayah': ('anvayah', 'Anvayah', 'Anvayah', 'Vallix Labs'),
    'TATR v1.0': ('tatr-v1-0', 'TATR v1.0', 'TATR', 'Microsoft'),
    'TATR v1.1-fin': ('tatr-v1-1-fin', 'TATR v1.1-fin', 'TATR', 'Microsoft'),
    'TATR v1.1-all': ('tatr-v1-1-all', 'TATR v1.1-all', 'TATR', 'Microsoft'),
    'Docling TableFormer accurate': ('tableformer', 'Docling TableFormer', 'TableFormer', 'IBM'),
    'Nemotron Table Structure v1': ('nemotron', 'Nemotron Table Structure v1', 'Nemotron', 'NVIDIA'),
    'MinerU2.5-Pro (1.2B)†': ('mineru-2-5-pro', 'MinerU2.5-Pro', 'MinerU2.5-Pro', 'Shanghai AI Lab'),
    'PaddleOCR-VL-1.6 (0.9B)†': ('paddleocr-vl-1-6', 'PaddleOCR-VL-1.6', 'PaddleOCR-VL', 'Baidu'),
    'GLM-OCR (0.9B)†': ('glm-ocr', 'GLM-OCR', 'GLM-OCR', 'Z.ai'),
    'granite-docling-258M†': ('granite-docling', 'granite-docling-258M', 'granite', 'IBM'),
}
LEFT_OUT = {'Anvayah (no verification)', 'layout4', 'layout4 + corpus span convention*'}
COLUMNS = ['GriTS-Top', 'GriTS-Con', 'cell accuracy', 'exact table', 'columns exact']


def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]


def main():
    sizes = json.loads((ANV / 'benchmarks/charts/sizes.json').read_text())
    lines = (ANV / 'benchmarks/pdf-input.md').read_text().splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith('## 1. Out-of-sample benchmark'))
    end = next(i for i, l in enumerate(lines) if l.startswith('## 2. '))
    rows = []
    for heading, key, label in DATASETS:
        i = next(i for i in range(start, end) if lines[i].startswith(f'**{heading}** (n = '))
        n = int(re.search(r'n = ([\d,]+)', lines[i]).group(1).replace(',', ''))
        j = next(k for k in range(i + 1, end) if lines[k].startswith('|'))
        head = cells(lines[j])
        col = {c: head.index(c) for c in COLUMNS}
        seen = set()
        for line in lines[j + 2:]:
            if not line.startswith('|'):
                break
            r = cells(line)
            if r[0] in LEFT_OUT:
                continue
            if r[0] not in SYSTEMS:
                raise SystemExit(f'{heading}: unknown system {r[0]!r} (add it to SYSTEMS or LEFT_OUT)')
            sid, name, size_key, maker = SYSTEMS[r[0]]
            cell = re.fullmatch(r'([\d.]+) \[([\d.]+), ([\d.]+)\]', r[col['cell accuracy']])
            pct = lambda s: re.fullmatch(r'([\d.]+)%', s).group(1)
            rows.append(dict(dataset=key, dataset_label=label, n_tables=n, system=sid, name=name, maker=maker,
                             parameters=int(sizes[size_key]['parameters']), size_basis=sizes[size_key]['basis'],
                             grits_top=r[col['GriTS-Top']], grits_con=r[col['GriTS-Con']],
                             cell=cell.group(1), cell_lo=cell.group(2), cell_hi=cell.group(3),
                             exact_pct=pct(r[col['exact table']]), cols_exact_pct=pct(r[col['columns exact']])))
            seen.add(r[0])
        if missing := set(SYSTEMS) - seen:
            raise SystemExit(f'{heading}: no row for {sorted(missing)}')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
    print(f'{OUT}: {len(rows)} rows ({len(DATASETS)} datasets x {len(SYSTEMS)} systems) from {ANV / "benchmarks/pdf-input.md"}')


if __name__ == '__main__':
    main()
