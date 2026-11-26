// Login panel illustration, played as a loop. Every cycle starts from a blank page:
//   1 drawing   the engraved tree on the data table draws itself line by line (hero-art.js); creepers grow (vine-art.js)
//   2 canopy    pastel-green leaves grow branch by branch, inner first, until the crown is full
//   3 Tvarita   the tree turns to glass; green veins fill from the roots, up the trunk and out
//               through the branches, then carry pulses of flow
//   4 restart   the glass clears, the whole picture fades out, and the drawing begins again
// Returns a controller { playing, play(), pause(), toggle(), seek(t), destroy() }. Under reduced motion it holds the
// finished drawing and does not loop.
import { drawHero } from './hero-art.js';
import { growVine } from './vine-art.js';

const NS = 'http://www.w3.org/2000/svg';
const GREEN = '#2e5c36', LEAF = '#e3ead9', LEAF_IN = '#d3e0c3', FLOW = '#7fd483';
const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const backOut = x => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// one cycle, in seconds from the blank page. The line drawing itself runs 0 to ~6.2 s (hero-art.js timings).
const T = { grow0: 7.6, growSpan: 3.4, growDur: 0.7, xIn0: 13.4, xIn1: 14.6, vein0: 14.2, vein1: 16.8, xOut0: 21.4, xOut1: 22.6, fade0: 22.9, fade1: 23.9, loop: 24.9 };
const CREEP_AT = [3.4, 3.85, 4.3], CREEP_DUR = 2.6; // creepers start growing while the drawing finishes

export function drawLoginArt(host, opt = {}) {
  const paper = opt.paper || '#efeee9';
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = drawHero(host, { paper, autoplay: true, seed: opt.seed || 41 });
  const { svg, tubes, layers } = hero;
  svg.setAttribute('viewBox', opt.viewBox || '250 34 700 480');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.overflow = 'hidden';
  let s = 977; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const mk = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const f = n => n.toFixed(1);

  // The moving parts (leaves, veins) live in their own overlay SVGs, each on its own compositor layer, so a
  // moving frame repaints only them and not the thousands of engraved lines underneath. That keeps it smooth.
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const vb = svg.getAttribute('viewBox');
  const overlay = () => { const o = mk('svg', { viewBox: vb, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' }, host); o.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;will-change:transform,opacity'; return o; };
  const leafSvg = overlay(), veinSvg = overlay();
  veinSvg.style.opacity = '0';

  const style = mk('style', {}, veinSvg);
  style.textContent = '@keyframes vxflow{to{stroke-dashoffset:-30}}.vx-flow{animation:vxflow 1.8s linear infinite}.vx-flow.vx-rev{animation-direction:reverse}.vx-paused .vx-flow{animation-play-state:paused}';

  // the cells the roots reach: your rows, read by the model
  svg.querySelectorAll('path[fill="#dfddd6"]').forEach(p => p.setAttribute('fill', '#d9e4cc'));

  // ---------- canopy: leaves along the outer branches, hidden until the loop grows them ----------
  const leafG = mk('g', {}, leafSvg);
  const leaves = [];
  const CX = 600, CY = 280;
  // where leaves already are (12-unit buckets), so the gap filler below can find bare stretches
  const CELL = 12, placed = new Map(), hk = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
  const remember = p => { const k = hk(p[0], p[1]); let a = placed.get(k); if (!a) placed.set(k, a = []); a.push(p); };
  const crowded = (p, r) => {
    const cx = Math.floor(p[0] / CELL), cy = Math.floor(p[1] / CELL), n = Math.ceil(r / CELL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = placed.get((cx + i) * 4096 + cy + j); if (a) for (const q of a) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < r) return true; }
    return false;
  };
  const addLeaf = (p, ang, size, side, inner) => {
    remember(p);
    let ax = Math.cos(ang), ay = Math.sin(ang) + 0.3; const al = Math.hypot(ax, ay); ax /= al; ay /= al;
    const bx = -ay, by = ax, pet = size * 0.32, fore = 0.68 + rnd() * 0.3;
    const P = (u, v) => [p[0] + ax * (pet + u * size) + bx * v * size * fore, p[1] + ay * (pet + u * size) + by * v * size * fore];
    const pt = q => f(q[0]) + ' ' + f(q[1]);
    const d = 'M' + pt(P(0, 0)) + 'C' + pt(P(-0.18, 0.28)) + ' ' + pt(P(0.08, 0.62)) + ' ' + pt(P(0.38, 0.56)) + 'C' + pt(P(0.66, 0.5)) + ' ' + pt(P(0.86, 0.22)) + ' ' + pt(P(1.08, 0.02))
      + 'C' + pt(P(0.86, -0.2)) + ' ' + pt(P(0.66, -0.5)) + ' ' + pt(P(0.38, -0.56)) + 'C' + pt(P(0.08, -0.62)) + ' ' + pt(P(-0.18, -0.28)) + ' ' + pt(P(0, 0)) + 'Z';
    let vd = 'M' + pt(p) + 'L' + pt(P(0, 0)) + 'M' + pt(P(0.02, 0)) + 'L' + pt(P(0.96, 0.02));
    [[0.18, 0.4], [0.4, 0.42], [0.62, 0.3]].forEach(([u, v]) => { vd += 'M' + pt(P(u, 0)) + 'L' + pt(P(u + 0.16, v)) + 'M' + pt(P(u, 0)) + 'L' + pt(P(u + 0.16, -v)); });
    const g = mk('g', {}, leafG);
    mk('path', { d, fill: inner ? LEAF_IN : LEAF, stroke: GREEN, 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, g);
    mk('path', { d: vd, fill: 'none', stroke: GREEN, 'stroke-width': 0.5, 'stroke-linecap': 'round', opacity: 0.85 }, g);
    g.style.transformBox = 'view-box'; g.style.transformOrigin = f(p[0]) + 'px ' + f(p[1]) + 'px'; g.style.visibility = 'hidden';
    const u = clamp01(Math.hypot(p[0] - CX, (p[1] - CY) * 1.3) / 260);
    leaves.push({ g, gs: T.grow0 + T.growSpan * clamp01(u + rr(-0.08, 0.08)), key: '' });
  };
  const branches = tubes.filter(t => t.kind === 'branch' && t.depth >= 2).sort((a, b) => a.depth - b.depth);
  for (const t of branches) {
    const m = t.mid, n = m.length, from = Math.floor(n * (t.depth >= 3 ? 0.12 : 0.45));
    let acc = 0, side = rnd() < 0.5 ? 1 : -1;
    const spacing = t.depth >= 4 ? 5.5 : 6.5, sz = t.depth >= 4 ? [8, 12] : [9, 14];
    for (let i = from + 1; i < n; i++) {
      acc += Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]);
      if (acc < spacing) continue; acc = 0; side = -side;
      const a = m[Math.min(n - 1, i + 1)], b = m[i - 1], tang = Math.atan2(a[1] - b[1], a[0] - b[0]);
      addLeaf(m[i], tang + side * rr(0.55, 1.15), rr(sz[0], sz[1]), side, t.depth <= 2 || rnd() < 0.25);
    }
    if (t.depth >= 3) { // a small fan at the tip
      const a = m[n - 1], b = m[Math.max(0, n - 3)], tang = Math.atan2(a[1] - b[1], a[0] - b[0]);
      [-0.55, 0, 0.55].forEach(k => addLeaf(a, tang + k + rr(-0.15, 0.15), rr(sz[0], sz[1]), k < 0 ? -1 : 1, false));
    }
  }
  // fill the gaps: wherever a branch runs through the crown with no leaf near it, add a small cluster
  const spots = [];
  for (const t of tubes) {
    if (t.kind !== 'branch' || t.depth < 1) continue;
    const m = t.mid;
    for (let i = 2; i < m.length - 1; i += 2) spots.push({ p: m[i], ang: Math.atan2(m[i + 1][1] - m[i - 1][1], m[i + 1][0] - m[i - 1][0]) });
  }
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  for (const c of spots) {
    const [x, y] = c.p;
    if (y > 292 || (Math.abs(x - CX) < 34 && y > 236) || crowded(c.p, 12)) continue; // keep the trunk and crotch bare
    [-1, 1, rnd() < 0.5 ? -1 : 1].forEach((side, k) => addLeaf(c.p, c.ang + side * rr(0.5, 1.3) + (k === 2 ? 0.45 * side : 0), rr(9, 14), side, rnd() < 0.5));
  }

  // ---------- Tvarita: veins through roots, trunk and branches, with pulses of flow ----------
  const veinG = mk('g', {}, veinSvg), flowG = mk('g', {}, veinG);
  flowG.style.display = 'none';
  const veins = [];
  // pulses ride the main channels only (roots, trunk, the big limbs); fine twigs carry the vein alone
  const addVein = (pts, w, a, b, rev, pulse) => {
    const d = 'M' + pts.map(q => f(q[0]) + ' ' + f(q[1])).join('L');
    const base = mk('path', { d, fill: 'none', stroke: GREEN, 'stroke-width': f(w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': rev ? -1 : 1 });
    veinG.insertBefore(base, flowG);
    let flow = null;
    if (pulse) {
      flow = mk('path', { d, fill: 'none', stroke: FLOW, 'stroke-width': f(Math.max(1, w * 0.62)), 'stroke-linecap': 'round', 'stroke-dasharray': '9 21', class: 'vx-flow' + (rev ? ' vx-rev' : ''), opacity: 0 }, flowG);
      flow.style.animationDelay = (-rnd() * 1.8).toFixed(2) + 's';
    }
    veins.push({ base, flow, a, b, rev, p: -1 });
  };
  const offset = (t, k) => t.mid.map((q, i) => {
    const a = t.mid[Math.min(t.mid.length - 1, i + 1)], b = t.mid[Math.max(0, i - 1)];
    let tx = a[0] - b[0], ty = a[1] - b[1]; const l = Math.hypot(tx, ty) || 1;
    return [q[0] - ty / l * k * t.R[i], q[1] + tx / l * k * t.R[i]];
  });
  for (const t of tubes) {
    if (t.kind === 'root') { const j = rr(0, 0.08); addVein(t.mid, Math.min(3.2, Math.max(1, t.R[0] * 0.1)), j, 0.3 + j, true, t.depth === 0); }
    else if (t.kind === 'trunk') [-0.5, -0.18, 0.16, 0.48].forEach((k, i) => addVein(offset(t, k), 2.4, 0.24 + i * 0.02, 0.46 + i * 0.02, false, true));
    else if (t.kind === 'branch') { const a = 0.42 + t.depth * 0.1 + rr(0, 0.04); addVein(t.mid, Math.min(3.4, Math.max(0.8, t.R[0] * 0.3)), a, a + 0.18, false, t.depth <= 2); }
  }

  // ---------- creepers: one twining up the trunk, two draped from the crown ----------
  const creepG = mk('g', {}, svg);
  const cBase = { twine: false, curlProb: 0.55, tendrilProb: 0.55 };
  const creepers = [
    { d: 'M586 470C566 450 570 428 596 414C622 400 628 378 606 360C584 342 580 322 600 306C616 294 622 284 614 270', o: { seed: 11, w0: 4.8, w1: 2.2, leafSize: [12, 18], leafEvery: [18, 26] } },
    { d: 'M452 214C446 246 456 270 448 300C442 326 450 350 444 372', o: { seed: 23, w0: 3.6, w1: 1.6, leafSize: [10, 15], leafEvery: [18, 26] } },
    { d: 'M760 206C768 236 758 262 766 290C772 316 762 338 768 360', o: { seed: 37, w0: 3.6, w1: 1.6, leafSize: [10, 15], leafEvery: [18, 26] } },
  ].map(c => growVine(creepG, c.d, { ...cBase, ...c.o }));

  const ghostLayers = [layers.back, layers.trunk, layers.front, layers.crown, layers.vines];

  // ---------- one frame of the loop ----------
  let lastX = -1, lastF = -1;
  const reset = tau => tau >= T.fade1; // after the fade-out, everything goes back to blank, out of sight
  const apply = tau => {
    for (const L of leaves) {
      const sc = reset(tau) || tau < L.gs ? 0 : tau < L.gs + T.growDur ? backOut((tau - L.gs) / T.growDur) : 1;
      const key = sc <= 0.002 ? '0' : sc.toFixed(3);
      if (key === L.key) continue;
      L.key = key;
      if (key === '0') { L.g.style.visibility = 'hidden'; continue; }
      L.g.style.visibility = 'visible';
      L.g.style.transform = 'scale(' + key + ')';
    }
    // creepers stay out of sight from the fade-out until they regrow, so their curls retract unseen
    const cv = reset(tau) || tau < CREEP_AT[0] ? 'hidden' : 'visible';
    if (creepG.style.visibility !== cv) creepG.style.visibility = cv;
    creepers.forEach((v, i) => {
      const len = reset(tau) ? 0 : v.L * ease(clamp01((tau - CREEP_AT[i]) / CREEP_DUR));
      if (Math.abs(len - v.len) > 0.3 || (len === 0 && v.len !== 0) || (len === v.L && v.len !== v.L)) v.setLen(len);
    });
    const F = tau < T.fade0 ? 1 : 1 - ease(clamp01((tau - T.fade0) / (T.fade1 - T.fade0)));
    if (Math.abs(F - lastF) > 0.001) { lastF = F; host.style.opacity = F.toFixed(3); }
    const X = tau < T.xIn0 ? 0 : tau < T.xIn1 ? ease((tau - T.xIn0) / (T.xIn1 - T.xIn0)) : tau < T.xOut0 ? 1 : tau < T.xOut1 ? 1 - ease((tau - T.xOut0) / (T.xOut1 - T.xOut0)) : 0;
    if (Math.abs(X - lastX) > 0.001) {
      lastX = X;
      ghostLayers.forEach(l => { l.style.opacity = (1 - 0.74 * X).toFixed(3); });
      leafSvg.style.opacity = (1 - 0.8 * X).toFixed(3);
      creepG.style.opacity = (1 - 0.75 * X).toFixed(3);
      veinSvg.style.opacity = X.toFixed(3);
      flowG.style.display = X > 0.01 ? '' : 'none';
    }
    const V = tau >= T.xOut1 || tau < T.vein0 ? 0 : clamp01((tau - T.vein0) / (T.vein1 - T.vein0));
    for (const v of veins) {
      const p = Math.round(ease(clamp01((V - v.a) / (v.b - v.a))) * 400) / 400;
      if (p === v.p) continue;
      v.p = p;
      v.base.setAttribute('stroke-dashoffset', (v.rev ? p - 1 : 1 - p).toFixed(4));
      if (v.flow) v.flow.setAttribute('opacity', (0.9 * clamp01((p - 0.5) / 0.5)).toFixed(2));
    }
  };

  // ---------- clock ----------
  // the line drawing (hero-art's one-shot animations): restarted from the blank page at the top of every cycle.
  // Never the endless flow pulses.
  const intro = (svg.getAnimations ? svg.getAnimations({ subtree: true }) : []).filter(a => !a.animationName && a.effect && isFinite(a.effect.getComputedTiming().endTime));
  const redraw = () => { intro.forEach(a => { try { a.cancel(); a.play(); } catch (e) {} }); };
  let raf = 0, last = 0, tau = 0, playing = !reduce;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (!playing || !host.offsetWidth) return;
    tau += dt;
    if (tau >= T.loop) { tau -= T.loop; redraw(); }
    apply(tau);
  };
  if (reduce) {
    intro.forEach(a => { try { a.finish(); } catch (e) {} });
    creepers.forEach(v => v.setLen(v.L));
    veinSvg.classList.add('vx-paused');
  }
  raf = requestAnimationFrame(frame);

  const ctl = {
    get playing() { return playing; },
    pause() { if (!playing) return; playing = false; veinSvg.classList.add('vx-paused'); intro.forEach(a => { if (a.playState === 'running') a.pause(); }); },
    play() { if (playing) return; playing = true; veinSvg.classList.remove('vx-paused'); intro.forEach(a => { if (a.playState === 'paused') a.play(); }); },
    toggle() { if (playing) ctl.pause(); else ctl.play(); return playing; },
    // jump to a moment of the cycle (previews, stills)
    seek(t) { tau = ((t % T.loop) + T.loop) % T.loop; intro.forEach(a => { try { a.currentTime = tau * 1000; } catch (e) {} }); apply(tau); },
    destroy() { cancelAnimationFrame(raf); creepers.forEach(v => v.destroy()); host.innerHTML = ''; },
  };
  return ctl;
}
