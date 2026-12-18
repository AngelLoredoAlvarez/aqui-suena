import { CANVAS_PHONE, CANVAS_WIDE } from "@aqui-suena/config/breakpoints";
import {
  getNameFontSize,
  getResponsiveCarouselMaxW,
  getResponsiveFlyerWidth,
  getViewBusinessFontSize,
  getViewBusinessLabelWidth,
} from "@aqui-suena/ui/ads-carousel/utils/responsive";
import { describe, expect, it } from "vitest";

describe("getResponsiveCarouselMaxW", () => {
  it("returns the phone canvas below the wide layout", () => {
    expect(getResponsiveCarouselMaxW({ md: false, lg: false, xl: false })).toBe(CANVAS_PHONE);
  });

  it("fills the wide column from md up", () => {
    expect(getResponsiveCarouselMaxW({ md: true, lg: false, xl: false })).toBe(CANVAS_WIDE);
    expect(getResponsiveCarouselMaxW({ md: true, lg: true, xl: false })).toBe(CANVAS_WIDE);
    expect(getResponsiveCarouselMaxW({ md: true, lg: true, xl: true })).toBe(CANVAS_WIDE);
  });
});

describe("getNameFontSize", () => {
  it("is 22 on mobile", () => {
    expect(getNameFontSize({ md: false, lg: false, xl: false })).toBe(22);
  });

  it("is 24 on tablet", () => {
    expect(getNameFontSize({ md: true, lg: false, xl: false })).toBe(24);
    expect(getNameFontSize({ md: true, lg: true, xl: false })).toBe(24);
  });

  it("is 26 on web", () => {
    expect(getNameFontSize({ md: true, lg: true, xl: true })).toBe(26);
  });
});

describe("getViewBusinessFontSize", () => {
  it("is 15 on mobile", () => {
    expect(getViewBusinessFontSize({ md: false, lg: false, xl: false })).toBe(15);
  });

  it("is 16 on tablet", () => {
    expect(getViewBusinessFontSize({ md: true, lg: false, xl: false })).toBe(16);
    expect(getViewBusinessFontSize({ md: true, lg: true, xl: false })).toBe(16);
  });

  it("is 17 on web", () => {
    expect(getViewBusinessFontSize({ md: true, lg: true, xl: true })).toBe(17);
  });
});

describe("getViewBusinessLabelWidth", () => {
  it("reserves the wide button paddings, icon and gap", () => {
    expect(getViewBusinessLabelWidth(600, true)).toBe(490);
  });

  it("reserves the compact button paddings, icon and gap", () => {
    expect(getViewBusinessLabelWidth(CANVAS_PHONE, false)).toBe(288);
  });

  it("returns undefined before the panel is measured", () => {
    expect(getViewBusinessLabelWidth(undefined, true)).toBeUndefined();
    expect(getViewBusinessLabelWidth(0, false)).toBeUndefined();
  });

  it("never returns a negative width", () => {
    expect(getViewBusinessLabelWidth(50, false)).toBe(1);
  });
});

describe("getResponsiveFlyerWidth", () => {
  it("is undefined on mobile (flyer fills width)", () => {
    expect(getResponsiveFlyerWidth({ md: false, lg: false, xl: false })).toBeUndefined();
  });

  it("is 330 on tablet (md and lg)", () => {
    expect(getResponsiveFlyerWidth({ md: true, lg: false, xl: false })).toBe(330);
    expect(getResponsiveFlyerWidth({ md: true, lg: true, xl: false })).toBe(330);
  });

  it("is 480 on web (xl)", () => {
    expect(getResponsiveFlyerWidth({ md: true, lg: true, xl: true })).toBe(480);
  });
});
