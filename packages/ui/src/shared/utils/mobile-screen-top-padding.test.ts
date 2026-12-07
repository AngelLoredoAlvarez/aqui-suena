import { mobileScreenTopPadding } from "@aqui-suena/ui/shared/utils/mobile-screen-top-padding";
import { describe, expect, it } from "vitest";

describe("mobileScreenTopPadding", () => {
  it("adds the safe-area inset to the designed padding on mobile", () => {
    expect(mobileScreenTopPadding(24, true)).toBe(32);
  });

  it("keeps the designed padding without a safe-area inset", () => {
    expect(mobileScreenTopPadding(0, true)).toBe(8);
  });

  it("does not double the safe-area inset when the shared header is visible", () => {
    expect(mobileScreenTopPadding(24, false)).toBe(8);
  });
});
