import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { SiteFooter, SiteHeader } from './Chrome';
import { usePageMeta } from './seo';
import posts from './data/blog/posts.json';

/**
 * A blog post (design: BlogInference.dc.html / BlogJungle.dc.html) at /blog/<slug>. The article is the HTML that
 * scripts/blog-build.mjs made from the post's ICLR 2027 Blogposts source (data/blog/<slug>.html, loaded on demand);
 * titles, contents and covers are in data/blog/posts.json. A thin bar under the header shows how far you have read,
 * the contents mark the section being read, and the interactive figures size themselves to their content.
 */

export type Post = (typeof posts)[number];
export const POSTS: Post[] = posts;

const ARTICLES = import.meta.glob<string>('./data/blog/*.html', { query: '?raw', import: 'default' });

const back = <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M14 8H3M7 4L3 8l4 4" /></svg>;

export default function BlogPost() {
  const { slug = '' } = useParams();
  const i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) return <Navigate to="/research#blog" replace />;
  return <PostPage key={slug} post={POSTS[i]} next={POSTS[(i + 1) % POSTS.length]} />;
}

function PostPage({ post, next }: { post: Post; next: Post }) {
  usePageMeta(`/blog/${post.slug}` as Parameters<typeof usePageMeta>[0]);
  const [html, setHtml] = useState<string | null>(null);
  const progRef = useRef<HTMLDivElement>(null);
  const tocRef = useRef<HTMLOListElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let alive = true;
    const kills: (() => void)[] = [];
    const load = ARTICLES[`./data/blog/${post.slug}.html`];
    if (load) load().then((h) => { if (alive) setHtml(h); }).catch((e) => console.error(e));
    import('./fx/vine-art.js').then((V) => { if (alive && footerRef.current) kills.push(V.footerVines(footerRef.current)); }).catch((e) => console.error(e));
    return () => { alive = false; kills.forEach((k) => k()); };
  }, [post.slug]);

  useEffect(() => {
    if (html === null) return;
    // open at the top, or at the section the link names once the article is in place
    const id = decodeURIComponent(location.hash.slice(1)), target = id && document.getElementById(id);
    scrollTo({ top: target ? target.getBoundingClientRect().top + scrollY - 88 : 0, behavior: 'instant' });
    const art = artRef.current, toc = tocRef.current, bar = progRef.current;
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // reading progress across the article only
    const onScroll = () => {
      if (!art || !bar) return;
      const r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6, done = Math.min(1, Math.max(0, (64 - r.top) / Math.max(1, total)));
      bar.style.transform = `scaleX(${done.toFixed(4)})`;
    };
    // contents: mark the section being read
    const heads = art ? [...art.querySelectorAll<HTMLElement>('.bl-body h2[id]')] : [], links = toc ? [...toc.querySelectorAll<HTMLAnchorElement>('a[data-sec]')] : [];
    let raf = 0;
    const mark = () => {
      let cur = heads.length ? heads[0].id : null;
      for (const h of heads) if (h.getBoundingClientRect().top < 140) cur = h.id;
      for (const a of links) a.classList.toggle('on', a.dataset.sec === cur);
    };
    const onSpy = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); };
    // in-page links (contents, citations, back to top): a smooth jump that leaves room for the fixed header
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!a) return;
      const to = decodeURIComponent(a.getAttribute('href')!.slice(1)), el = to === 'top' ? document.body : document.getElementById(to);
      if (!el) return;
      e.preventDefault();
      scrollTo({ top: to === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - 88, behavior: still() ? 'instant' : 'smooth' });
      if (to !== 'top') history.replaceState(history.state, '', '#' + to);
      const det = a.closest('details');
      if (det) det.open = false;
    };
    // the interactive figures run sandboxed (no access to this page) and post their height; size each to it
    const onMessage = (e: MessageEvent) => {
      const h = e.data && typeof e.data === 'object' ? (e.data as { figureHeight?: unknown }).figureHeight : undefined;
      if (typeof h !== 'number' || !isFinite(h)) return;
      for (const f of art ? art.querySelectorAll('iframe') : []) if (f.contentWindow === e.source) f.style.height = Math.min(3000, Math.max(200, Math.ceil(h))) + 'px';
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('scroll', onSpy, { passive: true });
    addEventListener('message', onMessage);
    document.addEventListener('click', onClick);
    onScroll(); mark();
    return () => {
      removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); removeEventListener('scroll', onSpy);
      removeEventListener('message', onMessage); document.removeEventListener('click', onClick); cancelAnimationFrame(raf);
    };
  }, [html]);

  const contents = (cls?: string, ref?: React.Ref<HTMLOListElement>) => (
    <ol ref={ref} className={cls}>{post.toc.map((t) => <li key={t.id}><a href={'#' + t.id} data-sec={t.id}>{t.name}</a></li>)}</ol>
  );

  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: '#141414', background: '#f6f5f2', minHeight: '100vh' }}>
      <SiteHeader page="research" />
      <div className="bl-progress" ref={progRef} aria-hidden="true" />

      <article>
        <section className="bl-hero" id="top">
          <div className="bl-wrap">
            <Link className="bl-back" to="/research#blog">{back}Research</Link>
            <div className="bl-kicker">Blog · {post.topic}</div>
            <h1 className="bl-title">{post.title}</h1>
            <div className="bl-meta"><b>Vallix Labs</b><i /><span>{post.date}</span><i /><span>{post.minutes} min read</span></div>
          </div>
          <figure className="bl-cover"><img src={post.cover.src} srcSet={post.cover.srcSet} sizes="(max-width: 1060px) 100vw, 1060px" alt={post.cover.alt} width={post.cover.width} height={post.cover.height} /></figure>
        </section>

        <section className="bl-main">
          <div className="bl-grid">
            <nav className="bl-toc" aria-label="Contents">
              <div className="bl-toc-lab">Contents</div>
              {contents(undefined, tocRef)}
            </nav>
            <div className="bl-article" ref={artRef}>
              <details className="bl-toc-m"><summary>Contents</summary>{contents()}</details>
              {html === null
                ? <p style={{ color: '#6d6a64' }}>Loading the post…</p>
                : <div className="bl-body" dangerouslySetInnerHTML={{ __html: html }} />}
            </div>
          </div>
          <div className="bl-end">
            <div />
            <div>
              <Link className="bl-next" to={`/blog/${next.slug}`}>
                <img src={next.cover.src} srcSet={next.cover.srcSet} sizes="(max-width: 560px) calc(100vw - 66px), 200px" alt="" loading="lazy" width={next.cover.width} height={next.cover.height} />
                <div><div className="bl-next-lab">Next post</div><div className="bl-next-t">{next.title}</div></div>
              </Link>
              <div className="bl-end-in">
                <Link className="bl-all" to="/research#blog">{back}All posts</Link>
                <a className="bl-top" href="#top">Back to top ↑</a>
              </div>
            </div>
          </div>
        </section>
      </article>

      <SiteFooter page="research" footerRef={footerRef} />
    </div>
  );
}
