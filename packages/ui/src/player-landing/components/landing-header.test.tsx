// @vitest-environment jsdom

import { LandingHeader } from "@aqui-suena/ui/player-landing/components/landing-header";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("LandingHeader", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the compact mobile variant with search and theme icon buttons", () => {
    renderWithProviders(<LandingHeader variant="mobile" />, { locale: "en" });

    expect(screen.getByTestId("landing-header")).toBeTruthy();
    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(screen.getByTestId("landing-assistant")).toBeTruthy();
    expect(screen.getByTestId("landing-language")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
    expect(screen.queryByText("Aquí Suena")).toBeNull();
    expect(screen.queryByTestId("landing-brand-mark")).toBeNull();
  });

  it("renders the screen mobile header with back, title and theme instead of search", () => {
    const onBack = vi.fn();

    renderWithProviders(<LandingHeader variant="mobile" onBack={onBack} />, { locale: "en" });

    expect(screen.getByTestId("landing-header")).toBeTruthy();
    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.queryByTestId("landing-search")).toBeNull();
    expect(screen.queryByTestId("landing-assistant")).toBeNull();
    expect(screen.getByTestId("landing-language")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();

    fireEvent.click(screen.getByTestId("landing-back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("hides the assistant entry point when the global switch is off", () => {
    renderWithProviders(<LandingHeader variant="mobile" assistantEnabled={false} />, {
      locale: "en",
    });
    renderWithProviders(<LandingHeader variant="web" assistantEnabled={false} />, { locale: "en" });

    expect(screen.queryByTestId("landing-assistant")).toBeNull();
  });

  it("renders the web variant with the app title, theme toggle and my-businesses button", () => {
    renderWithProviders(<LandingHeader variant="web" />, { locale: "en" });

    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByTestId("landing-brand-mark")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-my-businesses")).toBeTruthy();
    expect(screen.queryByTestId("landing-menu")).toBeNull();
  });

  it("renders the tablet variant with the app title, theme toggle and a menu button", () => {
    renderWithProviders(<LandingHeader variant="tablet" />, { locale: "en" });

    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByTestId("landing-brand-mark")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
    expect(screen.queryByTestId("landing-my-businesses")).toBeNull();
  });

  it("opens search and the menu from the mobile variant", () => {
    const onOpenSearch = vi.fn();
    const onOpenMenu = vi.fn();
    renderWithProviders(
      <LandingHeader variant="mobile" onOpenSearch={onOpenSearch} onOpenMenu={onOpenMenu} />,
      { locale: "en" },
    );

    fireEvent.click(screen.getByTestId("landing-search"));
    fireEvent.click(screen.getByTestId("landing-menu"));

    expect(onOpenSearch).toHaveBeenCalledTimes(1);
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });

  it("toggles the shared theme from the header", () => {
    const onThemeChange = vi.fn();
    renderWithProviders(<LandingHeader variant="web" />, {
      locale: "en",
      theme: "noche",
      onThemeChange,
    });

    fireEvent.click(screen.getByTestId("landing-theme"));

    expect(onThemeChange).toHaveBeenCalledWith("brasa");
  });

  it("forwards the assistant and my-businesses callbacks in the web variant", () => {
    const onOpenAssistant = vi.fn();
    const onOpenMyBusinesses = vi.fn();
    renderWithProviders(
      <LandingHeader
        variant="web"
        onOpenAssistant={onOpenAssistant}
        onOpenMyBusinesses={onOpenMyBusinesses}
      />,
      { locale: "en" },
    );

    fireEvent.click(screen.getByTestId("landing-assistant"));
    fireEvent.click(screen.getByTestId("landing-my-businesses"));

    expect(onOpenAssistant).toHaveBeenCalledTimes(1);
    expect(onOpenMyBusinesses).toHaveBeenCalledTimes(1);
  });
});
