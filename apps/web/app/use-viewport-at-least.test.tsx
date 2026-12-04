// @vitest-environment jsdom
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

type Listener = (event: MediaQueryListEvent) => void;

function stubMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<Listener>();
  const media = {
    get matches() {
      return matches;
    },
    addEventListener: vi.fn((_type: string, listener: Listener) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: Listener) => {
      listeners.delete(listener);
    }),
  };

  const matchMedia = vi.fn(() => media as unknown as MediaQueryList);
  vi.stubGlobal("matchMedia", matchMedia);

  return {
    matchMedia,
    media,
    change(next: boolean) {
      matches = next;
      listeners.forEach((listener) => {
        listener({} as MediaQueryListEvent);
      });
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

describe("useViewportAtLeast", () => {
  it("reports the initial match and reacts to media changes", () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const match = stubMatchMedia(true);
    const states: Array<boolean | null> = [];
    const root = createRoot(document.createElement("div"));

    function Probe() {
      states.push(useViewportAtLeast(768));
      return null;
    }

    act(() => {
      root.render(createElement(Probe));
    });

    expect(match.matchMedia).toHaveBeenCalledWith("(min-width: 768px)");
    expect(states.at(-1)).toBe(true);

    act(() => {
      match.change(false);
    });
    expect(states.at(-1)).toBe(false);

    act(() => {
      match.change(true);
    });
    expect(states.at(-1)).toBe(true);

    act(() => {
      root.unmount();
    });
    expect(match.media.removeEventListener).toHaveBeenCalled();
  });
});
