// @vitest-environment jsdom

import { SharedButton } from "@aqui-suena/ui/shared/button";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Icon } from "@aqui-suena/ui/shared/icon";
import { UiProvider } from "@aqui-suena/ui/shared/provider";
import { ThemeToggleButton } from "@aqui-suena/ui/shared/theme-toggle-button";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

let seenQueryClient: QueryClient | null = null;

function QueryClientProbe() {
  seenQueryClient = useQueryClient();
  return null;
}

afterEach(() => {
  cleanup();
  seenQueryClient = null;
});

describe("SharedButton", () => {
  it("renders the title and uses it as the accessible label", () => {
    renderWithProviders(<SharedButton title="Click me" />);

    expect(screen.getByRole("button", { name: "Click me" })).toBeTruthy();
  });

  it("uses the accessibility label when provided", () => {
    renderWithProviders(<SharedButton title="Click me" accessibilityLabel="Do the thing" />);

    expect(screen.getByRole("button", { name: "Do the thing" })).toBeTruthy();
    expect(screen.getByText("Click me")).toBeTruthy();
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    renderWithProviders(<SharedButton title="Click me" onPress={onPress} />);

    fireEvent.click(screen.getByRole("button", { name: "Click me" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("FittedLabel", () => {
  it("renders its text", () => {
    renderWithProviders(<FittedLabel text="Confirmar contraseña" />);

    expect(screen.getByText("Confirmar contraseña")).not.toBeNull();
  });

  it("shrinks the font when the available width is narrow", () => {
    renderWithProviders(<FittedLabel text="Confirmar contraseña" availableWidth={70} />);

    const fontSize = Number.parseInt(
      getComputedStyle(screen.getByText("Confirmar contraseña")).fontSize,
      10,
    );

    expect(fontSize).toBeLessThan(13);
    expect(fontSize).toBeGreaterThanOrEqual(10);
  });
});

describe("Icon", () => {
  it("renders an svg marked decorative", () => {
    const { container } = renderWithProviders(<Icon name="search" />);

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders the password visibility icons", () => {
    for (const name of ["eye", "eye-off"] as const) {
      cleanup();

      const { container } = renderWithProviders(<Icon name={name} />);
      const svg = container.querySelector("svg");

      expect(svg).not.toBeNull();
      expect(svg?.querySelectorAll("path").length).toBeGreaterThan(0);
    }
  });

  it("renders the log-out icon", () => {
    const { container } = renderWithProviders(<Icon name="log-out" />);
    const svg = container.querySelector("svg");

    expect(svg).not.toBeNull();
    expect(svg?.querySelectorAll("path").length).toBeGreaterThan(0);
  });

  it("applies the requested size", () => {
    const { container } = renderWithProviders(<Icon name="menu" size={22} />);

    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("22");
    expect(svg?.getAttribute("height")).toBe("22");
  });
});

describe("ThemeToggleButton", () => {
  it("offers the sun while Noche is active", () => {
    renderWithProviders(<ThemeToggleButton />, { theme: "noche" });

    expect(screen.getByTestId("landing-theme").querySelector("circle")).not.toBeNull();
  });

  it("offers the moon while Brasa is active", () => {
    renderWithProviders(<ThemeToggleButton />, { theme: "brasa" });

    expect(screen.getByTestId("landing-theme").querySelector("circle")).toBeNull();
  });
});

describe("UiProvider query client", () => {
  it("uses the client passed by the app", () => {
    const provided = new QueryClient();

    render(
      <UiProvider queryClient={provided}>
        <QueryClientProbe />
      </UiProvider>,
    );

    expect(seenQueryClient).toBe(provided);
  });

  it("creates a fallback client when none is provided", () => {
    render(
      <UiProvider>
        <QueryClientProbe />
      </UiProvider>,
    );

    expect(seenQueryClient).toBeInstanceOf(QueryClient);
  });
});
