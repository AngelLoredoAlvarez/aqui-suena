import {
  clampOffset,
  commitOffset,
  enterOffset,
  neighborIndex,
} from "@aqui-suena/ui/ads-carousel/utils/strip-motion";
import { describe, expect, it } from "vitest";

describe("neighborIndex", () => {
  it("returns the index one step ahead with wrap-around", () => {
    expect(neighborIndex(0, 3, 1)).toBe(1);
    expect(neighborIndex(2, 3, 1)).toBe(0);
  });

  it("returns the index one step behind with wrap-around", () => {
    expect(neighborIndex(0, 3, -1)).toBe(2);
    expect(neighborIndex(1, 3, -1)).toBe(0);
  });

  it("stays on the only slide when there is a single item", () => {
    expect(neighborIndex(0, 1, 1)).toBe(0);
    expect(neighborIndex(0, 1, -1)).toBe(0);
  });
});

describe("commitOffset", () => {
  it("continues a leftward drag: the next flyer slides in from the right", () => {
    expect(commitOffset(-45, "next", 300)).toBe(255);
  });

  it("continues a rightward drag: the previous flyer slides in from the left", () => {
    expect(commitOffset(45, "previous", 300)).toBe(-255);
  });

  it("never inverts the travel direction of the release offset", () => {
    expect(commitOffset(-120, "next", 300)).toBe(180);
    expect(commitOffset(120, "previous", 300)).toBe(-180);
  });
});

describe("enterOffset", () => {
  it("starts a programmatic advance off the right edge", () => {
    expect(enterOffset("next", 300)).toBe(300);
  });

  it("starts a programmatic go-back off the left edge", () => {
    expect(enterOffset("previous", 300)).toBe(-300);
  });
});

describe("clampOffset", () => {
  it("keeps in-range offsets untouched", () => {
    expect(clampOffset(-120, 300)).toBe(-120);
    expect(clampOffset(0, 300)).toBe(0);
  });

  it("caps the drag at one slide width on both sides", () => {
    expect(clampOffset(-350, 300)).toBe(-300);
    expect(clampOffset(350, 300)).toBe(300);
  });
});
