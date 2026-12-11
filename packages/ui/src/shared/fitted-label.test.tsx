// @vitest-environment jsdom

import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("FittedLabel", () => {
  afterEach(() => {
    cleanup();
  });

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
