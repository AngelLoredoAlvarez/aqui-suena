const REFERENCE_WIDTH = 390;
const MIN_SCALE = 0.8;

export function menuScaleForWidth(width: number): number {
  const scale = width / REFERENCE_WIDTH;

  return Math.min(1, Math.max(MIN_SCALE, scale));
}
