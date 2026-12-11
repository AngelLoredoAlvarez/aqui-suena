import {
  BREAKPOINT_LG,
  BREAKPOINT_MD,
  BREAKPOINT_XL,
  CANVAS_PHONE,
  CANVAS_WIDE,
  layoutVariantForMedia,
  layoutVariantForWidth,
  pageCanvasWidth,
} from "@aqui-suena/config/breakpoints";
import { describe, expect, it } from "vitest";

describe("layoutVariantForWidth", () => {
  it("maps the design breakpoints to the shared variants", () => {
    expect(layoutVariantForWidth(390)).toBe("mobile");
    expect(layoutVariantForWidth(BREAKPOINT_MD - 1)).toBe("mobile");
    expect(layoutVariantForWidth(BREAKPOINT_MD)).toBe("tablet");
    expect(layoutVariantForWidth(BREAKPOINT_LG)).toBe("tablet");
    expect(layoutVariantForWidth(BREAKPOINT_XL - 1)).toBe("tablet");
    expect(layoutVariantForWidth(BREAKPOINT_XL)).toBe("web");
    expect(layoutVariantForWidth(CANVAS_WIDE)).toBe("web");
  });
});

describe("layoutVariantForMedia", () => {
  it("maps the Tamagui media flags to the shared variants", () => {
    expect(layoutVariantForMedia({ xl: true, md: true })).toBe("web");
    expect(layoutVariantForMedia({ xl: false, md: true })).toBe("tablet");
    expect(layoutVariantForMedia({ xl: false, md: false })).toBe("mobile");
    expect(layoutVariantForMedia({})).toBe("mobile");
  });
});

describe("pageCanvasWidth", () => {
  it("uses the phone canvas below the wide breakpoint and the wide canvas above it", () => {
    expect(pageCanvasWidth(false)).toBe(CANVAS_PHONE);
    expect(pageCanvasWidth(true)).toBe(CANVAS_WIDE);
  });
});
