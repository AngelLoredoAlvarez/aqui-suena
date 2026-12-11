// @vitest-environment jsdom
import { useResponsive, type WebResponsiveState } from "@aqui-suena/web/app/use-responsive";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const media = vi.hoisted(() => ({ md: false, xl: false }));

vi.mock("tamagui", () => ({
  useMedia: () => media,
}));

afterEach(() => {
  delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

describe("useResponsive", () => {
  it("marks the viewport ready after mount and follows the media flags", () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    const states: WebResponsiveState[] = [];
    const root = createRoot(document.createElement("div"));

    function Probe({ tick }: { tick: number }) {
      states.push(useResponsive());

      return createElement("div", null, String(tick));
    }

    act(() => {
      root.render(createElement(Probe, { tick: 0 }));
    });

    expect(states.at(-1)).toMatchObject({ ready: true, isTablet: false, variant: "mobile" });

    media.md = true;
    act(() => {
      root.render(createElement(Probe, { tick: 1 }));
    });
    expect(states.at(-1)).toMatchObject({ ready: true, isTablet: true, variant: "tablet" });

    media.xl = true;
    act(() => {
      root.render(createElement(Probe, { tick: 2 }));
    });
    expect(states.at(-1)).toMatchObject({
      ready: true,
      isCompact: false,
      isTablet: false,
      isWide: true,
      isDesktop: true,
      variant: "web",
    });

    act(() => {
      root.unmount();
    });
  });
});
