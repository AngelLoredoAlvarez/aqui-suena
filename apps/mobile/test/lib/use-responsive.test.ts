// @vitest-environment jsdom
import { BREAKPOINT_MD, BREAKPOINT_XL } from "@aqui-suena/config/breakpoints";
import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { renderHook } from "@testing-library/react";
import { useWindowDimensions } from "react-native";
import { describe, expect, it, vi } from "vitest";

function viewport(width: number): void {
  vi.mocked(useWindowDimensions).mockReturnValue({ width, height: 900, scale: 1, fontScale: 1 });
}

describe("useResponsive", () => {
  it("maps the window width to the shared layout variants", () => {
    viewport(375);
    expect(renderHook(() => useResponsive()).result.current).toEqual({
      isCompact: true,
      isTablet: false,
      isWide: false,
      isDesktop: false,
      variant: "mobile",
    });

    viewport(BREAKPOINT_MD);
    expect(renderHook(() => useResponsive()).result.current).toEqual({
      isCompact: false,
      isTablet: true,
      isWide: true,
      isDesktop: false,
      variant: "tablet",
    });

    viewport(BREAKPOINT_XL);
    expect(renderHook(() => useResponsive()).result.current).toEqual({
      isCompact: false,
      isTablet: false,
      isWide: true,
      isDesktop: true,
      variant: "web",
    });
  });
});
