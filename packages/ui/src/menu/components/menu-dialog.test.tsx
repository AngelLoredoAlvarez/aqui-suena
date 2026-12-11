// @vitest-environment jsdom

import { MenuDialog } from "@aqui-suena/ui/menu/components/menu-dialog";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("MenuDialog", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the panel and closes from the close button", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    expect(screen.getByTestId("menu-dialog")).toBeTruthy();
    expect(screen.getByText("Menú")).toBeTruthy();
    expect(screen.getByTestId("labs-card")).toBeTruthy();
    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByTestId("menu-dialog-panel").getAttribute("role")).toBe("dialog");

    fireEvent.click(screen.getByTestId("menu-dialog-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the backdrop and Escape", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-dialog-backdrop"));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("reports content from the dialog", () => {
    const onReport = vi.fn();

    renderWithProviders(<MenuDialog onClose={() => {}} onReport={onReport} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onReport).toHaveBeenCalledTimes(1);
  });
});
