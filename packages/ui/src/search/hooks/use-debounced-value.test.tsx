// @vitest-environment jsdom

import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("useDebouncedValue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the initial value immediately", () => {
    const { result } = renderHook(() => useDebouncedValue("casa", 300));

    expect(result.current).toBe("casa");
  });

  it("updates only after the delay", () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: "casa" },
    });

    rerender({ value: "casa rosa" });

    expect(result.current).toBe("casa");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current).toBe("casa rosa");
  });

  it("commits only the last value of a burst", () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: "" },
    });

    rerender({ value: "c" });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    rerender({ value: "co" });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    rerender({ value: "com" });
    act(() => {
      vi.advanceTimersByTime(299);
    });

    expect(result.current).toBe("");

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe("com");
  });
});
