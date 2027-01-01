// @vitest-environment jsdom

import { useMenuController } from "@aqui-suena/ui/menu/use-menu-controller";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

describe("useMenuController", () => {
  it("toggles the overlay open and closed", () => {
    const { result } = renderHook(() =>
      useMenuController({ isOverlay: true, pathname: "/", onNavigate: vi.fn() }),
    );

    act(() => result.current.toggle());
    expect(result.current.open).toBe(true);

    act(() => result.current.close());
    expect(result.current.open).toBe(false);

    act(() => result.current.toggle());
    act(() => result.current.toggle());
    expect(result.current.open).toBe(false);
  });

  it("navigates between /menu and / on non-overlay layouts", () => {
    const onNavigate = vi.fn();
    const { result, rerender } = renderHook(
      ({ pathname }) => useMenuController({ isOverlay: false, pathname, onNavigate }),
      { initialProps: { pathname: "/" } },
    );

    act(() => result.current.toggle());
    expect(onNavigate).toHaveBeenLastCalledWith("/menu");
    expect(result.current.open).toBe(false);

    rerender({ pathname: "/menu" });

    act(() => result.current.toggle());
    expect(onNavigate).toHaveBeenLastCalledWith("/");
  });

  it("closes the overlay when the route changes", () => {
    const { result, rerender } = renderHook(
      ({ pathname }) => useMenuController({ isOverlay: true, pathname, onNavigate: vi.fn() }),
      { initialProps: { pathname: "/" } },
    );

    act(() => result.current.toggle());
    expect(result.current.open).toBe(true);

    rerender({ pathname: "/business" });

    expect(result.current.open).toBe(false);
  });
});
