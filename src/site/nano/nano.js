// The playground's model: a 0.85M-parameter nanoTabPFN (width 128, 4 blocks, 4 heads) trained only on
// synthetic tables, run here in plain JavaScript. A port of the PyTorch model it was trained as
// (research/playground_nano/model.py); scripts/nano-parity.mjs checks it against reference outputs from
// PyTorch on every build.
//
// Every cell of the table is a token: the features of a row, then its label (0 for rows to predict).
// Each block runs attention across the cells of a row, then attention down a column in which every row
// attends only to the context rows, then an MLP. The label cell of each row to predict is read out as a
// distribution over 256 bins of the standardised label; quantiles and probabilities come from that distribution.
//
// Each column and the label are standardised by the context rows' mean and sd before anything else, so the model
// sees the same table whatever the units: a positive rescaling and shift of a column changes nothing, and of the
// label moves the predictions with it. That standardisation runs in float64 here (PyTorch trained in float32),
// so values such as 10000000.1 and 10000000.2 stay distinct.

let F16;
function f16Table() {
  if (F16) return F16;
  F16 = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    F16[h] = e === 0 ? s * f * 2 ** -24 : e === 31 ? (f ? NaN : s * Infinity) : s * (1 + f / 1024) * 2 ** (e - 15);
  }
  return F16;
}

// erf with fractional error below 1.2e-7 (Numerical Recipes' erfc approximation); exact GELU needs it.
function erf(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
    t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? 1 - r : r - 1;
}
const gelu = (x) => 0.5 * x * (1 + erf(x / Math.SQRT2));

// y (n, out) = x (n, inp) W^T + b, W stored (out, inp) row-major as in PyTorch.
function linear(x, n, inp, W, b, out) {
  const y = new Float32Array(n * out);
  for (let i = 0; i < n; i++) {
    const xo = i * inp, yo = i * out;
    for (let o = 0; o < out; o++) {
      const wo = o * inp;
      let s = b[o];
      for (let k = 0; k < inp; k++) s += x[xo + k] * W[wo + k];
      y[yo + o] = s;
    }
  }
  return y;
}

function layerNorm(x, n, E, g, b, eps) {
  const y = new Float32Array(n * E);
  for (let i = 0; i < n; i++) {
    const o = i * E;
    let m = 0;
    for (let k = 0; k < E; k++) m += x[o + k];
    m /= E;
    let v = 0;
    for (let k = 0; k < E; k++) v += (x[o + k] - m) ** 2;
    const r = 1 / Math.sqrt(v / E + eps);
    for (let k = 0; k < E; k++) y[o + k] = (x[o + k] - m) * r * g[k] + b[k];
  }
  return y;
}

// Multi-head attention for one sequence: queries at token indices qi, keys/values at ki, reading q/k/v
// from the fused qkv rows (3E wide); the result is written into o at the query tokens.
function attend(qkv, qi, ki, E, H, o) {
  const D = E / H, scale = 1 / Math.sqrt(D), s = new Float64Array(ki.length);
  for (const q of qi) {
    for (let h = 0; h < H; h++) {
      const qo = q * 3 * E + h * D;
      let mx = -Infinity;
      for (let j = 0; j < ki.length; j++) {
        const ko = ki[j] * 3 * E + E + h * D;
        let d = 0;
        for (let k = 0; k < D; k++) d += qkv[qo + k] * qkv[ko + k];
        s[j] = d * scale;
        if (s[j] > mx) mx = s[j];
      }
      let sum = 0;
      for (let j = 0; j < ki.length; j++) { s[j] = Math.exp(s[j] - mx); sum += s[j]; }
      const oo = q * E + h * D;
      for (let k = 0; k < D; k++) {
        let acc = 0;
        for (let j = 0; j < ki.length; j++) acc += s[j] * qkv[ki[j] * 3 * E + 2 * E + h * D + k];
        o[oo + k] = acc / sum;
      }
    }
  }
}

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const std = (a, m) => Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); // unbiased, as torch

export function createNano(manifest, buffer) {
  const { width: E, layers: L, heads: H, bins: NB, clip: CLIP, ln_eps: EPS } = manifest;
  const half = new Uint16Array(buffer), T16 = f16Table(), P = {};
  let n = 0;
  for (const t of manifest.tensors) {
    const a = new Float32Array(t.size);
    for (let i = 0; i < t.size; i++) a[i] = T16[half[t.offset + i]];
    P[t.name] = a;
    n += t.size;
  }
  if (n !== manifest.params || half.length !== n) throw new Error(`nano: ${half.length} weights, expected ${manifest.params}`);
  const edges = Float64Array.from(manifest.edges);

  // rows: every row of the table (numbers), the first labels.length of them the context.
  // Returns the bin logits of every other row, and the label mean and sd used to standardise.
  function logits(rows, labels) {
    const R = rows.length, C = rows[0].length, S = labels.length, Tk = C + 1, N = R * Tk;
    if (S < 2 || S >= R) throw new Error('nano: needs at least 2 context rows and 1 row to predict');
    const X = rows, y = labels;
    let h = new Float32Array(N * E);
    for (let j = 0; j < C; j++) {
      const ctx = X.slice(0, S).map((r) => r[j]);
      const tied = Math.max(...ctx) === Math.min(...ctx);
      const mu = mean(ctx), sd = tied ? 1 : std(ctx, mu);
      for (let r = 0; r < R; r++) {
        const v = tied ? 0 : Math.min(CLIP, Math.max(-CLIP, Math.fround((X[r][j] - mu) / sd)));
        const o = (r * Tk + j) * E;
        for (let k = 0; k < E; k++) h[o + k] = v * P['feat.weight'][k] + P['feat.bias'][k];
      }
    }
    const tiedY = Math.max(...y) === Math.min(...y);
    const ym = mean(y), ys = tiedY ? 1 : std(y, ym);
    for (let r = 0; r < R; r++) {
      const v = r < S && !tiedY ? Math.fround((y[r] - ym) / ys) : 0;
      const o = (r * Tk + C) * E;
      for (let k = 0; k < E; k++) h[o + k] = v * P['targ.weight'][k] + P['targ.bias'][k];
    }
    const ctxRows = Array.from({ length: S }, (_, r) => r);
    for (let l = 0; l < L; l++) {
      const p = (s) => P[`blocks.${l}.${s}`];
      // across the cells of a row
      let z = layerNorm(h, N, E, p('n1.weight'), p('n1.bias'), EPS);
      let qkv = linear(z, N, E, p('col.qkv.weight'), p('col.qkv.bias'), 3 * E);
      let o = new Float32Array(N * E);
      for (let r = 0; r < R; r++) {
        const cells = Array.from({ length: Tk }, (_, c) => r * Tk + c);
        attend(qkv, cells, cells, E, H, o);
      }
      let a = linear(o, N, E, p('col.out.weight'), p('col.out.bias'), E);
      for (let i = 0; i < h.length; i++) h[i] += a[i];
      // down a column: every row attends to the context rows only
      z = layerNorm(h, N, E, p('n2.weight'), p('n2.bias'), EPS);
      qkv = linear(z, N, E, p('row.qkv.weight'), p('row.qkv.bias'), 3 * E);
      o = new Float32Array(N * E);
      for (let c = 0; c < Tk; c++) {
        attend(qkv, Array.from({ length: R }, (_, r) => r * Tk + c), ctxRows.map((r) => r * Tk + c), E, H, o);
      }
      a = linear(o, N, E, p('row.out.weight'), p('row.out.bias'), E);
      for (let i = 0; i < h.length; i++) h[i] += a[i];
      // MLP
      z = layerNorm(h, N, E, p('n3.weight'), p('n3.bias'), EPS);
      const u = linear(z, N, E, p('mlp.0.weight'), p('mlp.0.bias'), 2 * E).map(gelu);
      a = linear(u, N, 2 * E, p('mlp.2.weight'), p('mlp.2.bias'), E);
      for (let i = 0; i < h.length; i++) h[i] += a[i];
    }
    const Q = R - S, t = new Float32Array(Q * E);
    for (let q = 0; q < Q; q++) t.set(h.subarray(((S + q) * Tk + C) * E, ((S + q) * Tk + C + 1) * E), q * E);
    const u = linear(t, Q, E, P['head.0.weight'], P['head.0.bias'], E).map(gelu);
    const out = linear(u, Q, E, P['head.2.weight'], P['head.2.bias'], NB);
    return { logits: Array.from({ length: Q }, (_, q) => out.subarray(q * NB, (q + 1) * NB)), ym, ys, tied: tiedY };
  }

  // The predictive distribution of each row to predict, in the label's units. With equal context labels there
  // is no scale to standardise by, and every row's distribution is a point mass at that label.
  function distributions(rows, labels) {
    const { logits: lg, ym, ys, tied } = logits(rows, labels);
    return { tied, rows: lg.map((l) => (tied ? pointMass(ym) : binned(l, ym, ys))) };
  }

  // Bin i holds probability p[i] spread evenly over [e[i], e[i + 1]] (the bin edges in the label's units).
  function binned(l, ym, ys) {
    let mx = -Infinity;
    for (const v of l) if (v > mx) mx = v;
    const p = new Float64Array(NB), e = new Float64Array(NB + 1), c = new Float64Array(NB + 1);
    let s = 0;
    for (let i = 0; i < NB; i++) { p[i] = Math.exp(l[i] - mx); s += p[i]; }
    for (let i = 0; i < NB; i++) { p[i] /= s; c[i + 1] = c[i] + p[i]; }
    for (let i = 0; i <= NB; i++) e[i] = ym + ys * edges[i];
    return {
      quantile(lv) {
        let j = 1;
        while (j < NB && c[j] < lv) j++;
        const f = Math.min(1, Math.max(0, (lv - c[j - 1]) / Math.max(c[j] - c[j - 1], 1e-12)));
        return e[j - 1] + f * (e[j] - e[j - 1]);
      },
      cdf(x) {
        if (x <= e[0]) return 0;
        if (x >= e[NB]) return 1;
        let j = 0;
        while (e[j + 1] < x) j++;
        return c[j] + p[j] * (x - e[j]) / (e[j + 1] - e[j]);
      },
    };
  }
  const pointMass = (v) => ({ quantile: () => v, cdf: (x) => (x >= v ? 1 : 0) });

  // Quantiles at `levels` of each row to predict.
  function predict(rows, labels, levels = [0.1, 0.5, 0.9]) {
    const d = distributions(rows, labels);
    return { q: d.rows.map((r) => levels.map((lv) => r.quantile(lv))), tied: d.tied };
  }

  return { logits, distributions, predict, params: n };
}

// The playground's confidence for a row: the model's probability that the true value lies within +-half of
// its median prediction (research/playground_nano/model.py: confidence).
export function confidence(dist, half) {
  const m = dist.quantile(0.5);
  return dist.cdf(m + half) - dist.cdf(m - half);
}

export async function loadNano(manifest) {
  const res = await fetch(manifest.weights);
  if (!res.ok) throw new Error(`nano: weights HTTP ${res.status}`);
  return createNano(manifest, await res.arrayBuffer());
}
