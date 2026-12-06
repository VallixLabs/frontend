"""Per-table places for the Benchmarks page's "Per table" slide: src/site/data/benchmarks/grid/per_table_ranks.csv.

The valli team's CSVs carry per-table metric means (per_table.csv) but not per-table places. Their reference page
(VallixLabs/valli, benchmarks/raw/grid/results.html) embeds them: for each table × labelled rows × field, the average
rank of every compared model over the splits they all scored (ranked by log loss or CRPS), and the place by it. They
were computed from unrounded per-split scores; scores_per_split.csv.gz is rounded, so tied scores there cannot
reproduce them. This script copies them out of results.html unchanged, one row per table × m × field × model.

    python3 scripts/per-table-ranks.py ../valli/benchmarks/raw/grid/results.html
"""
import csv, json, sys
from pathlib import Path

src = Path(sys.argv[1])
line = next(l for l in src.read_text().split('\n') if l.startswith('<script>const DATA = '))
D = json.loads(line[len('<script>const DATA = '):].rstrip(';'))
dst = Path(__file__).resolve().parent.parent / 'src/site/data/benchmarks/grid/per_table_ranks.csv'
n = 0
with dst.open('w', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['dataset', 'm', 'field', 'units', 'model', 'avg_rank', 'place'])
    for key in sorted(D['ranks'], key=lambda k: (k.split('|')[0], int(k.split('|')[1]), k.split('|')[2])):
        ds, m, field = key.split('|')
        r = D['ranks'][key]
        for model, (avg, place) in sorted(r['r'].items(), key=lambda x: (x[1][1], x[0])):
            w.writerow([ds, m, field, r['units'], model, avg, place]); n += 1
print(f'{dst}: {n:,} rows from {src}')
