// Build the website's blog posts (design: BlogInference.dc.html / BlogJungle.dc.html) from their ICLR 2027 Blogposts
// sources: the al-folio/distill post in _posts/, its .bib, images and interactive HTML files.
//
//   node scripts/blog-build.mjs <dir with the SWASTIC-7/2027 checkout> <dir with the kaustubh202/2027 checkout>
//
// Writes src/site/data/blog/posts.json (titles, dates, contents) and src/site/data/blog/<slug>.html (the article), and
// copies the assets to public/blog-assets/<slug>/ (light-mode images only, scaled to 1600 px wide; the HTML embeds as is).
// The text is the authors' own, unchanged; this only converts the markup:
//   - Markdown -> HTML (markdown-it); TeX between $$ -> SVG at build time (MathJax), display when alone in a paragraph
//   - <d-cite key="a,b"> -> numbered citations [1, 2] linking to a reference list built from the post's .bib
//   - {% include figure.liquid %} / <img> in a layout div -> <figure>; the dark-mode copies are dropped
//   - the posts' HTML tables -> the site's table style, their <caption> moved above them
//   - <iframe> embeds -> sandboxed iframes (scripts only), sized by the height the embed posts to its parent
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import MarkdownIt from 'markdown-it';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

const ROOT = new URL('..', import.meta.url).pathname;
const [infDir, jungleDir] = process.argv.slice(2, 4).map((d) => resolve(d));
if (!infDir || !jungleDir) throw new Error('usage: node scripts/blog-build.mjs <SWASTIC-7/2027 dir> <kaustubh202/2027 dir>');

// Site-side details from the design (Research.dc.html, Blog*.dc.html): kicker, summary for the list, cover, order.
const POSTS = [
  { slug: 'first-principles-tfm-inference', dir: infDir, repo: 'SWASTIC-7/2027', file: '2027-04-30-first-principles-tfm-inference', topic: 'Inference', cover: 'hurdles-cover.png',
    coverAlt: 'Illustration: a road of cars and buses shaped like tables of different sizes, waiting at traffic lights or moving.',
    dek: 'Whether a tabular foundation model is held back by compute, memory bandwidth or launch overhead depends on the shape of the table. We measure where each shape lands on one GPU, and which optimizations help in each case.',
    numberFigures: true },
  { slug: 'jungle-of-priors', dir: jungleDir, repo: 'kaustubh202/2027', file: '2027-04-30-jungle-of-priors', topic: 'Priors', cover: 'jungle-cover.png',
    coverAlt: 'Illustration: a dense jungle of vines hung with round medallions, each showing a small chart of a different prior.',
    dek: 'Tabular foundation models learn from synthetic tables made by prior generators. A walk through the generators behind today’s models, whether the choice of prior matters, and why a common language for priors is still missing.',
    numberFigures: false },
];
const DATE = 'December 2026';
// The design's covers (Research.dc.html blog/*.png), kept in public/blog-assets/covers/, scaled to 1600 px. Smaller
// copies are resampled from them here, so no page shows a cover shrunk by the browser (fine line art goes soft and dark):
//   <name>-card@{1,2,3}x.png  the Research list's 4:3 frame (220 x 165 CSS px, the centre of the cover) at each pixel ratio
//   <name>-{400,800,1200}.png  the whole cover at other widths (phones, the next-post card)
const COVERS = join(ROOT, 'public/blog-assets/covers');
const CARD = [220, 165], WIDTHS = [400, 800, 1200];
const VARIANTS = `
import sys
from PIL import Image
src, stem, cw, ch, widths = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), [int(x) for x in sys.argv[5].split(',')]
im = Image.open(src).convert('RGB')
for s in (1, 2, 3):
    W, H = cw * s, ch * s
    w = round(im.width * H / im.height)
    r = im.resize((w, H), Image.LANCZOS)
    x = (w - W) // 2
    r.crop((x, 0, x + W, H)).save(f'{stem}-card@{s}x.png', optimize=True)
for w in widths:
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{stem}-{w}.png', optimize=True)
`;
function coverVariants(file) {
  const stem = file.replace(/\.png$/, ''), base = '/blog-assets/covers/' + basename(stem);
  execFileSync('python3', ['-c', VARIANTS, file, stem, String(CARD[0]), String(CARD[1]), WIDTHS.join(',')], { stdio: 'pipe' });
  const [w] = imgSize(file);
  return {
    card: { src: `${base}-card@1x.png`, srcSet: [1, 2, 3].map((s) => `${base}-card@${s}x.png ${s}x`).join(', '), width: CARD[0], height: CARD[1] },
    srcSet: [...WIDTHS.map((x) => `${base}-${x}.png ${x}w`), `${base}.png ${w}w`].join(', '),
  };
}

/* ---------------- maths ---------------- */
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const mj = mathjax.document('', { InputJax: new TeX({ packages: AllPackages }), OutputJax: new SVG({ fontCache: 'none' }) });
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function texSvg(tex, display) {
  const svg = adaptor.innerHTML(mj.convert(tex, { display }));
  if (svg.includes('data-mml-node="merror"')) throw new Error('TeX error in: ' + tex);
  return svg.replace(/^<svg /, `<svg role="img" aria-label="${escAttr(tex.trim())}" `).replace(/ aria-hidden="true"/, '');
}

/* ---------------- BibTeX ---------------- */
function parseBib(text) {
  const out = {};
  const re = /@(\w+)\s*\{\s*([^,\s]+)\s*,/g;
  let m;
  while ((m = re.exec(text))) {
    let i = re.lastIndex, depth = 1;
    const start = i;
    while (i < text.length && depth > 0) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; i++; }
    const body = text.slice(start, i - 1), fields = {};
    const fr = /(\w+)\s*=\s*/g;
    let f;
    while ((f = fr.exec(body))) {
      let j = fr.lastIndex, val = '';
      if (body[j] === '{') { let d = 1, k = j + 1; while (k < body.length && d > 0) { if (body[k] === '{') d++; else if (body[k] === '}') d--; k++; } val = body.slice(j + 1, k - 1); j = k; }
      else if (body[j] === '"') { const k = body.indexOf('"', j + 1); val = body.slice(j + 1, k); j = k + 1; }
      else { const k = body.slice(j).search(/[,\n}]/); val = body.slice(j, k < 0 ? undefined : j + k).trim(); j += k < 0 ? body.length : k; }
      fields[f[1].toLowerCase()] = val;
      fr.lastIndex = j;
    }
    out[m[2]] = { type: m[1].toLowerCase(), ...fields };
    re.lastIndex = i;
  }
  return out;
}
const ACC = { '"': '̈', "'": '́', '`': '̀', '^': '̂', '~': '̃', '=': '̄', '.': '̇', u: '̆', v: '̌', H: '̋', c: '̧' };
function latex(s) {
  return s
    .replace(/\\([uvHc])\{([a-zA-Z])\}/g, (_, a, ch) => ch + ACC[a])
    .replace(/\\(["'`^~=.])\s*\{?\\?([a-zA-Z])\}?/g, (_, a, ch) => ch + ACC[a])
    .replace(/\\ss\b/g, 'ß').replace(/\\o\b/g, 'ø').replace(/\\O\b/g, 'Ø').replace(/\\aa\b/g, 'å').replace(/\\l\b/g, 'ł')
    .replace(/\\&/g, '&').replace(/\\%/g, '%').replace(/\\_/g, '_').replace(/\\textendash\b/g, '–')
    .replace(/``/g, '“').replace(/''/g, '”').replace(/---/g, '—').replace(/--/g, '–').replace(/~/g, ' ')
    .replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');
}
const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function names(author) {
  const list = latex(author).split(/\s+and\s+/).map((a) => {
    if (a === 'others') return 'et al.';
    const [last, first] = a.split(/\s*,\s*/);
    return first ? `${first} ${last}` : last;
  });
  if (list.length > 10) return list.slice(0, 10).join(', ') + ', et al.';
  return list.length < 3 ? list.join(' and ') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1);
}
function reference(e) {
  const title = escHtml(latex(e.title || ''));
  const url = e.url || (e.doi ? 'https://doi.org/' + e.doi.replace(/^https?:\/\/doi.org\//, '') : e.eprint ? 'https://arxiv.org/abs/' + e.eprint : '');
  const venue = latex(e.booktitle || e.journal || e.howpublished || e.publisher || e.note || '');
  const vol = e.journal && e.volume ? ` ${latex(e.volume)}${e.number ? `(${latex(e.number)})` : ''}` : '';
  return `${escHtml(names(e.author || ''))}${e.year ? ` (${latex(e.year)})` : ''}. `
    + (url ? `<a href="${escAttr(url)}" target="_blank" rel="noopener">${title}</a>` : title) + '.'
    + (venue ? ` <i>${escHtml(venue)}${vol}</i>.` : '');
}

/* ---------------- images ---------------- */
function imgSize(file) {
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  for (let i = 2; i < b.length;) {                       // JPEG: the first SOFn marker
    if (b[i] !== 0xff) { i++; continue; }
    const mk = b[i + 1], len = b.readUInt16BE(i + 2);
    if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  throw new Error('no image size: ' + file);
}
const RESIZE = `
import sys
from PIL import Image
src, dst, w = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src)
if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
im.save(dst, optimize=True, **({'quality': 88} if dst.lower().endswith(('.jpg', '.jpeg')) else {}))
`;
function copyImage(src, dst) {
  try { execFileSync('python3', ['-c', RESIZE, src, dst, '1600'], { stdio: 'pipe' }); }
  catch (e) { console.warn(`could not scale ${basename(src)} (${String(e.stderr || e).trim().split('\n').pop()}); copied as is`); copyFileSync(src, dst); }
  return imgSize(dst);
}

/* ---------------- one post ---------------- */
const md = new MarkdownIt({ html: true, linkify: false, typographer: false });
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-');
const textOf = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, ' x ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');

function frontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error('no front matter');
  const fm = m[1], get = (k) => { const r = fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm')); return r ? r[1].trim().replace(/^"(.*)"$/, '$1') : ''; };
  const toc = [...fm.matchAll(/^\s*-\s*name:\s*"?(.*?)"?\s*$/gm)].map((x) => x[1]).filter((n) => n !== 'Anonymous');
  return { title: get('title'), description: get('description'), bibliography: get('bibliography'), toc, body: src.slice(m[0].length) };
}

function build(post) {
  const src = readFileSync(join(post.dir, '_posts', post.file + '.md'), 'utf8');
  const fm = frontMatter(src);
  const bib = parseBib(readFileSync(join(post.dir, 'assets/bibliography', fm.bibliography), 'utf8'));
  const out = join(ROOT, 'public/blog-assets', post.slug), url = `/blog-assets/${post.slug}/`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const asset = (rel) => join(post.dir, rel.replace(/^\//, ''));
  let fig = 0;
  const figure = (rel, alt, caption) => {
    const name = basename(rel), [w, h] = copyImage(asset(rel), join(out, name));
    const n = post.numberFigures ? ++fig : 0;
    const cap = n ? `<b>Figure ${n}.</b> ${caption || ''}`.trim() : (caption || '');
    return `\n\n<figure class="bl-fig"${n ? ` id="fig-${n}"` : ''}><img src="${url}${name}" alt="${escAttr(alt || '')}" width="${w}" height="${h}" loading="lazy" decoding="async">`
      + (cap ? `<figcaption>${cap}</figcaption>` : '') + '</figure>\n\n';
  };

  let body = fm.body;
  // dark-mode copies: dropped (the site is light only)
  body = body.replace(/<div class="only-dark">[\s\S]*?<\/div>/g, '');
  // {% include figure.liquid path="…" caption="…" %} inside the light-mode div
  body = body.replace(/<div class="only-light">\s*\{%\s*include figure\.liquid([^%]*)%\}\s*<\/div>/g, (_, args) => {
    const path = args.match(/path="([^"]+)"/)[1], cap = (args.match(/caption="([^"]*)"/) || [])[1] || '';
    return figure(path, cap, escHtml(cap));
  });
  // <img> in a layout div, with an optional caption div after it
  body = body.replace(/<div class="l-body">\s*<img src="\{\{\s*'([^']+)'\s*\|\s*relative_url\s*\}\}"\s+alt="([^"]*)"[^>]*>\s*<\/div>(?:\s*<div class="caption">\s*([\s\S]*?)\s*<\/div>)?/g,
    (_, path, alt, cap) => figure(path, alt, cap ? cap.replace(/<strong>/g, '<b>').replace(/<\/strong>/g, '</b>').replace(/\s+/g, ' ') : ''));
  // interactive embeds
  body = body.replace(/<div class="l-page">\s*<iframe src="\{\{\s*'([^']+)'\s*\|\s*relative_url\s*\}\}"([^>]*)><\/iframe>\s*<\/div>/g, (_, path, attrs) => {
    const name = basename(path), h = parseInt((attrs.match(/height="(\d+)/) || [])[1] || '700', 10);
    copyFileSync(asset(path), join(out, name));
    const title = 'Interactive figure: ' + name.replace(/\.html$/, '').replace(/_/g, ' ');
    return `\n\n<figure class="bl-fig bl-embed"><iframe src="${url}${name}" title="${title}" height="${h}" loading="lazy" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe></figure>\n\n`;
  });
  // the posts' HTML tables: caption above, the site's table style, no inline styles
  body = body.replace(/<div id="tab:[^"]*"[^>]*>\s*<style>[\s\S]*?<\/style>\s*<div[^>]*>\s*(<table[\s\S]*?<\/table>)\s*<\/div>\s*<\/div>/g, (_, table) => {
    const cap = (table.match(/<caption>([\s\S]*?)<\/caption>/) || [])[1] || '';
    let t = table.replace(/<caption>[\s\S]*?<\/caption>/, '').replace(/<table id="[^"]*"/, '<table data-html')
      .replace(/<(th|td)([^>]*?)\s+style="[^"]*"/g, '<$1$2').replace(/<(t[hd])\s*\n\s*/g, '<$1 ').replace(/\s*\n\s*/g, ' ');
    const grouped = /rowspan=/.test(t), wide = (t.match(/<col /g) || []).length > 4;
    return `\n\n<p class="bl-tcap">${cap.replace(/<strong>/g, '<b>').replace(/<\/strong>/g, '</b>').replace(/\s+/g, ' ').trim()}</p>\n`
      + `<div class="bl-tw${grouped ? ' bl-grouped' : ''}${wide ? ' bl-wide' : ''}">${t}</div>\n\n`;
  });
  if (/\{%|\{\{|relative_url|class="only-|class="l-|<style/.test(body)) throw new Error(post.slug + ': unconverted Liquid or layout markup left');

  // maths: protect it from Markdown, then render
  const maths = [];
  // display: the formula is a paragraph of its own; otherwise inline
  body = body.replace(/\$\$([\s\S]+?)\$\$/g, (all, tex, off, whole) => {
    const display = /(^|\n[ \t]*\n)[ \t]*$/.test(whole.slice(Math.max(0, off - 200), off)) && /^[ \t]*(\n[ \t]*\n|\s*$)/.test(whole.slice(off + all.length, off + all.length + 200));
    maths.push({ tex, display });
    return display ? `\n\nMJXPH${maths.length - 1}END\n\n` : `MJXPH${maths.length - 1}END`;
  });

  let html = md.render(body);
  html = html.replace(/<p>MJXPH(\d+)END<\/p>/g, (_, i) => `<div class="bl-eq">${texSvg(maths[+i].tex, true)}</div>`)
    .replace(/MJXPH(\d+)END/g, (_, i) => `<span class="bl-m">${texSvg(maths[+i].tex, maths[+i].display)}</span>`);

  // headings: kramdown's {#id} or an id from the text
  const heads = [];
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, lv, inner) => {
    let id;
    inner = inner.replace(/\s*\{#([\w-]+)\}\s*$/, (_, x) => { id = x; return ''; });
    id ||= slugify(inner);
    if (lv === '2') heads.push({ id, text: inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') });
    return `<h${lv} id="${id}">${inner}</h${lv}>`;
  });
  // the contents: the post's toc, each name matched to its heading
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const toc = fm.toc.map((name) => {
    const h = heads.find((x) => norm(x.text) === norm(name));
    if (!h) throw new Error(`${post.slug}: no heading for toc entry "${name}"`);
    return { id: h.id, name };
  });

  // citations, numbered by first use, and the reference list
  const order = [];
  html = html.replace(/<d-cite key="([^"]+)"><\/d-cite>/g, (_, keys) => {
    const links = keys.split(',').map((k) => {
      k = k.trim();
      if (!bib[k]) throw new Error(`${post.slug}: no bib entry ${k}`);
      if (!order.includes(k)) order.push(k);
      return `<a href="#ref-${k}">${order.indexOf(k) + 1}</a>`;
    });
    return `<span class="bl-cite">[${links.join(', ')}]</span>`;
  });
  if (/<d-/.test(html)) throw new Error(post.slug + ': unconverted distill tag left');
  // Markdown tables: the site's wrapper; numeric columns right-aligned
  html = html.replace(/<table>[\s\S]*?<\/table>/g, (t) => {
    const rows = [...t.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1].trim()));
    const numCol = rows[0].map((_, j) => rows.slice(1).every((r) => /^[-+]?[\d.,]+%?$/.test(r[j] ?? '')));
    let j = 0;
    t = t.replace(/<tr>/g, () => { j = 0; return '<tr>'; }).replace(/<(t[hd])(\s[^>]*)?>/g, (m, tag) => (numCol[j++] ? `<${tag} class="num">` : `<${tag}>`));
    return `<div class="bl-tw">${t}</div>`;
  });
  html = html.replace(/<table data-html>/g, '<table>');
  html = html.replace(/<a href="(https?:[^"]+)">/g, '<a href="$1" target="_blank" rel="noopener">');
  if (order.length) html += `\n<div class="bl-refs"><h3>References</h3><ol>${order.map((k) => `<li id="ref-${k}">${reference(bib[k])}</li>`).join('')}</ol></div>\n`;

  const words = textOf(html.replace(/<div class="bl-refs">[\s\S]*$/, '')).split(/\s+/).filter(Boolean).length;
  writeFileSync(join(ROOT, 'src/site/data/blog', post.slug + '.html'), html);
  const [cw, ch] = imgSize(join(COVERS, post.cover));
  const cover = { src: '/blog-assets/covers/' + post.cover, alt: post.coverAlt, width: cw, height: ch, ...coverVariants(join(COVERS, post.cover)) };
  console.log(`${post.slug}: ${words} words, ${toc.length} sections, ${maths.length} formulas, ${order.length} references, ${fig} numbered figures`);
  return { slug: post.slug, title: fm.title, description: fm.description, dek: post.dek, topic: post.topic, date: DATE, minutes: Math.max(1, Math.round(words / 230)), toc, cover,
    source: { repo: post.repo, commit: execFileSync('git', ['-C', post.dir, 'rev-parse', '--short', 'HEAD']).toString().trim(), file: `_posts/${post.file}.md` } };
}

mkdirSync(join(ROOT, 'src/site/data/blog'), { recursive: true });
const meta = POSTS.map(build);
writeFileSync(join(ROOT, 'src/site/data/blog/posts.json'), JSON.stringify(meta, null, 2) + '\n');
