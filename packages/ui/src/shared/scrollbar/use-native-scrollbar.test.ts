// @vitest-environment jsdom
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

function scrollEvent(offset: number, content: number, viewport: number) {
  return {
    nativeEvent: {
      contentOffset: { y: offset },
      contentSize: { height: content },
      layoutMeasurement: { height: viewport },
    },
  } as never;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useNativeScrollbar", () => {
  it("shows the thumb while scrolling and hides it after the delay", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useNativeScrollbar());

    act(() => {
      result.current.handlers.onLayout({ nativeEvent: { layout: { height: 100 } } } as never);
      result.current.handlers.onContentSizeChange(0, 300);
    });

    expect(result.current.geometry.visible).toBe(true);
    expect(result.current.visible).toBe(false);

    act(() => {
      result.current.handlers.onScroll(scrollEvent(100, 300, 100));
    });

    expect(result.current.visible).toBe(true);

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(result.current.visible).toBe(false);
  });

  it("stays hidden when the content fits", () => {
    const { result } = renderHook(() => useNativeScrollbar());

    act(() => {
      result.current.handlers.onLayout({ nativeEvent: { layout: { height: 300 } } } as never);
      result.current.handlers.onContentSizeChange(0, 200);
      result.current.handlers.onScroll(scrollEvent(0, 200, 300));
    });

    expect(result.current.geometry.visible).toBe(false);
    expect(result.current.visible).toBe(false);
  });
});
