// @vitest-environment jsdom

import { LandingHeader } from "@aqui-suena/ui/player-landing/components/landing-header";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("LandingHeader", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the compact mobile variant with search left of the assistant", () => {
    renderWithProviders(<LandingHeader variant="mobile" />, { locale: "en" });

    expect(screen.getByTestId("landing-header")).toBeTruthy();
    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(screen.getByTestId("landing-assistant")).toBeTruthy();
    expect(screen.getByTestId("landing-language")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
    expect(screen.queryByText("Aquí Suena")).toBeNull();
    expect(screen.queryByTestId("landing-brand-mark")).toBeNull();

    const search = screen.getByTestId("landing-search");
    const assistant = screen.getByTestId("landing-assistant");

    expect(
      search.compareDocumentPosition(assistant) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renders the screen mobile header with back, brand, search left of assistant", () => {
    const onBack = vi.fn();
    const onOpenHome = vi.fn();
    const onOpenSearch = vi.fn();
    const onOpenAssistant = vi.fn();

    renderWithProviders(
      <LandingHeader
        variant="mobile"
        onBack={onBack}
        onOpenHome={onOpenHome}
        onOpenSearch={onOpenSearch}
        onOpenAssistant={onOpenAssistant}
      />,
      { locale: "en" },
    );

    expect(screen.getByTestId("landing-header")).toBeTruthy();
    expect(screen.queryByText("Aquí Suena")).toBeNull();
    expect(screen.getByTestId("landing-back")).toBeTruthy();
    expect(screen.getByTestId("landing-brand")).toBeTruthy();
    expect(screen.getByTestId("landing-brand-mark")).toBeTruthy();
    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(screen.getByTestId("landing-assistant")).toBeTruthy();
    expect(screen.getByTestId("landing-language")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();

    const back = screen.getByTestId("landing-back");
    const brand = screen.getByTestId("landing-brand");
    const search = screen.getByTestId("landing-search");
    const assistant = screen.getByTestId("landing-assistant");
    const language = screen.getByTestId("landing-language");

    expect(brand.getAttribute("aria-label")).toBe("Go home");
    expect(back.compareDocumentPosition(brand) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(brand.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      search.compareDocumentPosition(assistant) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      assistant.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(back);
    fireEvent.click(brand);
    fireEvent.click(search);
    fireEvent.click(assistant);

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onOpenHome).toHaveBeenCalledTimes(1);
    expect(onOpenSearch).toHaveBeenCalledTimes(1);
    expect(onOpenAssistant).toHaveBeenCalledTimes(1);
  });

  it("hides the assistant entry point when the global switch is off", () => {
    renderWithProviders(<LandingHeader variant="mobile" assistantEnabled={false} />, {
      locale: "en",
    });
    renderWithProviders(<LandingHeader variant="web" assistantEnabled={false} />, { locale: "en" });

    expect(screen.queryByTestId("landing-assistant")).toBeNull();
  });

  it("hides the theme toggle when a focused screen asks for it", () => {
    renderWithProviders(<LandingHeader variant="mobile" showThemeToggle={false} />, {
      locale: "en",
    });

    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(screen.queryByTestId("landing-theme")).toBeNull();
  });

  it("hides the compact mobile search icon when showSearch is false", () => {
    renderWithProviders(<LandingHeader variant="mobile" showSearch={false} />, {
      locale: "en",
    });

    expect(screen.queryByTestId("landing-search")).toBeNull();
  });

  it.each(["mobile", "tablet", "web"] as const)(
    "hides the search icon on the %s variant with a back button when showSearch is false",
    (variant) => {
      renderWithProviders(
        <LandingHeader variant={variant} onBack={() => {}} showSearch={false} />,
        { locale: "en" },
      );

      expect(screen.queryByTestId("landing-search")).toBeNull();
    },
  );

  it.each(["tablet", "web"] as const)(
    "renders the back control on %s when showBack is enabled",
    (variant) => {
      const onBack = vi.fn();

      renderWithProviders(<LandingHeader variant={variant} onBack={onBack} showBack={true} />, {
        locale: "en",
      });

      fireEvent.click(screen.getByTestId("landing-back"));

      expect(onBack).toHaveBeenCalledOnce();
    },
  );

  it.each(["tablet", "web"] as const)("hides the back control on %s by default", (variant) => {
    renderWithProviders(<LandingHeader variant={variant} onBack={() => {}} />, {
      locale: "en",
    });

    expect(screen.queryByTestId("landing-back")).toBeNull();
  });

  it("renders the web variant with the app title, theme toggle and menu button", () => {
    renderWithProviders(<LandingHeader variant="web" />, { locale: "en" });

    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByTestId("landing-brand-mark")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
    expect(screen.queryByTestId("landing-my-businesses")).toBeNull();
    expect(screen.queryByTestId("landing-search")).toBeNull();
  });

  it("renders the tablet variant with the app title, theme toggle and a menu button", () => {
    renderWithProviders(<LandingHeader variant="tablet" />, { locale: "en" });

    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByTestId("landing-brand-mark")).toBeTruthy();
    expect(screen.getByTestId("landing-theme")).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
    expect(screen.queryByTestId("landing-my-businesses")).toBeNull();
    expect(screen.queryByTestId("landing-search")).toBeNull();
  });

  it.each(["tablet", "web"] as const)(
    "adds the landing search before the assistant on non-landing %s headers",
    (variant) => {
      const onOpenSearch = vi.fn();

      renderWithProviders(
        <LandingHeader
          variant={variant}
          onBack={() => {}}
          onOpenSearch={onOpenSearch}
          onOpenAssistant={() => {}}
        />,
        { locale: "en" },
      );

      const search = screen.getByTestId("landing-search");
      const assistant = screen.getByTestId("landing-assistant");

      expect(
        search.compareDocumentPosition(assistant) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();

      fireEvent.click(search);

      expect(onOpenSearch).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["tablet", "web"] as const)("navigates home from the %s brand", (variant) => {
    const onOpenHome = vi.fn();

    renderWithProviders(<LandingHeader variant={variant} onOpenHome={onOpenHome} />, {
      locale: "en",
    });

    const brand = screen.getByTestId("landing-brand");

    expect(brand.getAttribute("aria-label")).toBe("Go home");

    fireEvent.click(brand);

    expect(onOpenHome).toHaveBeenCalledTimes(1);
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

  it("forwards the assistant and menu callbacks in the web variant", () => {
    const onOpenAssistant = vi.fn();
    const onOpenMenu = vi.fn();
    renderWithProviders(
      <LandingHeader variant="web" onOpenAssistant={onOpenAssistant} onOpenMenu={onOpenMenu} />,
      { locale: "en" },
    );

    fireEvent.click(screen.getByTestId("landing-assistant"));
    fireEvent.click(screen.getByTestId("landing-menu"));

    expect(onOpenAssistant).toHaveBeenCalledTimes(1);
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });
});
