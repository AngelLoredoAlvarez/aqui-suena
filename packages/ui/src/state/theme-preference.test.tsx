// @vitest-environment jsdom

import { ThemePreferenceProvider, useThemePreference } from "@aqui-suena/ui/state/theme-preference";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

function Probe() {
  const { scheme, toggleTheme } = useThemePreference();

  return (
    <button type="button" data-scheme={scheme} onClick={toggleTheme}>
      toggle
    </button>
  );
}

describe("ThemePreferenceProvider", () => {
  afterEach(() => {
    cleanup();
  });

  it("reports the active scheme and requests the opposite one", () => {
    const onChange = vi.fn();
    render(
      <ThemePreferenceProvider scheme="noche" onChange={onChange}>
        <Probe />
      </ThemePreferenceProvider>,
    );

    const button = screen.getByRole("button");

    expect(button.dataset.scheme).toBe("noche");

    fireEvent.click(button);

    expect(onChange).toHaveBeenCalledWith("brasa");
  });

  it("requests noche while brasa is active", () => {
    const onChange = vi.fn();
    render(
      <ThemePreferenceProvider scheme="brasa" onChange={onChange}>
        <Probe />
      </ThemePreferenceProvider>,
    );

    fireEvent.click(screen.getByRole("button"));

    expect(onChange).toHaveBeenCalledWith("noche");
  });
});
