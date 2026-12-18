import { sidebarSkeletonCardCount } from "@aqui-suena/ui/player-landing/utils/skeleton-layout";
import { describe, expect, it } from "vitest";

describe("sidebarSkeletonCardCount", () => {
  it("fits fewer cards on a short desktop viewport", () => {
    expect(sidebarSkeletonCardCount({ viewportHeight: 707, desktop: true, compact: false })).toBe(
      4,
    );
  });

  it("keeps only the cards that fit on a short tablet viewport", () => {
    expect(sidebarSkeletonCardCount({ viewportHeight: 600, desktop: false, compact: false })).toBe(
      3,
    );
  });

  it("never overflows the sidebar on a tall desktop viewport", () => {
    expect(sidebarSkeletonCardCount({ viewportHeight: 900, desktop: true, compact: false })).toBe(
      6,
    );
  });

  it("falls back to three cards before the viewport height is known", () => {
    expect(sidebarSkeletonCardCount({ viewportHeight: 0, desktop: true, compact: false })).toBe(3);
  });
});
