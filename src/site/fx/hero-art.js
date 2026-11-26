// Hero illustration: an engraved tree growing out of a table, drawn line by line on load.
const NS = 'http://www.w3.org/2000/svg';
export function drawHero(host, opt = {}) {
  const W = 1200, H = 620, INK = '#151515', PAPER = opt.paper || '#efeee9', MUTE = '#8f8b84';
  let s = opt.seed || 41;
  const rand = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rand();
  host.innerHTML = '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.style.cssText = 'width:100%;height:100%;display:block';
  host.appendChild(svg);
  const mk = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; };
  const q = [];
  const EASE = 'cubic-bezier(.55,0,.25,1)';
  const draw = (e, delay, dur, ease = EASE) => { e.setAttribute('pathLength', '1'); e.style.strokeDasharray = '1 1'; e.style.strokeDashoffset = '1'; q.push(() => e.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: ease, fill: 'both' })); return e; };
  const fade = (e, delay, dur, to = 1) => { e.style.opacity = '0'; q.push(() => e.animate([{ opacity: 0 }, { opacity: to }], { duration: dur, delay, easing: 'ease-out', fill: 'both' })); return e; };
  const f = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const line = pts => 'M' + pts.map(f).join('L');
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // Catmull-Rom densify (points + radii)
  const dense = (pts, rs, per = 6) => {
    const P = [], R = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
        P.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]); R.push(rs[i] + (rs[i + 1] - rs[i]) * t);
      }
    }
    P.push(pts[pts.length - 1]); R.push(rs[rs.length - 1]);
    return [P, R];
  };
  const LIGHT = [-0.55, -0.83];
  const tubes = []; // skeleton of every drawn part (centre line + radius), returned for overlays such as login-art.js

  // Tapered engraved tube: paper fill, two drawn edges (trimmed against parent), hatching, stipple.
  function tube(pts0, rs0, o) {
    const [P, R] = dense(pts0, rs0, o.per || 6);
    const n = P.length, Lf = [], Rt = [], N = [];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = -ty, ny = tx; N.push([nx, ny]);
      const lift = o.lift ? o.lift(i / (n - 1), R[i]) : 0;
      Lf.push([P[i][0] + nx * R[i] * (o.sx || 1), P[i][1] + ny * R[i] * (o.sy || 1) - lift]);
      Rt.push([P[i][0] - nx * R[i] * (o.sx || 1), P[i][1] - ny * R[i] * (o.sy || 1) - lift]);
    }
    const poly = Lf.concat(Rt.slice().reverse());
    tubes.push({ kind: o.kind || 'part', depth: o.depth || 0, mid: Lf.map((p, i) => [(p[0] + Rt[i][0]) / 2, (p[1] + Rt[i][1]) / 2]), R, delay: o.delay, dur: o.dur });
    const g = mk('g', {}, o.layer);
    fade(mk('path', { d: line(poly) + 'Z', fill: PAPER }, g), o.delay, o.dur * 0.5);
    const trim = arr => { if (!o.parent) return arr; let k = 0; while (k < arr.length - 1 && inPoly(arr[k], o.parent)) k++; return arr.slice(Math.max(0, k - 1)); };
    const sw = o.sw || 1.25;
    for (const edge of [Lf, Rt]) { const e = trim(edge); if (e.length > 1) draw(mk('path', { d: line(e), fill: 'none', stroke: INK, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g), o.delay, o.dur); }
    // tip cap
    draw(mk('path', { d: `M${f(Lf[n - 1])}Q${f([P[n - 1][0] + (P[n - 1][0] - P[n - 2][0]) * 1.2, P[n - 1][1] + (P[n - 1][1] - P[n - 2][1]) * 1.2])} ${f(Rt[n - 1])}`, fill: 'none', stroke: INK, 'stroke-width': sw }, g), o.delay + o.dur * 0.92, o.dur * 0.15);
    if (R[0] > 2.6 && o.hatch !== false) {
      let d = '', acc = 0;
      for (let i = 1; i < n; i++) {
        acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        if (acc < (o.hstep || 4.2) || R[i] < 2.2) continue; acc = 0;
        const sg = (N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1]) < 0 ? 1 : -1;
        const E = sg > 0 ? Lf[i] : Rt[i];
        const k = rr(0.3, 0.7) * R[i];
        const tdir = [-N[i][1], N[i][0]];
        d += `M${f(E)}L${f([E[0] - N[i][0] * sg * k + tdir[0] * k * 0.35, E[1] - N[i][1] * sg * k + tdir[1] * k * 0.35])}`;
      }
      if (d) draw(mk('path', { d, fill: 'none', stroke: INK, 'stroke-width': 0.7, 'stroke-linecap': 'round', opacity: 0.85 }, g), o.delay + o.dur * 0.45, o.dur * 1.1);
      // stipple on shadow side
      let dots = '';
      const cnt = Math.floor(n * R[0] * (o.dots || 0.35));
      for (let c = 0; c < cnt; c++) {
        const i = Math.floor(rand() * n); const sg = (N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1]) < 0 ? 1 : -1;
        const u = Math.pow(rand(), 0.45) * 0.92;
        const p = [P[i][0] + N[i][0] * sg * R[i] * u * (o.sx || 1), P[i][1] + N[i][1] * sg * R[i] * u * (o.sy || 1) - (o.lift ? o.lift(i / (n - 1), R[i]) : 0)];
        dots += `M${f(p)}h0`;
      }
      if (dots) fade(mk('path', { d: dots, stroke: INK, 'stroke-width': 1.1, 'stroke-linecap': 'round', fill: 'none' }, g), o.delay + o.dur * 0.8, 900, 0.75);
    }
    return { poly, P, R };
  }

  // ---------- table (perspective grid) ----------
  const HY = 170, FH = 1300, FX = 980, CX = 600;
  const Pj = (X, Z) => [CX + FX * X / Z, HY + FH / Z];
  const ZF = 6.6, ZN = 2.2;
  const zs = []; for (let z = ZF; z > ZN - 0.01; z -= 0.44) zs.push(z);
  const layGrid = mk('g', {}), layText = mk('g', {}), layCells = mk('g', {});
  zs.forEach((z, i) => draw(mk('path', { d: line([Pj(-7, z), Pj(7, z)]), stroke: INK, 'stroke-width': i === 0 ? 1.3 : 0.8, opacity: i === 0 ? 0.9 : 0.45, fill: 'none' }, layGrid), 80 + i * 70, 900));
  for (let X = -7; X <= 7; X++) draw(mk('path', { d: line([Pj(X, ZF), Pj(X, ZN)]), stroke: INK, 'stroke-width': 0.8, opacity: 0.45, fill: 'none' }, layGrid), 260 + Math.abs(X) * 45, 1000);
  const heads = ['id', 'region', 'segment', 'tenure', 'spend', 'visits', 'score', 'churn', 'ltv', 'date', 'signal', 'label', 'units', 'risk'];
  const val = () => { const r = rand(); return r < 0.3 ? rr(0, 1).toFixed(2) : r < 0.55 ? Math.floor(rr(10, 9999)).toLocaleString('en-US') : r < 0.7 ? ['EU', 'APAC', 'NA', 'LATAM'][Math.floor(rand() * 4)] : r < 0.82 ? (rand() < 0.5 ? 'yes' : 'no') : r < 0.9 ? '—' : 'Q' + (1 + Math.floor(rand() * 4)); };
  const BASE = { X: 0, Z: 4.5 };
  for (let r = 0; r < zs.length - 1; r++) for (let X = -7; X < 7; X++) {
    const Z = (zs[r] + zs[r + 1]) / 2, cx = X + 0.5;
    if (r > 0 && rand() > 0.42) continue;
    if (Math.abs(cx) < 1.4 && Math.abs(Z - BASE.Z) < 0.7) continue;
    const p = Pj(cx, Z), sz = Math.min(15, 12.5 * 4.5 / Z);
    const t = mk('text', { x: 0, y: 0, transform: `translate(${f(p)}) scale(1 0.62)`, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-family': "'Geist Mono', ui-monospace, monospace", 'font-size': sz.toFixed(1), fill: r === 0 ? INK : MUTE, 'letter-spacing': r === 0 ? '0.08em' : '0' }, layText);
    t.textContent = r === 0 ? heads[(X + 7) % heads.length].toUpperCase() : val();
    fade(t, 700 + r * 110 + rand() * 400, 700, r === 0 ? 0.85 : 0.9);
  }
  // ground shadow stipple
  { let d = ''; for (let i = 0; i < 2600; i++) { const a = rand() * 6.283, rad = Math.sqrt(-2 * Math.log(rand() + 1e-6)) * 0.42; const X = BASE.X + 0.55 + Math.cos(a) * rad * 2.6, Z = BASE.Z - 0.15 + Math.sin(a) * rad * 0.55; if (Z < 2.5 || Z > ZF) continue; d += `M${f(Pj(X, Z))}h0`; }
    fade(mk('path', { d, stroke: INK, 'stroke-width': 1.05, 'stroke-linecap': 'round', fill: 'none' }), 1500, 1600, 0.5); }

  // ---------- trunk ----------
  const trunkPts = [], trunkR = [];
  const BX = CX, BY = Pj(0, BASE.Z)[1] + 4, TOPY = 274;
  for (let i = 0; i <= 8; i++) { const t = i / 8; trunkPts.push([BX + Math.sin(t * 3.2) * 5, BY - t * (BY - TOPY)]); trunkR.push(25 + 30 * Math.exp(-t * 8) - 4 * t); }
  const layBack = mk('g', {}), layTrunk = mk('g', {}), layFront = mk('g', {}), layCrown = mk('g', {}), layVines = mk('g', {});
  const T = tube(trunkPts, trunkR, { kind: 'trunk', layer: layTrunk, delay: 1350, dur: 1100, hstep: 3.6, dots: 0.6 });
  // bark grooves
  for (const k of [-0.62, -0.28, 0.08, 0.42, 0.7]) {
    const g = T.P.map((p, i) => [p[0] + k * T.R[i] * (1 + 0.08 * Math.sin(i * 0.4 + k * 9)), p[1]]);
    draw(mk('path', { d: line(g), stroke: INK, 'stroke-width': 0.6, fill: 'none', opacity: 0.6 }, layTrunk), 1700 + Math.abs(k) * 300, 1300);
  }

  // ---------- roots (on the table plane) ----------
  const cells = [];
  function root(X, Z, a, len, r, depth, delay, front) {
    const pts = [], rs = [], world = [];
    const steps = 9; let x = X, z = Z, ang = a;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      world.push([x, z]); pts.push(Pj(x, z)); rs.push(r * (1 - 0.88 * Math.pow(t, 0.7)) * FX / z);
      ang += rr(-0.2, 0.2); x += Math.cos(ang) * len / steps; z += Math.sin(ang) * len / steps * 0.75;
    }
    const dur = 900 + len * 160;
    const lay = front ? layFront : layBack;
    const tb = tube(pts, rs, { kind: 'root', depth, layer: lay, delay, dur, parent: front ? T.poly : null, sy: 0.6, lift: (t, rad) => rad * 0.4, hatch: depth === 0 && r > 0.11 ? true : false, hstep: 7, dots: 0.18 });
    const tip = world[world.length - 1];
    if (depth === 0) cells.push({ X: Math.floor(tip[0]), Z: tip[1], delay: delay + dur });
    if (depth < 1) for (let i = 0; i < 1; i++) {
      const k = Math.floor(rr(3, 6)); const w = world[k];
      root(w[0], w[1], ang * 0 + a + (i ? -1 : 1) * rr(0.5, 0.9), len * rr(0.35, 0.55), r * (1 - 0.88 * Math.pow(k / steps, 0.7)) * 0.6, depth + 1, delay + dur * (k / steps), front || Math.sin(a) > 0);
    }
    return tb;
  }
  const rootA = [3.05, 2.4, 1.75, 1.15, 0.45, -0.05, -2.7, -0.55];
  rootA.forEach((a, i) => { const front = Math.sin(a) > -0.05; root(BASE.X + Math.cos(a) * 0.05, BASE.Z + Math.sin(a) * 0.04, a, rr(1.1, 2.1) * (front ? 1 : 0.7), rr(0.12, 0.16), 0, 950 + i * 70, front); });
  // cells the roots reach
  let shown = 0;
  for (const c of cells) {
    let r = -1; for (let i = 0; i < zs.length - 1; i++) if (c.Z <= zs[i] && c.Z > zs[i + 1]) r = i;
    if (r < 1 || r > 4 || c.X < -6 || c.X > 5 || shown >= 4) continue; shown++;
    const poly = [Pj(c.X, zs[r]), Pj(c.X + 1, zs[r]), Pj(c.X + 1, zs[r + 1]), Pj(c.X, zs[r + 1])];
    const p = mk('path', { d: line(poly) + 'Z', fill: '#dfddd6', stroke: INK, 'stroke-width': 1.2 }, layCells);
    fade(p, c.delay, 600);
  }

  // ---------- crown ----------
  const anchors = [];
  function grow(start, a, len, r, depth, delay, parent) {
    const pts = [start], rs = [r]; let p = start; const n = 6;
    for (let k = 1; k <= n; k++) { a += rr(-0.15, 0.15); if (depth >= 2) a *= 0.94; const st = len / n; p = [p[0] + Math.sin(a) * st, p[1] - Math.cos(a) * st]; pts.push(p); rs.push(r + (r * 0.64 - r) * (k / n)); }
    const dur = 260 + len * 3.2;
    const tb = tube(pts, rs, { kind: 'branch', depth, layer: layCrown, delay, dur, parent, per: 5, sw: Math.max(0.9, Math.min(1.25, r * 0.12 + 0.6)), dots: 0.3 });
    if (depth >= 1 && depth <= 3) for (let k = 2; k <= n; k++) anchors.push({ p: pts[k], depth });
    const rEnd = r * 0.64;
    if (depth >= 4 || rEnd < 1.0) return;
    const kids = depth < 2 && rand() < 0.45 ? 3 : 2;
    const st = [pts[n - 1][0] + (pts[n][0] - pts[n - 1][0]) * 0.5, pts[n - 1][1] + (pts[n][1] - pts[n - 1][1]) * 0.5];
    for (let c = 0; c < kids; c++) {
      const main = c === 0, sgn = c === 1 ? (rand() < 0.5 ? 1 : -1) : -Math.sign(a || 1);
      const na = main ? a + rr(-0.15, 0.15) : a + sgn * rr(0.4, 0.75);
      grow(st, na, len * (main ? rr(0.74, 0.84) : rr(0.6, 0.72)), rEnd * (main ? 0.96 : rr(0.62, 0.78)), depth + 1, delay + dur * 0.82, tb.poly);
    }
  }
  const limbs = [[-1.28, 96, 13, 300], [-0.82, 80, 12, 290], [-0.32, 68, 11.5, 280], [0.04, 64, 12, 276], [0.38, 70, 11.5, 282], [0.86, 82, 12, 292], [1.25, 94, 13, 302]];
  limbs.forEach(([a, len, r, y], i) => {
    const t = (BY - y) / (BY - TOPY); const k = Math.round(t * (T.P.length - 1));
    grow([T.P[Math.min(k, T.P.length - 1)][0], y], a, len, r, 0, 2150 + i * 60, T.poly);
  });

  // ---------- vines ----------
  const VT = 3500;
  const vine = (d, delay, dur) => {
    draw(mk('path', { d, fill: 'none', stroke: INK, 'stroke-width': 3.3, 'stroke-linecap': 'round' }, layVines), delay, dur);
    draw(mk('path', { d, fill: 'none', stroke: PAPER, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, layVines), delay, dur);
  };
  const used = [];
  const free = p => used.every(u => Math.hypot(u[0] - p[0], u[1] - p[1]) > 55);
  const pool = anchors.filter(a => a.p[1] > 120 && a.p[1] < 300 && Math.abs(a.p[0] - CX) > 80).sort(() => rand() - 0.5);
  let loops = 0, drops = 0;
  for (const A of pool) {
    if (loops >= 9 || !free(A.p)) continue;
    const B = pool.find(b => b !== A && Math.abs(b.p[0] - A.p[0]) > 70 && Math.abs(b.p[0] - A.p[0]) < 170 && Math.abs(b.p[1] - A.p[1]) < 45 && free(b.p));
    if (!B) continue;
    const sag = rr(40, 85), mx = (A.p[0] + B.p[0]) / 2, my = Math.max(A.p[1], B.p[1]) + sag;
    vine(`M${f(A.p)}C${f([A.p[0] + (mx - A.p[0]) * 0.3, my])} ${f([B.p[0] - (B.p[0] - mx) * 0.3, my])} ${f(B.p)}`, VT + loops * 110, 900);
    used.push(A.p, B.p); loops++;
  }
  for (const A of pool) {
    if (drops >= 9 || !free(A.p)) continue;
    const gy = Pj(0, BASE.Z + rr(-0.4, 0.4))[1]; const pts = []; const sw = rr(0, 6);
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([A.p[0] + Math.sin(t * 5 + sw) * 3.5 * t, A.p[1] + (gy - A.p[1]) * t]); }
    vine(line(pts), VT + 300 + drops * 120, 1300);
    used.push(A.p); drops++;
  }
  // z-order: grid, text, cells, back roots, trunk, front roots, crown, vines
  [layGrid, layText, layCells, layBack, layTrunk, layFront, layCrown, layVines].forEach(l => svg.appendChild(l));

  const play = () => q.forEach(fn => fn());
  if (opt.autoplay !== false) play();
  return { play, svg, tubes, layers: { grid: layGrid, text: layText, cells: layCells, back: layBack, trunk: layTrunk, front: layFront, crown: layCrown, vines: layVines } };
}
