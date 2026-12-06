/**
 * compute-scatter (the site's landing chart): quality against the compute it took to build each model, log x axis, the
 * released models' frontier, valli marked with dotted lines to both axes. Drawn by ../fx/bench-fig1.js; this wraps it
 * in the library's interface. The spec is the hero data (`loadHero()` in ../herodata.ts, or the same shape).
 */
import { drawFig1 } from '../fx/bench-fig1.js';
import type { HeroData } from '../herodata';
import { ensureStyle } from './theme';
import type { Chart } from './core';

export type ComputeScatterSpec = { data: HeroData; aspect?: number; autoplay?: boolean };

export function computeScatter(host: HTMLElement, spec: ComputeScatterSpec): Chart<ComputeScatterSpec> {
  ensureStyle();
  const box = document.createElement('div');
  host.appendChild(box);
  let fig: ReturnType<typeof drawFig1> | null = null;
  const draw = (s: ComputeScatterSpec) => {
    fig?.destroy(); box.replaceChildren();
    box.style.cssText = `position:relative;width:100%;aspect-ratio:${s.aspect ?? 2.4}`;
    fig = drawFig1(box, { autoplay: false, data: s.data });
    if (s.autoplay ?? true) fig.play();
  };
  draw(spec);
  return { update: draw, destroy() { fig?.destroy(); box.remove(); } };
}
