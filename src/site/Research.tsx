import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { SiteFooter, SiteHeader } from './Chrome';
import { usePageMeta } from './seo';
import posts from './data/blog/posts.json';

/**
 * "Research", ported from the Claude Design file `Research.dc.html`: the blog (each post opens at /blog/<slug>,
 * BlogPost.tsx), then the list of papers, oldest first. The benchmark has its own page, Benchmarks.tsx (design: Benchmarks.dc.html).
 */

const pad = 'clamp(16px, 4vw, 56px)';

type Paper = {
  year: number; title: string; authors: string; venue: string; href: string;
  /** The paper's architecture / method figure, cropped from the arXiv PDF (public/papers/<id>.png). */
  fig: string; figAlt: string;
};

// From the design's Research.dc.html; titles, authors and IDs checked against the arXiv API (27 Oct 2026).
const PAPERS: Paper[] = [
  { year: 2026, title: 'Gradient-Free Topology Adaptation for Power Flow Surrogates via In-Context Whitening', authors: 'Ayushi Jolotia, Parikshit Pareek', venue: 'arXiv preprint arXiv:2607.12241, 2026', href: 'https://arxiv.org/abs/2607.12241',
    fig: '/papers/2607.12241.png', figAlt: 'Fig. 2 of arXiv:2607.12241: In-Context Whitening, training once on the base topology and gradient-free inference on a new topology' },
  { year: 2026, title: 'Structural Disentanglement in Bilinear MLPs via Architectural Inductive Bias', authors: 'Ojasva Nema, Kaustubh Sharma, Aditya Chauhan, Parikshit Pareek', venue: 'arXiv preprint arXiv:2602.05635, 2026', href: 'https://arxiv.org/abs/2602.05635',
    fig: '/papers/2602.05635.png', figAlt: 'Fig. 1 of arXiv:2602.05635: unlearning dynamics for multiplicative (Bilinear, SwiGLU, GeGLU) and pointwise (ReLU, Tanh, Sigmoid) architectures' },
  { year: 2026, title: 'Mechanistic Evidence for Spectral Structures in Prior-Data Fitted Networks', authors: 'Kaustubh Sharma, Srijan Tiwari, Ojasva Nema, Parikshit Pareek', venue: 'arXiv preprint arXiv:2601.21731, 2026', href: 'https://arxiv.org/abs/2601.21731',
    fig: '/papers/2601.21731.png', figAlt: 'Fig. 2 of arXiv:2601.21731: the Filter Bank Decoder reading a frozen PFN to recover an explicit kernel' },
  { year: 2025, title: 'Decoupled-Value Attention for Prior-Data Fitted Networks: GP Inference for Physical Equations', authors: 'Kaustubh Sharma, Simardeep Singh, Parikshit Pareek', venue: 'arXiv preprint arXiv:2509.20950, 2025', href: 'https://arxiv.org/abs/2509.20950',
    fig: '/papers/2509.20950.png', figAlt: 'Table 1 of arXiv:2509.20950: vanilla, kernel-based and decoupled-value attention compared by query, key and value' },
];

export default function Research() {
  usePageMeta('/research');
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // a link to #blog (a post's "All posts") opens at the blog; anything else at the top
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    scrollTo({ top: target ? target.getBoundingClientRect().top + scrollY - 64 : 0, behavior: 'instant' });
    let alive = true;
    const kills: (() => void)[] = [];
    import('./fx/vine-art.js').then((V) => { if (alive && footerRef.current) kills.push(V.footerVines(footerRef.current)); }).catch((e) => console.error(e));
    return () => { alive = false; kills.forEach((k) => k()); };
  }, []);

  // oldest first
  const papers = [...PAPERS].sort((a, b) => b.year - a.year).reverse();

  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh' }}>
      <SiteHeader page="research" />

      <section style={{ padding: `84px ${pad} 28px`, background: 'radial-gradient(120% 70% at 50% 0%, #dedcd7 0%, #ebeae5 45%, #f6f5f2 85%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 5vw, 68px)', lineHeight: 1.04, fontWeight: 500, letterSpacing: '-0.035em' }}>Built on <span style={{ color: '#2e5c36' }}>research.</span></h1>
          <p style={{ margin: '14px 0 0', maxWidth: '56ch', fontSize: 'clamp(16px, 4.2vw, 18px)', lineHeight: 1.5, color: '#3e3c38', textWrap: 'balance' }}>Papers from our team and P² Lab, IIT Roorkee.</p>
        </div>
      </section>

      <section id="blog" style={{ padding: `36px ${pad} clamp(64px, 7vw, 96px)`, scrollMarginTop: 64 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ paddingBottom: 24, borderBottom: '1px solid #141414' }}>
            <h2 style={{ margin: 0, fontSize: 'clamp(30px, 3.4vw, 46px)', lineHeight: 1.05, fontWeight: 500, letterSpacing: '-0.03em' }}>Blog</h2>
          </div>
          {/* laid out like the papers above: the cover in the same frame, the title as the link */}
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {posts.map((p) => (
              <li key={p.slug} className="vx-paper-row" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 220px) minmax(0, 1fr)', gap: 28, alignItems: 'center', padding: '28px 0', borderBottom: '1px solid #e0ded8' }}>
                {/* the cover fills its frame (the papers' figures sit padded inside theirs) */}
                <Link to={`/blog/${p.slug}`} tabIndex={-1} aria-hidden="true" className="vx-blog-fig" style={{ position: 'relative', display: 'block', width: '100%', aspectRatio: '4 / 3', background: '#efeee9', border: '1px solid #dfddd7', overflow: 'hidden' }}>
                  {/* pre-sized copies, shown 1:1: the 4:3 centre at 1x/2x/3x; on phones (full width) the whole cover */}
                  <picture>
                    <source media="(max-width: 600px)" srcSet={p.cover.srcSet} sizes="calc(100vw - 32px)" />
                    <img src={p.cover.card.src} srcSet={p.cover.card.srcSet} alt="" loading="lazy" decoding="async" width={p.cover.card.width} height={p.cover.card.height} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  </picture>
                </Link>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <Link to={`/blog/${p.slug}`} className="vx-paper-title" style={{ fontSize: 20, lineHeight: 1.35, fontWeight: 600, letterSpacing: '-0.01em', textWrap: 'pretty' }}>{p.title}</Link>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: '#4c4a45' }}>{p.dek}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: '#6c6963', fontStyle: 'italic' }}>{p.topic} · {p.date} · {p.minutes} min read</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="papers" style={{ padding: `0 ${pad} clamp(96px, 11vw, 150px)`, scrollMarginTop: 64 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ paddingBottom: 24, borderBottom: '1px solid #141414' }}>
            <h2 style={{ margin: 0, fontSize: 'clamp(30px, 3.4vw, 46px)', lineHeight: 1.05, fontWeight: 500, letterSpacing: '-0.03em' }}>Papers</h2>
          </div>

          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {papers.map((p) => (
              <li key={p.href} className="vx-paper-row" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 220px) minmax(0, 1fr)', gap: 28, alignItems: 'center', padding: '28px 0', borderBottom: '1px solid #e0ded8' }}>
                {/* The whole figure, fitted (not cropped) so a wide architecture diagram stays readable. */}
                <a href={p.fig} target="_blank" rel="noopener" title="Open the full figure" className="vx-paper-fig" style={{ position: 'relative', display: 'block', width: '100%', aspectRatio: '4 / 3', background: '#fff', border: '1px solid #dfddd7', overflow: 'hidden' }}>
                  <img src={p.fig} alt={p.figAlt} loading="lazy" decoding="async" style={{ position: 'absolute', inset: 8, width: 'calc(100% - 16px)', height: 'calc(100% - 16px)', objectFit: 'contain' }} />
                </a>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <a href={p.href} target="_blank" rel="noopener" className="vx-paper-title" style={{ fontSize: 20, lineHeight: 1.35, fontWeight: 600, letterSpacing: '-0.01em', textWrap: 'pretty' }}>{p.title}</a>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: '#4c4a45' }}>{p.authors}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: '#6c6963', fontStyle: 'italic' }}>{p.venue}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <SiteFooter page="research" footerRef={footerRef} />
    </div>
  );
}
