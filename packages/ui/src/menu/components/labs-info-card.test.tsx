// @vitest-environment jsdom

import { LabsInfoCard } from "@aqui-suena/ui/menu/components/labs-info-card";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

function firstPathStroke(container: HTMLElement): string | null {
  return container.querySelector("svg g path")?.getAttribute("stroke") ?? null;
}

describe("LabsInfoCard", () => {
  it("uses the night logo palette in the night theme", () => {
    const { container } = renderWithProviders(<LabsInfoCard />, { theme: "noche" });

    expect(firstPathStroke(container)).toBe("#FFFFFF");
  });

  it("uses the brasa logo palette in the brasa theme", () => {
    const { container } = renderWithProviders(<LabsInfoCard />, { theme: "brasa" });

    expect(firstPathStroke(container)).toBe("#0F172A");
  });

  it("renders the email, WhatsApp and phone contact rows", () => {
    renderWithProviders(<LabsInfoCard />);

    expect(screen.getByTestId("labs-contact-email")).toBeTruthy();
    expect(screen.getByTestId("labs-contact-whatsapp")).toBeTruthy();
    expect(screen.getByTestId("labs-contact-phone")).toBeTruthy();
    expect(screen.getByText("hola@17labs.mx")).toBeTruthy();
    expect(screen.getByText("+52 487 123 4567")).toBeTruthy();
    expect(screen.getByText("+52 487 765 4321")).toBeTruthy();
  });
});
