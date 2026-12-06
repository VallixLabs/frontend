"""The example data of the chart gallery (src/site/charts/gallery/examples.json): slices of the data embedded in the
valli team's reference results page (VallixLabs/valli, benchmarks/raw/grid/results.html), copied as they are.

    python3 scripts/chart-examples.py ../valli/benchmarks/raw/grid/results.html

Only the gallery reads the file; the live pages read the CSVs in src/site/data/benchmarks/.
"""
import json, subprocess, sys
from pathlib import Path

src = Path(sys.argv[1])
line = next(l for l in src.read_text().split('\n') if l.startswith('<script>const DATA = '))
D = json.loads(line[len('<script>const DATA = '):].rstrip(';'))
commit = subprocess.run(['git', '-C', str(src.parent), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()

REAL = ['tabarena', 'scientific', 'business']
keys = [f'overall|all|in_context|{m}' for m in D['ms']] + ['overall|classification|in_context|32', 'overall|regression|in_context|32']
real_tables = [ds for b in REAL for t in ('classification', 'regression') for ds in D['tables'][b][t]]
clf32 = D['metrics']['overall|classification|in_context|32']
out = {
    'source': {'repo': 'VallixLabs/valli', 'commit': commit, 'file': 'benchmarks/raw/grid/results.html'},
    'ours': D['ours'][0], 'ms': D['ms'],
    'models': {r['model']: [r['name'], r['group']] for r in D['models']},
    'metrics': {k: D['metrics'][k] for k in keys},
    'ntab': {k: D['ntab'][k] for k in keys},
    'rel': {f'overall|32|{mo}': D['rel'][f'overall|32|{mo}'] for mo in clf32 if f'overall|32|{mo}' in D['rel']},
    'tables': {b: D['tables'][b] for b in REAL},
    'ranks': {k: v for k, v in D['ranks'].items() if k.endswith('|in_context') and k.split('|')[0] in real_tables},
    'per': {f'{ds}|32': D['per'][f'{ds}|32'] for b in REAL for ds in D['tables'][b]['classification'] if f'{ds}|32' in D['per']},
}
dst = Path(__file__).resolve().parent.parent / 'src/site/charts/gallery/examples.json'
dst.write_text(json.dumps(out, separators=(',', ':')))
print(f'{dst}: {dst.stat().st_size:,} bytes from {src} @ {commit}')
