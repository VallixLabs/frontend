import { useEffect, useRef, useState } from 'react';

import { CATALOGUE } from './index';
import type { Chart } from './core';
import type { Example } from './gallery/examples';

/**
 * The chart library's gallery (dev server only, /charts): every chart by name, with what it shows and one example
 * drawn from the grid benchmark. The previews in public/charts/<name>.png are screenshots of each card's `[data-chart]`
 * element on this page.
 */
const FROM: Record<string, string> = { 'valli results.html': 'from valli’s results.html', 'our site': 'on our site now', new: 'new' };

export default function Gallery() {
  const [list, setList] = useState<Example[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    document.title = 'Chart library | Vallix Labs';
    Promise.all([import('./gallery/examples'), import('./gallery/examples.json?raw'), import('../herodata').then((H) => H.loadHero())])
      .then(([X, raw, hero]) => setList(X.examples(JSON.parse(raw.default), hero)))
      .catch((e) => { console.error(e); setErr(String(e)); });
  }, []);
  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh', padding: 'clamp(20px, 4vw, 56px)' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(32px, 4vw, 52px)', fontWeight: 500, letterSpacing: '-0.03em' }}>Chart library</h1>
        <p style={{ maxWidth: '70ch', color: '#3e3c38', fontSize: 16.5, lineHeight: 1.55 }}>
          Every chart the benchmark pages can use, by name (src/site/charts). Each example is drawn from the grid benchmark. Seven come from the valli team’s
          results.html, three are on our site now, and six are new.
        </p>
        {err && <p style={{ color: '#a2553f' }}>Could not load the examples: {err}</p>}
        {!list && !err && <p style={{ color: '#6d6a64' }}>Loading…</p>}
        {list && CATALOGUE.map((c, i) => {
          const ex = list.find((e) => e.name === c.name);
          return ex ? <Card key={c.name} n={i + 1} info={c} ex={ex} /> : null;
        })}
      </div>
    </div>
  );
}

function Card({ n, info, ex }: { n: number; info: (typeof CATALOGUE)[number]; ex: Example }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    let chart: Chart<never> | null = ex.draw(ref.current);
    return () => { chart?.destroy(); chart = null; };
  }, [ex]);
  return (
    <section data-card={info.name} style={{ background: '#f8f7f4', border: '1px solid #dedbd4', margin: '28px 0', padding: '22px clamp(14px, 2.4vw, 28px) 26px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '6px 14px' }}>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#6d6a64' }}>{String(n).padStart(2, '0')}</span>
        <h2 style={{ margin: 0, fontSize: 24, fontWeight: 500, letterSpacing: '-0.015em' }}>{info.title}</h2>
        <code style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, background: '#ebeae5', padding: '2px 8px' }}>{info.name}</code>
        <span style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: info.from === 'new' ? '#2e5c36' : '#6d6a64' }}>{FROM[info.from]}</span>
      </div>
      <p style={{ margin: '8px 0 4px', fontSize: 15.5, color: '#3e3c38', maxWidth: '80ch' }}>{info.shows}</p>
      <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#6d6a64', maxWidth: '100ch', lineHeight: 1.5 }}>Example: {ex.data}</p>
      <div data-chart={info.name} ref={ref} style={{ padding: '6px 2px 2px' }} />
    </section>
  );
}
