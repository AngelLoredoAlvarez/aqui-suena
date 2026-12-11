import { menuScaleForWidth } from "@aqui-suena/ui/menu/menu-scale";
import { describe, expect, it } from "vitest";

describe("menuScaleForWidth", () => {
  it("keeps the design size at the 390 reference width and above", () => {
    expect(menuScaleForWidth(390)).toBe(1);
    expect(menuScaleForWidth(1024)).toBe(1);
  });

  it("shrinks proportionally on narrower screens", () => {
    expect(menuScaleForWidth(320)).toBeCloseTo(320 / 390);
    expect(menuScaleForWidth(351)).toBeCloseTo(0.9);
  });

  it("never shrinks below the 0.8 floor", () => {
    expect(menuScaleForWidth(280)).toBe(0.8);
  });
});
