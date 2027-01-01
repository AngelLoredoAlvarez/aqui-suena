// @vitest-environment jsdom

import { LocaleProvider } from "@aqui-suena/ui/i18n";
import { getDictionary } from "@aqui-suena/ui/i18n/locales";
import { AssistantButton } from "@aqui-suena/ui/player-landing/components/header/assistant-button";
import { IconButton } from "@aqui-suena/ui/player-landing/components/header/icon-button";
import { LanguageButton } from "@aqui-suena/ui/player-landing/components/header/language-button";
import { UiProvider } from "@aqui-suena/ui/shared";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
});

describe("IconButton", () => {
  it("renders the menu icon with the given label and testID", () => {
    renderWithProviders(<IconButton testID="landing-menu" label="Open menu" icon="menu" />);

    expect(screen.getByRole("button", { name: "Open menu" })).toBeTruthy();
    expect(screen.getByTestId("landing-menu")).toBeTruthy();
  });

  it("renders the sun icon for the theme toggle", () => {
    renderWithProviders(<IconButton testID="landing-theme" label="Change theme" icon="sun" />);

    expect(screen.getByRole("button", { name: "Change theme" })).toBeTruthy();
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    renderWithProviders(
      <IconButton testID="landing-menu" label="Open menu" icon="menu" onPress={onPress} />,
    );

    fireEvent.click(screen.getByTestId("landing-menu"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("AssistantButton", () => {
  it("renders a compact icon-only button with the assistant aria label", () => {
    renderWithProviders(<AssistantButton compact onPress={() => {}} />, { locale: "en" });

    const button = screen.getByRole("button", { name: "AI business assistant" });
    expect(button.getAttribute("data-testid")).toBe("landing-assistant");
    expect(screen.queryByText("Assistant")).toBeNull();
  });

  it("renders the labeled button when not compact", () => {
    renderWithProviders(<AssistantButton compact={false} onPress={() => {}} />, { locale: "en" });

    expect(screen.getByRole("button", { name: "AI business assistant" })).toBeTruthy();
    expect(screen.getByText("Assistant")).toBeTruthy();
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    renderWithProviders(<AssistantButton compact onPress={onPress} />, { locale: "en" });

    fireEvent.click(screen.getByTestId("landing-assistant"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

function renderLanguageButton(
  locale: "es" | "en" = "es",
  onChange: (locale: "es" | "en") => void = () => {},
) {
  return render(
    <UiProvider>
      <LocaleProvider locale={locale} dictionary={getDictionary(locale)} onChange={onChange}>
        <LanguageButton />
      </LocaleProvider>
    </UiProvider>,
  );
}

describe("LanguageButton", () => {
  it("names the visible locale in the accessible label", () => {
    renderLanguageButton("es");

    const trigger = screen.getByTestId("landing-language");
    expect(trigger.getAttribute("aria-label")).toBe("Idioma: ES. Cambiar idioma");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.textContent).toContain("ES");
  });

  it("uses the active language for the accessible label", () => {
    renderLanguageButton("en");

    expect(screen.getByTestId("landing-language").getAttribute("aria-label")).toBe(
      "Language: EN. Change language",
    );
  });

  it("shows EN under the en locale", () => {
    renderLanguageButton("en");

    expect(screen.getByTestId("landing-language").textContent).toContain("EN");
  });

  it("switches language from the menu", async () => {
    const onChange = vi.fn();
    renderLanguageButton("es", onChange);

    fireEvent.click(screen.getByTestId("landing-language"));

    const english = await screen.findByTestId("landing-language-en");
    fireEvent.click(english);

    expect(onChange).toHaveBeenCalledWith("en");
    expect(screen.queryByTestId("landing-language-menu")).toBeNull();
  });

  it("closes the menu with Escape and outside pointer presses", () => {
    renderLanguageButton("es");

    fireEvent.click(screen.getByTestId("landing-language"));
    expect(screen.getByTestId("landing-language-menu")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("landing-language-menu")).toBeNull();

    fireEvent.click(screen.getByTestId("landing-language"));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByTestId("landing-language-menu")).toBeNull();
    expect(screen.getByTestId("landing-language").getAttribute("aria-expanded")).toBe("false");
  });
});
