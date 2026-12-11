import {
  contentTopPadding,
  landingShellTopPadding,
  landingTopPadding,
} from "@aqui-suena/ui/player-landing/utils/player-spacing";
import { describe, expect, it } from "vitest";

describe("contentTopPadding", () => {
  it("uses 12 below web and 20 on web", () => {
    expect(contentTopPadding(false)).toBe(12);
    expect(contentTopPadding(true)).toBe(20);
  });
});

describe("landingTopPadding", () => {
  it("matches the dock margin on top and the content gap below", () => {
    expect(landingTopPadding("top", false)).toBe(12);
    expect(landingTopPadding("top", true)).toBe(12);
    expect(landingTopPadding("bottom", false)).toBe(12);
    expect(landingTopPadding("bottom", true)).toBe(20);
  });
});

describe("landingShellTopPadding", () => {
  it("keeps the designed top margin on mobile and tablet", () => {
    expect(landingShellTopPadding(0, false)).toBe(8);
    expect(landingShellTopPadding(24, false)).toBe(32);
  });

  it("removes the top margin on the web layout", () => {
    expect(landingShellTopPadding(0, true)).toBe(0);
    expect(landingShellTopPadding(24, true)).toBe(24);
  });
});
