// @vitest-environment jsdom

import { ContactActions } from "@aqui-suena/ui/ads-carousel/components/carousel-parts";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return { ...actual, isWeb: false };
});

describe("ContactActions on native", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps and opens the call action", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(<ContactActions phone="4871078749" address="Calle Hidalgo 214" />, {
      locale: "es",
    });

    fireEvent.click(screen.getByText("Llamar"));

    expect(open).toHaveBeenCalledWith("tel:4871078749", "_blank", "noopener,noreferrer");
  });
});
