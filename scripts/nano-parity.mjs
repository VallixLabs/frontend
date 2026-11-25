// Run before every build: the playground's JavaScript model (src/site/nano/nano.js) must reproduce the
// PyTorch model it was exported from. Reference cases and outputs: scripts/nano-golden.json, written by
// research/playground_nano/export.py from the same fp16 weights the site ships. Fails the build on a
// mismatch or if the weight file does not match the manifest's sha256.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { createNano } from '../src/site/nano/nano.js';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('src/site/data/playground-nano.json', root), 'utf8'));
const golden = JSON.parse(readFileSync(new URL('scripts/nano-golden.json', root), 'utf8'));
const bin = readFileSync(new URL('public' + manifest.weights, root));
const sha = createHash('sha256').update(bin).digest('hex');
if (sha !== manifest.sha256) throw new Error(`nano-parity: ${manifest.weights} sha256 ${sha}, manifest says ${manifest.sha256}`);

const nano = createNano(manifest, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
const TOL_LOGIT = 2e-3, TOL_Q = 2e-3; // quantiles in the label's units (the page shows one decimal)
let worstL = 0, worstQ = 0, bad = [];
const t0 = performance.now();
for (const c of golden.cases) {
  const { logits } = nano.logits(c.rows, c.labels);
  const { q } = nano.predict(c.rows, c.labels, golden.levels);
  let dl = 0, dq = 0;
  logits.forEach((l, i) => l.forEach((v, k) => { dl = Math.max(dl, Math.abs(v - c.logits[i][k])); }));
  q.forEach((r, i) => r.forEach((v, k) => { dq = Math.max(dq, Math.abs(v - c.quantiles[i][k])); }));
  worstL = Math.max(worstL, dl); worstQ = Math.max(worstQ, dq);
  if (!(dl <= TOL_LOGIT && dq <= TOL_Q)) bad.push(`${c.name}: logits ${dl.toExponential(2)}, quantiles ${dq.toExponential(2)}`);
}
const ms = (performance.now() - t0) / golden.cases.length;
console.log(`nano-parity: ${golden.cases.length} cases, max |logit diff| ${worstL.toExponential(2)}, max |quantile diff| ${worstQ.toExponential(2)}, ${ms.toFixed(1)} ms/case`);
if (bad.length) {
  console.error('nano-parity: FAILED\n  ' + bad.join('\n  '));
  process.exit(1);
}
