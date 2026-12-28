// @vitest-environment jsdom

import type { ContentReportInput } from "@aqui-suena/api/client";
import { ReportContentScreen } from "@aqui-suena/ui/report-content/components/report-content-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@aqui-suena/ui/player-landing/components/persistent-player", () => ({
  PersistentPlayer: () => <div data-testid="persistent-player" />,
}));

const TARGET = { targetType: "business" as const, targetId: "biz-1" };

function render(overrides: Partial<Parameters<typeof ReportContentScreen>[0]> = {}) {
  const onSubmit = vi.fn(async (_input: ContentReportInput) => ({ recorded: true }));
  const onBack = vi.fn();
  const onSubmitted = vi.fn();

  renderWithProviders(
    <ReportContentScreen
      variant="mobile"
      target={TARGET}
      onBack={onBack}
      onSubmit={onSubmit}
      onSubmitted={onSubmitted}
      {...overrides}
    />,
    { locale: "es" },
  );

  return { onSubmit, onBack, onSubmitted };
}

afterEach(cleanup);

describe("ReportContentScreen", () => {
  it("renders the persistent player dock", () => {
    render();

    expect(screen.getByTestId("persistent-player")).toBeTruthy();
  });

  it("renders the five designed reasons with the first one selected", () => {
    render();

    expect(screen.getAllByText("Reportar contenido")).toHaveLength(1);
    expect(screen.getByText("¿Qué pasa con este contenido?")).toBeTruthy();
    expect(
      screen
        .getByRole("radio", { name: "Ilegal, engañoso o fraudulento" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen.getByRole("radio", { name: "Usa imagen, música o voz sin permiso" }),
    ).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Contenido sexual o violento" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Suplanta a otro negocio o persona" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Otro motivo" })).toBeTruthy();
  });

  it("selects another reason", () => {
    render();

    fireEvent.click(screen.getByRole("radio", { name: "Suplanta a otro negocio o persona" }));

    expect(
      screen
        .getByRole("radio", { name: "Suplanta a otro negocio o persona" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen
        .getByRole("radio", { name: "Ilegal, engañoso o fraudulento" })
        .getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("submits the selected reason and target", async () => {
    const { onSubmit, onSubmitted } = render();

    fireEvent.click(screen.getByRole("radio", { name: "Contenido sexual o violento" }));
    fireEvent.click(screen.getByText("Enviar reporte"));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        targetType: "business",
        targetId: "biz-1",
        reason: "sexual_violence",
      });
    });
    expect(onSubmitted).toHaveBeenCalledTimes(1);
  });

  it("does not submit without a target", () => {
    const { onSubmit } = render({ target: null });

    fireEvent.click(screen.getByText("Enviar reporte"));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("places the title at the top of the options list without a duplicate back button on mobile", () => {
    render();

    const body = screen.getByTestId("report-content-body");

    expect(within(body).getByTestId("report-content-title").textContent).toBe("Reportar contenido");
    expect(screen.queryByTestId("report-content-back")).toBeNull();
    expect(screen.getByTestId("report-content-scroll-thumb")).toBeTruthy();
  });

  it("goes back from cancel", () => {
    const { onBack } = render();

    fireEvent.click(screen.getByText("Cancelar"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("keeps the header back button on the wide web layout", () => {
    const { onBack } = render({ variant: "web" });

    fireEvent.click(screen.getByTestId("report-content-back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows an error when the report cannot be sent", async () => {
    const onSubmit = vi.fn(async () => {
      throw new Error("network");
    });

    renderWithProviders(
      <ReportContentScreen
        variant="web"
        target={TARGET}
        onBack={() => {}}
        onSubmit={onSubmit}
        onSubmitted={() => {}}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByText("Enviar reporte"));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se pudo enviar el reporte. Intenta de nuevo.",
    );
  });
});
