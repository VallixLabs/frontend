export function footerVines(footer: HTMLElement, o?: object): () => void;
export type Vine = { L: number; setLen(len: number): void; grow(ms?: number, from?: number): void; destroy(): void };
export function growVine(svg: SVGElement, d: string, o?: object): Vine;
