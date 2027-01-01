// @vitest-environment jsdom

import { useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useAuthCountdown", () => {
  it("counts down once per second and stops at zero", () => {
    const { result } = renderHook(() => useAuthCountdown(65));

    expect(result.current).toEqual({ remaining: 65, formatted: "1:05" });

    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(result.current).toEqual({ remaining: 63, formatted: "1:03" });

    act(() => {
      vi.advanceTimersByTime(70_000);
    });
    expect(result.current).toEqual({ remaining: 0, formatted: "0:00" });
  });

  it("does not tick while inactive", () => {
    const { result } = renderHook(() => useAuthCountdown(30, false));

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(result.current.remaining).toBe(30);
  });

  it("restarts from the initial value when the reset key changes", () => {
    const { result, rerender } = renderHook(
      ({ resetKey }) => useAuthCountdown(20, true, resetKey),
      { initialProps: { resetKey: 0 } },
    );

    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current.remaining).toBe(17);

    rerender({ resetKey: 1 });

    expect(result.current.remaining).toBe(20);
  });
});
