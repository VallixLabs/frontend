export type BenchmarksView = {
  /** Show slide `page` (0 Leaderboard, 1 Accuracy, 2 Calibration); `dir` (-1 or 1) slides it in from that side. */
  show(page: number, dir?: number): void;
  destroy(): void;
};
/** `bar`: where the slides' option dropdowns go (the page pins it with the tabs); without it they go above the slides. */
export function mountBenchmarks(host: HTMLElement, data: unknown, opt?: { page?: number; bar?: HTMLElement }): BenchmarksView;
