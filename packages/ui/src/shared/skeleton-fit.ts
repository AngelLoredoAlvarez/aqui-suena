export type SkeletonFitOptions = {
  readonly viewportHeight: number;
  readonly reservedHeight: number;
  readonly itemHeight: number;
  readonly itemGap?: number;
  readonly min?: number;
  readonly max?: number;
  readonly fallback?: number;
};

export function fitSkeletonCount({
  viewportHeight,
  reservedHeight,
  itemHeight,
  itemGap = 0,
  min = 1,
  max = Number.POSITIVE_INFINITY,
  fallback = min,
}: SkeletonFitOptions): number {
  const clamp = (value: number): number => Math.min(max, Math.max(min, value));

  if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) {
    return clamp(fallback);
  }

  const usable = Math.max(0, viewportHeight - reservedHeight);
  const count = Math.floor((usable + itemGap) / (itemHeight + itemGap));

  return clamp(count);
}
