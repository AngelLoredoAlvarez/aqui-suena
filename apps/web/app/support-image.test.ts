import { fitWithin } from "@aqui-suena/web/app/support-image";
import { describe, expect, it } from "vitest";

describe("fitWithin", () => {
  it("keeps an image that is already small", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("scales the longest edge to the maximum", () => {
    expect(fitWithin(2048, 1024)).toEqual({ width: 1024, height: 512 });
    expect(fitWithin(1024, 2048)).toEqual({ width: 512, height: 1024 });
  });

  it("rounds and never returns zero", () => {
    expect(fitWithin(3000, 1)).toEqual({ width: 1024, height: 1 });
    expect(fitWithin(0, 0)).toEqual({ width: 1, height: 1 });
  });
});
