// @vitest-environment jsdom

import { type OwnerBusinessSummary, OwnerHomeScreen } from "@aqui-suena/ui/owner/owner-home-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

const BUSINESSES: readonly OwnerBusinessSummary[] = [
  { id: "biz-casa", name: "Casa Rosa", category: "food" },
  { id: "biz-dental", name: "Dental Sonrisa", category: "health" },
];

function renderOwner(
  overrides: Partial<Parameters<typeof OwnerHomeScreen>[0]> = {},
): ReturnType<typeof renderWithProviders> {
  return renderWithProviders(
    <OwnerHomeScreen
      variant="mobile"
      sessionStatus="authenticated"
      onRequireLogin={vi.fn()}
      onRegisterBusiness={vi.fn()}
      onSignOut={vi.fn()}
      load={async () => []}
      {...overrides}
    />,
    { locale: "es" },
  );
}

describe("OwnerHomeScreen", () => {
  it("renders the designed empty state with registration and sign-out actions", async () => {
    const onRegisterBusiness = vi.fn();
    const onSignOut = vi.fn();

    renderOwner({ onRegisterBusiness, onSignOut });

    expect(await screen.findByTestId("owner-home-empty")).toBeTruthy();
    expect(screen.getByText("Aún no has registrado tu negocio")).toBeTruthy();
    expect(
      screen.getByText("Regístralo para aparecer en Aquí Suena. Solo te toma unos minutos."),
    ).toBeTruthy();
    expect(screen.getByText("Mis negocios")).toBeTruthy();

    fireEvent.click(screen.getByTestId("owner-register-business"));
    fireEvent.click(screen.getByTestId("owner-sign-out"));

    expect(onRegisterBusiness).toHaveBeenCalledTimes(1);
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("renders the business list when the account already has businesses", async () => {
    renderOwner({ load: async () => BUSINESSES });

    expect(await screen.findByTestId("owner-business-list")).toBeTruthy();
    expect(screen.getByText("Casa Rosa")).toBeTruthy();
    expect(screen.getByText("Comida")).toBeTruthy();
    expect(screen.getByText("Dental Sonrisa")).toBeTruthy();
    expect(screen.getByText("Salud")).toBeTruthy();
    expect(screen.queryByTestId("owner-home-empty")).toBeNull();
    expect(screen.queryByTestId("owner-register-business")).toBeNull();
  });

  it("shows a loading placeholder while the business list loads", async () => {
    const load = vi.fn(() => new Promise<readonly OwnerBusinessSummary[]>(() => {}));

    renderOwner({ load });

    expect(await screen.findByTestId("owner-home-loading")).toBeTruthy();
    expect(screen.queryByTestId("owner-home-empty")).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shows an error with retry when the list fails", async () => {
    const load = vi
      .fn<() => Promise<readonly OwnerBusinessSummary[]>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce([]);

    renderOwner({ load });

    expect(await screen.findByTestId("owner-home-error")).toBeTruthy();
    expect(screen.getByText("No pudimos cargar tus negocios.")).toBeTruthy();

    fireEvent.click(screen.getByTestId("owner-home-retry"));

    expect(await screen.findByTestId("owner-home-empty")).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("sends unauthenticated sessions to login without loading businesses", async () => {
    const onRequireLogin = vi.fn();
    const load = vi.fn(async () => []);

    renderOwner({ sessionStatus: "unauthenticated", onRequireLogin, load });

    await waitFor(() => expect(onRequireLogin).toHaveBeenCalledTimes(1));
    expect(load).not.toHaveBeenCalled();
    expect(screen.queryByTestId("owner-home-empty")).toBeNull();
  });

  it("waits without loading businesses while the session is loading", () => {
    const load = vi.fn(async () => []);

    renderOwner({ sessionStatus: "loading", load });

    expect(screen.getByTestId("owner-home-loading")).toBeTruthy();
    expect(load).not.toHaveBeenCalled();
  });

  it("renders the empty state copy in English", async () => {
    renderWithProviders(
      <OwnerHomeScreen
        variant="mobile"
        sessionStatus="authenticated"
        onRequireLogin={vi.fn()}
        onRegisterBusiness={vi.fn()}
        onSignOut={vi.fn()}
        load={async () => []}
      />,
      { locale: "en" },
    );

    expect(await screen.findByText("You haven't registered your business yet")).toBeTruthy();
    expect(screen.getByText("Register my business")).toBeTruthy();
  });
});
