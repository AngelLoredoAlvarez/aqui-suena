// @vitest-environment jsdom

import { FlyerLightboxMenu } from "@aqui-suena/ui/flyer-lightbox/lightbox-menu";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

function renderMenu(overrides: Partial<Parameters<typeof FlyerLightboxMenu>[0]> = {}) {
  return renderWithProviders(
    <FlyerLightboxMenu
      scale={1}
      bottom={0}
      busy={false}
      saveLabel="Save flyer"
      onZoomIn={() => {}}
      onZoomOut={() => {}}
      onReset={() => {}}
      onSave={() => {}}
      {...overrides}
    />,
    { locale: "en" },
  );
}

describe("FlyerLightboxMenu", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the four actions without a share handler", () => {
    renderMenu();

    expect(screen.getByRole("button", { name: "Zoom in" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset zoom" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save flyer" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Share flyer" })).toBeNull();
  });

  it("renders the share action when a share handler is provided", () => {
    renderMenu({ onShare: () => {} });

    expect(screen.getByRole("button", { name: "Share flyer" })).toBeTruthy();
  });

  it("disables zoom out and reset at the minimum scale", () => {
    renderMenu({ scale: 1 });

    expect(
      screen.getByRole("button", { name: "Zoom out" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Reset zoom" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Zoom in" }).getAttribute("disabled")).toBeNull();
  });

  it("disables zoom in at the maximum scale", () => {
    renderMenu({ scale: 3 });

    expect(screen.getByRole("button", { name: "Zoom in" }).getAttribute("disabled")).not.toBeNull();
  });

  it("disables save and share while busy", () => {
    renderMenu({ busy: true, onShare: () => {} });

    expect(
      screen.getByRole("button", { name: "Save flyer" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Share flyer" }).getAttribute("disabled"),
    ).not.toBeNull();
  });

  it("calls the matching callback when an enabled action is pressed", () => {
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onReset = vi.fn();
    const onSave = vi.fn();
    const onShare = vi.fn();

    renderMenu({ scale: 2, onZoomIn, onZoomOut, onReset, onSave, onShare });

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Save flyer" }));
    fireEvent.click(screen.getByRole("button", { name: "Share flyer" }));

    expect(onZoomIn).toHaveBeenCalledTimes(1);
    expect(onZoomOut).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onShare).toHaveBeenCalledTimes(1);
  });
});
