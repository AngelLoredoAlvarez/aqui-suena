export type StripDirection = "next" | "previous";

/** Wrap-safe neighbor slot index; a single-item strip stays on its only slide. */
export function neighborIndex(index: number, count: number, step: 1 | -1): number {
  if (count <= 1) {
    return 0;
  }

  return (((index + step) % count) + count) % count;
}

/**
 * Strip transform right after a navigation commit. Slots sit at
 * `k * width`, so committing an index while keeping the screen position of
 * the incoming flyer requires `x = releaseOffset + direction * width`; the
 * strip then animates to 0 and the new flyer slides into place from the same
 * edge the finger was dragging towards.
 */
export function commitOffset(
  releaseOffset: number,
  direction: StripDirection,
  width: number,
): number {
  return releaseOffset + (direction === "next" ? width : -width);
}

/** Strip transform for a programmatic navigation (buttons, auto-advance). */
export function enterOffset(direction: StripDirection, width: number): number {
  return commitOffset(0, direction, width);
}

/** The strip has no content beyond its neighbors, so the drag stops there. */
export function clampOffset(offset: number, width: number): number {
  return Math.max(-width, Math.min(width, offset));
}
