import { useEffect, useRef, useState } from 'react';

import { SiteFooter, SiteHeader } from './Chrome';
import { usePageMeta } from './seo';
import type { BenchmarksView, Product } from './fx/benchmarks';

/**
 * "Benchmarks" (design: Benchmarks.dc.html). The heading holds the product switch, "Measurement for ( valli | Anvayah )";
 * each product has its own page tabs (valli: Leaderboard, Accuracy, Calibration; Anvayah: Leaderboard, Accuracy), drawn
 * here, whose pages fx/benchmarks.js draws from data/benchmarks/grid/ (benchdata.ts) and data/benchmarks/anvayah/
 * (anvayahdata.ts). A tab swaps its page in place, as do ← and →. The URL hash names the page: #accuracy for valli,
 * #anvayah/accuracy for Anvayah. The open tab is the page's heading: its text enlarges smoothly inside a slot sized for the
 * large text, so no tab moves. The tabs and the open page's selections stay pinned under the site header.
 */

const pad = 'clamp(16px, 4vw, 56px)';

const PRODS: { key: Product; name: string; pages: { key: string; label: string }[] }[] = [
  { key: 'valli', name: 'valli', pages: [{ key: 'leaderboard', label: 'Leaderboard' }, { key: 'accuracy', label: 'Accuracy' }, { key: 'calibration', label: 'Calibration' }] },
  { key: 'anvayah', name: 'Anvayah', pages: [{ key: 'leaderboard', label: 'Leaderboard' }, { key: 'accuracy', label: 'Accuracy' }] },
];

/** #accuracy → valli's Accuracy; #anvayah/accuracy → Anvayah's Accuracy; anything else → valli's Leaderboard */
function fromHash(): { prod: number; page: number } {
  const parts = decodeURIComponent(location.hash.slice(1)).split('/');
  let prod = PRODS.findIndex((p) => p.key === parts[0]), rest = parts[1];
  if (prod < 0) { prod = 0; rest = parts[0]; }
  return { prod, page: Math.max(0, PRODS[prod].pages.findIndex((p) => p.key === rest)) };
}
function writeHash(prod: number, page: number) {
  const P = PRODS[prod], pg = P.pages[page].key;
  const h = prod === 0 ? (page === 0 ? '' : '#' + pg) : '#' + P.key + (page === 0 ? '' : '/' + pg);
  try { history.replaceState(history.state, '', h || location.pathname + location.search); } catch { /* the hash is a convenience */ }
}

export default function Benchmarks() {
  usePageMeta('/benchmarks');
  const [at, setAt] = useState(fromHash);
  const atRef = useRef(at);
  const viewRef = useRef<BenchmarksView | null>(null);
  const benchRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  // Reading further down: open the new page at its top, at once. The pinned tabs stay where they are on screen (this
  // is the scroll at which they have just become pinned), so nothing moves but the content under them.
  const toTop = () => {
    const el = carRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY - 64;
    if (scrollY > top + 1) scrollTo({ top, behavior: 'instant' });
  };
  // Both use only refs and setAt, so the ones made on the first render serve the key handler too.
  const [go] = useState(() => (i: number) => {
    const { prod, page } = atRef.current;
    if (i < 0 || i >= PRODS[prod].pages.length || i === page) return;
    atRef.current = { prod, page: i };
    setAt(atRef.current);
    viewRef.current?.show(i);
    writeHash(prod, i);
    toTop();
  });
  const [setProd] = useState(() => (k: number) => {
    if (k === atRef.current.prod) return;
    const page = Math.min(atRef.current.page, PRODS[k].pages.length - 1);
    atRef.current = { prod: k, page };
    setAt(atRef.current);
    viewRef.current?.setProduct(PRODS[k].key, page);
    writeHash(k, page);
  });

  useEffect(() => {
    scrollTo(0, 0);
    let alive = true;
    const kills: (() => void)[] = [];
    // Earlier renderers (fx/benchmarks.v0.js, fx/benchmarks.v1.js, with data/benchmarks/v0/ and v1/) are kept as backups
    // and not loaded.
    import('./fx/benchmarks.js').then((B) => {
      if (!alive || !benchRef.current || !ctrlRef.current) return;
      const { prod, page } = atRef.current;
      viewRef.current = B.mountBenchmarks(benchRef.current, {
        product: PRODS[prod].key, page, ctrlHost: ctrlRef.current,
        valli: () => import('./benchdata').then((D) => D.loadBenchmarks()),
        anvayah: () => import('./anvayahdata').then((D) => D.loadAnvayah()),
      });
    }).catch((e) => console.error(e));
    import('./fx/vine-art.js').then((V) => { if (alive && footerRef.current) kills.push(V.footerVines(footerRef.current)); }).catch((e) => console.error(e));

    // ← and → change page, unless you are typing, working a control that uses arrow keys, or in a table that scrolls
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || t.getAttribute('role') === 'slider' || t.closest('.bx-tw, .dd-menu, [role="listbox"]'))) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(atRef.current.page + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(atRef.current.page - 1); }
    };
    addEventListener('keydown', onKey);
    return () => {
      alive = false;
      removeEventListener('keydown', onKey);
      viewRef.current?.destroy(); viewRef.current = null;
      kills.forEach((k) => k());
    };
  }, [go]);

  // keyboard focus follows the selected tab when it was on a tab
  useEffect(() => {
    const bar = tabsRef.current, tab = bar?.querySelectorAll<HTMLElement>('.bx-step')[at.page];
    if (bar && tab && document.activeElement && bar.contains(document.activeElement)) tab.focus({ preventScroll: true });
  }, [at]);

  const P = PRODS[at.prod];
  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh' }}>
      <SiteHeader page="benchmarks" />

      <section style={{ padding: `92px ${pad} 30px`, background: 'radial-gradient(120% 70% at 50% 0%, #dedcd7 0%, #ebeae5 45%, #f6f5f2 85%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 5vw, 68px)', lineHeight: 1.2, fontWeight: 500, letterSpacing: '-0.035em', textWrap: 'balance' }}>
            Measurement for{' '}
            <span className="bx-prod" role="tablist" aria-label="Product">
              {PRODS.map((d, k) => (
                <button key={d.key} type="button" role="tab" className={'bx-prod-b' + (k === at.prod ? ' on' : '')} aria-selected={k === at.prod}
                  onClick={() => setProd(k)}>{d.name}</button>
              ))}
            </span>
          </h1>
        </div>
      </section>

      <section id="benchmarks" aria-label="Benchmarks" style={{ padding: `18px ${pad} clamp(64px, 8vw, 110px)`, overflowX: 'clip' }}>
        <div ref={carRef} style={{ maxWidth: 1220, margin: '0 auto' }}>
          <div className="bx-head">
            <div ref={tabsRef} className="bx-steps" role="tablist" aria-label={`${P.name} benchmark pages`}>
              {P.pages.map((p, i) => (
                <button key={P.key + p.key} type="button" role="tab" className={'bx-step' + (i === at.page ? ' on' : '')} aria-selected={i === at.page}
                  tabIndex={i === at.page ? 0 : -1} onClick={() => go(i)}>
                  <span className="bx-ghost" aria-hidden="true">{p.label}</span>
                  <span className="bx-lbl">{p.label}</span>
                </button>
              ))}
            </div>
            <div ref={ctrlRef} />
          </div>
          <div ref={benchRef} style={{ minHeight: 400 }} />
        </div>
      </section>

      <SiteFooter page="benchmarks" footerRef={footerRef} />
    </div>
  );
}
