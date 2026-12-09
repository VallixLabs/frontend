import type { BenchData } from '../benchdata';
import type { AnvData } from '../anvayahdata';

export type Product = 'valli' | 'anvayah';
export type BenchmarksView = {
  product: Product | null;
  page: number;
  setProduct(product: Product, page?: number): void;
  show(page: number): void;
  destroy(): void;
};
export const PRODUCT_PAGES: Record<Product, string[]>;
export function mountBenchmarks(host: HTMLElement, opt: {
  product: Product; page?: number; ctrlHost?: HTMLElement; valli: () => Promise<BenchData>; anvayah: () => Promise<AnvData>;
}): BenchmarksView;
