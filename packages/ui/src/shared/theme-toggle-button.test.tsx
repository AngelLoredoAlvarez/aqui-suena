// @vitest-environment jsdom

import { ThemeToggleButton } from "@aqui-suena/ui/shared/theme-toggle-button";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("ThemeToggleButton", () => {
  afterEach(() => {
    cleanup();
  });

  it("offers the sun while Noche is active", () => {
    renderWithProviders(<ThemeToggleButton />, { theme: "noche" });

    expect(screen.getByTestId("landing-theme").querySelector("circle")).not.toBeNull();
  });

  it("offers the moon while Brasa is active", () => {
    renderWithProviders(<ThemeToggleButton />, { theme: "brasa" });

    expect(screen.getByTestId("landing-theme").querySelector("circle")).toBeNull();
  });
});
