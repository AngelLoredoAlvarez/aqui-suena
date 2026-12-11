// @vitest-environment jsdom

import { useMenuController } from "@aqui-suena/ui/menu/use-menu-controller";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

type ControllerProps = {
  isOverlay: boolean;
  pathname: string;
  onNavigate: (path: string) => void;
};

describe("useMenuController", () => {
  it("navigates to the menu screen from a compact header and home from the menu route", () => {
    const onNavigate = vi.fn();

    const { result, rerender, unmount } = renderHook(
      (props: ControllerProps) => useMenuController(props),
      { initialProps: { isOverlay: false, pathname: "/business", onNavigate } },
    );

    act(() => {
      result.current.toggle();
    });
    expect(onNavigate).toHaveBeenLastCalledWith("/menu");

    rerender({ isOverlay: false, pathname: "/menu", onNavigate });

    act(() => {
      result.current.toggle();
    });
    expect(onNavigate).toHaveBeenLastCalledWith("/");
    expect(result.current.open).toBe(false);

    unmount();
  });

  it("opens and closes the overlay on wide headers and resets on navigation", () => {
    const onNavigate = vi.fn();

    const { result, rerender, unmount } = renderHook(
      (props: ControllerProps) => useMenuController(props),
      { initialProps: { isOverlay: true, pathname: "/business", onNavigate } },
    );

    expect(result.current.open).toBe(false);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.open).toBe(true);
    expect(onNavigate).not.toHaveBeenCalled();

    act(() => {
      result.current.close();
    });
    expect(result.current.open).toBe(false);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.open).toBe(true);

    rerender({ isOverlay: true, pathname: "/product", onNavigate });
    expect(result.current.open).toBe(false);

    unmount();
  });
});
