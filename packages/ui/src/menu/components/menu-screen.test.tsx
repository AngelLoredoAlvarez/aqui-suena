// @vitest-environment jsdom

import { MenuScreen } from "@aqui-suena/ui/menu/components/menu-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("MenuScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the menu title and guest actions", () => {
    renderWithProviders(<MenuScreen onReport={() => {}} />, { locale: "es" });

    expect(screen.getByTestId("menu-screen")).toBeTruthy();
    expect(screen.getByText("Menú")).toBeTruthy();
    expect(screen.getByTestId("labs-card")).toBeTruthy();
    expect(screen.getByText("Software a medida")).toBeTruthy();
    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
  });

  it("reports content from the menu", () => {
    const onReport = vi.fn();

    renderWithProviders(<MenuScreen onReport={onReport} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onReport).toHaveBeenCalledTimes(1);
  });
});
