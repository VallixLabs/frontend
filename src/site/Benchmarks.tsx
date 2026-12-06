import { Fragment, useEffect, useRef, useState } from 'react';

import { SiteFooter, SiteHeader } from './Chrome';
import { usePageMeta } from './seo';
import type { BenchmarksView } from './fx/benchmarks';

/**
 * "Benchmarks": a row of tabs over the benchmark (the valli team's results.html, page by page: fx/benchmarks.js, from
 * the team's files in data/benchmarks/grid/, read by benchdata.ts). A tab swaps its slide in place, as do ← and →; the
 * URL hash names the slide (#leaderboard, #accuracy, #calibration, #pertable), so a link can open one. The open tab is
 * the page's heading: its text enlarges smoothly inside a slot sized for the large text, so no tab moves. The tabs and
 * the open slide's dropdowns stay pinned under the site header while the rest scrolls.
 */

const pad = 'clamp(16px, 4vw, 56px)';

const PAGES = [
  { key: 'leaderboard', label: 'Leaderboard' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'calibration', label: 'Calibration' },
  { key: 'pertable', label: 'Per table' },
];

export default function Benchmarks() {
  usePageMeta('/benchmarks');
  const [page, setPage] = useState(() => Math.max(0, PAGES.findIndex((p) => '#' + p.key === location.hash)));
  const pageRef = useRef(page);
  const viewRef = useRef<BenchmarksView | null>(null);
  const benchRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  // Uses only refs and setPage, so the one made on the first render serves the key handler too.
  const [go] = useState(() => (i: number) => {
    if (i < 0 || i >= PAGES.length || i === pageRef.current) return;
    pageRef.current = i;
    setPage(i);
    viewRef.current?.show(i);
    try { history.replaceState(history.state, '', '#' + PAGES[i].key); } catch { /* the hash is a convenience */ }
    // Reading further down: open the new slide at its top, at once. The pinned tabs stay where they are on screen
    // (this is the scroll at which they have just become pinned), so nothing moves but the content under them.
    const el = carRef.current;
    if (el) {
      const top = el.getBoundingClientRect().top + scrollY - 64;
      if (scrollY > top + 1) scrollTo({ top, behavior: 'instant' });
    }
  });

  useEffect(() => {
    scrollTo(0, 0);
    let alive = true;
    const kills: (() => void)[] = [];
    // Previous benchmark (valli @ 9c677da, before valli 1.0), kept as a backup: it read data/benchmarks.json (built by
    // scripts/export_benchmarks.py; its source files are now in data/benchmarks/v0/) and drew it with the old
    // renderer, fx/benchmarks.v0.js, as one long section (no slides).
    // Promise.all([import('./fx/benchmarks.v0.js'), import('./data/benchmarks.json')]).then(([B, data]) => {
    //   if (!alive || !benchRef.current) return;
    //   const kill = B.mountBenchmarks(benchRef.current, data.default);
    //   if (kill) kills.push(kill);
    // }).catch((e) => console.error(e));
    // valli 1.0's first published benchmark (valli @ 300e323), kept as a backup the same way: data/benchmarks/v1/ read
    // by benchdata.v1.ts, drawn by fx/benchmarks.v1.js as four slides (Leaderboard, Every setting, Loss, Choices).
    // Promise.all([import('./fx/benchmarks.v1.js'), import('./benchdata.v1').then((D) => D.loadBenchmarks())]).then(([B, data]) => {
    //   if (!alive || !benchRef.current) return;
    //   viewRef.current = B.mountBenchmarks(benchRef.current, data, { page: pageRef.current });
    // }).catch((e) => console.error(e));
    Promise.all([import('./fx/benchmarks.js'), import('./benchdata').then((D) => D.loadBenchmarks())]).then(([B, data]) => {
      if (!alive || !benchRef.current) return;
      viewRef.current = B.mountBenchmarks(benchRef.current, data, { page: pageRef.current, bar: barRef.current ?? undefined });
    }).catch((e) => console.error(e));
    import('./fx/vine-art.js').then((V) => { if (alive && footerRef.current) kills.push(V.footerVines(footerRef.current)); }).catch((e) => console.error(e));

    // ← and → change slide, unless you are typing, working a control that uses arrow keys, or in a table that scrolls
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || t.getAttribute('role') === 'slider' || t.closest('.vxc-tw, [role="listbox"]'))) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(pageRef.current + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(pageRef.current - 1); }
    };
    addEventListener('keydown', onKey);
    return () => {
      alive = false;
      removeEventListener('keydown', onKey);
      viewRef.current?.destroy(); viewRef.current = null;
      kills.forEach((k) => k());
    };
  }, [go]);

  // The selected tab: keyboard focus follows it when it was on a tab, and on phones, where the row scrolls, it is
  // brought into view.
  useEffect(() => {
    const bar = tabsRef.current, tab = bar?.querySelectorAll<HTMLElement>('.bx-step')[page];
    if (!bar || !tab) return;
    if (document.activeElement && bar.contains(document.activeElement)) tab.focus({ preventScroll: true });
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [page]);

  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh' }}>
      <SiteHeader page="benchmarks" />

      <section style={{ padding: `84px ${pad} 22px`, background: 'radial-gradient(120% 70% at 50% 0%, #dedcd7 0%, #ebeae5 45%, #f6f5f2 85%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 5vw, 68px)', lineHeight: 1.04, fontWeight: 500, letterSpacing: '-0.035em' }}>Measured in <span style={{ color: '#2e5c36' }}>the open.</span></h1>
          <p style={{ margin: '14px 0 0', maxWidth: '56ch', fontSize: 'clamp(16px, 4.2vw, 18px)', lineHeight: 1.5, color: '#3e3c38', textWrap: 'balance' }}>This is where we stand</p>
        </div>
      </section>

      <section id="benchmarks" aria-roledescription="carousel" aria-label="Benchmarks" style={{ padding: `8px ${pad} clamp(64px, 8vw, 110px)` }}>
        <div ref={carRef} style={{ maxWidth: 1300, margin: '0 auto' }}>
          <div className="bx-sticky">
            <div ref={tabsRef} className="bx-steps" role="tablist" aria-label="Benchmark pages">
              {PAGES.map((p, i) => (
                <Fragment key={p.key}>
                  {i > 0 && <span className="bx-sep" aria-hidden="true" />}
                  <button type="button" role="tab" className={'bx-step' + (i === page ? ' on' : '')} aria-selected={i === page} aria-controls="benchmarks"
                    tabIndex={i === page ? 0 : -1} onClick={() => go(i)}>
                    <span className="bx-lbl">{p.label}</span>
                    <span className="bx-sz" aria-hidden="true">{p.label}</span>
                  </button>
                </Fragment>
              ))}
            </div>
            <div ref={barRef} />
          </div>
          <div ref={benchRef} style={{ minHeight: 400 }} />
        </div>
      </section>

      <SiteFooter page="benchmarks" footerRef={footerRef} />
    </div>
  );
}
