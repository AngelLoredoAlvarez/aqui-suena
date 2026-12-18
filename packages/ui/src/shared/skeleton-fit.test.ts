import { fitSkeletonCount } from "@aqui-suena/ui/shared/skeleton-fit";
import { describe, expect, it } from "vitest";

describe("fitSkeletonCount", () => {
  it("fits as many items as the remaining screen height allows", () => {
    expect(
      fitSkeletonCount({
        viewportHeight: 707,
        reservedHeight: 340,
        itemHeight: 70,
        itemGap: 10,
        max: 8,
      }),
    ).toBe(4);
  });

  it("never exceeds the minimum or maximum count", () => {
    expect(
      fitSkeletonCount({
        viewportHeight: 300,
        reservedHeight: 340,
        itemHeight: 70,
        itemGap: 10,
        min: 2,
        max: 8,
      }),
    ).toBe(2);
    expect(
      fitSkeletonCount({
        viewportHeight: 2000,
        reservedHeight: 340,
        itemHeight: 70,
        itemGap: 10,
        min: 2,
        max: 8,
      }),
    ).toBe(8);
  });

  it("uses the fallback before the viewport height is known", () => {
    expect(
      fitSkeletonCount({
        viewportHeight: 0,
        reservedHeight: 340,
        itemHeight: 70,
        itemGap: 10,
        min: 2,
        max: 8,
        fallback: 4,
      }),
    ).toBe(4);
  });
});
