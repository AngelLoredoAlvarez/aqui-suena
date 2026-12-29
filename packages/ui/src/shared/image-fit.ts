export function fitWithin(
  width: number,
  height: number,
  maxEdge: number,
): { readonly width: number; readonly height: number } {
  const edge = Math.max(width, height);

  if (edge <= maxEdge || edge === 0) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }

  const scale = maxEdge / edge;

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
