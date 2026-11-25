// Run before every build: the playground's JavaScript model (src/site/nano/nano.js) must reproduce the
// PyTorch model it was exported from. Reference cases and outputs: scripts/nano-golden.json, written by
// research/playground_nano/export.py from the same fp16 weights the site ships. Fails the build on a
// mismatch, if the weight file does not match the manifest's sha256, or if rescaling and shifting a
// table (to offsets PyTorch's float32 reference could not represent) changes more than the units of
// its predictions.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { confidence, createNano } from '../src/site/nano/nano.js';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('src/site/data/playground-nano.json', root), 'utf8'));
const golden = JSON.parse(readFileSync(new URL('scripts/nano-golden.json', root), 'utf8'));
const bin = readFileSync(new URL('public' + manifest.weights, root));
const sha = createHash('sha256').update(bin).digest('hex');
if (sha !== manifest.sha256) throw new Error(`nano-parity: ${manifest.weights} sha256 ${sha}, manifest says ${manifest.sha256}`);

const nano = createNano(manifest, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
// logits; quantiles in units of the context labels' gap (at least 1): the float32 reference itself is only
// good to ~1e-7 of the label's magnitude, e.g. 1.5e-3 on labels near 2000; confidence as a probability (the
// page shows whole percent). JS standardises in float64, PyTorch in float32: on the "offset" case (values
// near 2500, float32 spacing 2.4e-4) that alone moves logits by ~1e-4.
const TOL_LOGIT = 2e-3, TOL_Q = 2e-3, TOL_CONF = 2e-3;
// invariance: medians in units of the context labels' gap, confidence as a probability
const TOL_INV = 1e-4;
const halfOf = (labels) => golden.band * Math.abs(labels[0] - labels[1]);
const medConf = (rows, labels) => nano.distributions(rows, labels).rows.map((d) => [d.quantile(0.5), confidence(d, halfOf(labels))]);

let worstL = 0, worstQ = 0, worstC = 0, worstI = 0, inv = 0;
const bad = [];
const t0 = performance.now();
for (const c of golden.cases) {
  const { logits } = nano.logits(c.rows, c.labels);
  const { q } = nano.predict(c.rows, c.labels, golden.levels);
  const mc = medConf(c.rows, c.labels);
  let dl = 0, dq = 0, dc = 0;
  logits.forEach((l, i) => l.forEach((v, k) => { dl = Math.max(dl, Math.abs(v - c.logits[i][k])); }));
  const unit = Math.max(1, Math.abs(c.labels[0] - c.labels[1]));
  q.forEach((r, i) => r.forEach((v, k) => { dq = Math.max(dq, Math.abs(v - c.quantiles[i][k]) / unit); }));
  mc.forEach(([, v], i) => { dc = Math.max(dc, Math.abs(v - c.confidence[i])); });
  worstL = Math.max(worstL, dl); worstQ = Math.max(worstQ, dq); worstC = Math.max(worstC, dc);
  if (!(dl <= TOL_LOGIT && dq <= TOL_Q && dc <= TOL_CONF)) {
    bad.push(`${c.name}: logits ${dl.toExponential(2)}, quantiles ${dq.toExponential(2)}, confidence ${dc.toExponential(2)}`);
  }
  // The same table in other units: every column x -> a x + b, the label y -> A y + B (A, a > 0).
  const gap = Math.abs(c.labels[0] - c.labels[1]);
  if (gap === 0) continue;
  for (const [a, b, A, B] of [[1000, -123456.7, 250, 98765.4], [1, 1e7, 1, -1e7], [0.01, 3.3, 0.1, -0.5]]) {
    const rows = c.rows.map((r) => r.map((v, j) => a * (j + 1) * v + b * (j + 1)));
    const moved = medConf(rows, c.labels.map((y) => A * y + B));
    let di = 0;
    mc.forEach(([m, cf], i) => { di = Math.max(di, Math.abs(moved[i][0] - (A * m + B)) / (A * gap), Math.abs(moved[i][1] - cf)); });
    worstI = Math.max(worstI, di); inv++;
    if (!(di <= TOL_INV)) bad.push(`${c.name}: x -> ${a}x + ${b}, y -> ${A}y + ${B} changes the prediction by ${di.toExponential(2)}`);
  }
}
const ms = (performance.now() - t0) / golden.cases.length;
console.log(`nano-parity: ${golden.cases.length} cases, max |logit diff| ${worstL.toExponential(2)}, max |quantile diff| ${worstQ.toExponential(2)} gaps, `
  + `max |confidence diff| ${worstC.toExponential(2)}, ${inv} rescaled tables max change ${worstI.toExponential(2)}, ${ms.toFixed(1)} ms/case`);
if (bad.length) {
  console.error('nano-parity: FAILED\n  ' + bad.join('\n  '));
  process.exit(1);
}
