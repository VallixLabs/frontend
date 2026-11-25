export interface NanoManifest {
  weights: string;
  sha256: string;
  params: number;
  width: number;
  layers: number;
  heads: number;
  bins: number;
  clip: number;
  ln_eps: number;
  edges: number[];
  tensors: { name: string; shape: number[]; offset: number; size: number }[];
}

export interface NanoDist {
  quantile(level: number): number;
  cdf(x: number): number;
}

export interface Nano {
  /** Bin logits of each row after the context rows (the first `labels.length` rows). */
  logits(rows: number[][], labels: number[]): { logits: Float32Array[]; ym: number; ys: number; tied: boolean };
  /** Quantiles at `levels` (default 0.1, 0.5, 0.9) of each row after the context rows, in the label's units.
   *  `tied`: the context labels are all equal, so every quantile is that label. */
  predict(rows: number[][], labels: number[], levels?: number[]): { q: number[][]; tied: boolean };
  /** The predictive distribution of each row after the context rows, in the label's units: `quantile(level)`
   *  and `cdf(x)` = P(label <= x). `tied`: the context labels are all equal, a point mass at that label. */
  distributions(rows: number[][], labels: number[]): { tied: boolean; rows: NanoDist[] };
  params: number;
}

export function createNano(manifest: NanoManifest, buffer: ArrayBuffer): Nano;
/** P(|label - median| <= half) under `dist`: the playground's confidence. */
export function confidence(dist: NanoDist, half: number): number;
export function loadNano(manifest: NanoManifest): Promise<Nano>;
