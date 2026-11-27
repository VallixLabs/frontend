export type BenchmarksView = {
  /** Show slide `page` (0 Leaderboard, 1 Every setting, 2 Loss, 3 Choices); `dir` (-1 or 1) slides it in from that side. */
  show(page: number, dir?: number): void;
  destroy(): void;
};
export function mountBenchmarks(host: HTMLElement, data: unknown, opt?: { page?: number }): BenchmarksView;
