export type LoginArt = {
  readonly playing: boolean;
  play(): void;
  pause(): void;
  toggle(): boolean;
  seek(t: number): void;
  destroy(): void;
};
export function drawLoginArt(host: HTMLElement, opt?: { paper?: string; seed?: number; viewBox?: string }): LoginArt;
