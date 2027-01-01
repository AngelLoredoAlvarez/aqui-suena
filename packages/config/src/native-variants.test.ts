import {
  BREAKPOINT_LG,
  BREAKPOINT_MD,
  BREAKPOINT_XL,
  BREAKPOINT_XXL,
} from "@aqui-suena/config/breakpoints";
import { fonts as webFonts } from "@aqui-suena/config/tamagui-fonts";
import { fonts as nativeFonts } from "@aqui-suena/config/tamagui-fonts.native";
import { media as webMedia } from "@aqui-suena/config/tamagui-media";
import { media as nativeMedia } from "@aqui-suena/config/tamagui-media.native";
import { v5SystemFontLineHeight, v5SystemFontSizes } from "@tamagui/create-system-font";
import { describe, expect, it } from "vitest";

// The native entry points resolve through the `react-native` export condition,
// which vitest does not apply, so they are imported by their explicit `.native`
// path. These tests pin how each native variant differs from the web one.

describe("native media", () => {
  it("disables pointer and hover queries", () => {
    expect(nativeMedia.touchable).toEqual({ minWidth: 0 });
    expect(nativeMedia.hoverable).toEqual({ maxWidth: 0 });
    expect(webMedia.touchable).toEqual({ pointer: "coarse" });
  });

  it("keeps the shared breakpoints with a one pixel non-overlap gap", () => {
    expect(nativeMedia.md).toEqual({ minWidth: BREAKPOINT_MD });
    expect(nativeMedia.lg).toEqual({ minWidth: BREAKPOINT_LG });
    expect(nativeMedia.xl).toEqual({ minWidth: BREAKPOINT_XL });
    expect(nativeMedia.xxl).toEqual({ minWidth: BREAKPOINT_XXL });
    expect(nativeMedia["max-md"]).toEqual({ maxWidth: BREAKPOINT_MD - 1 });
    expect(nativeMedia["max-lg"]).toEqual({ maxWidth: BREAKPOINT_LG - 1 });
    expect(nativeMedia["max-xl"]).toEqual({ maxWidth: BREAKPOINT_XL - 1 });
    expect(nativeMedia["max-xxl"]).toEqual({ maxWidth: BREAKPOINT_XXL - 1 });
    expect(nativeMedia["height-lg"]).toEqual({ minHeight: BREAKPOINT_LG });
  });
});

describe("native fonts", () => {
  it("pins every size and line height to pixel values", () => {
    expect(nativeFonts.body.size[1]).toBe(`${v5SystemFontSizes[1]}px`);
    expect(nativeFonts.body.lineHeight[1]).toBe(
      `${v5SystemFontLineHeight(v5SystemFontSizes[1] ?? 0)}px`,
    );
    expect(nativeFonts.heading.size[6]).toBe(`${v5SystemFontSizes[6]}px`);
  });

  it("uses a tighter heading line height than the web variant", () => {
    expect(nativeFonts.heading.lineHeight[6]).toBe(
      `${Math.round((v5SystemFontSizes[6] ?? 0) * 1.2)}px`,
    );
    expect(webFonts.heading.lineHeight[6]).toBe(
      `${Math.round((v5SystemFontSizes[6] ?? 0) * 1.12 + 5)}px`,
    );
    expect(nativeFonts.body.lineHeight).toEqual(webFonts.body.lineHeight);
  });
});
