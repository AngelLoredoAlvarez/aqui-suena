// @vitest-environment jsdom

import { MenuContent } from "@aqui-suena/ui/menu/components/menu-content";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("MenuContent", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the guest actions without the language or theme rows", () => {
    renderWithProviders(<MenuContent onReport={() => {}} />, { locale: "es" });

    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByText("Crea tu cuenta y publica tu anuncio")).toBeTruthy();
    expect(screen.getByText("Iniciar sesión")).toBeTruthy();
    expect(screen.getByText("Ya tengo una cuenta")).toBeTruthy();
    expect(screen.getByText("Aviso de privacidad")).toBeTruthy();
    expect(screen.getByText("Términos y condiciones")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
    expect(screen.queryByText("Cerrar sesión")).toBeNull();
    expect(screen.queryByText("Idioma")).toBeNull();
    expect(screen.queryByText("Tema")).toBeNull();
  });

  it("renders the signed-in actions without guest actions or placeholders", () => {
    const onSignOut = vi.fn();

    renderWithProviders(<MenuContent authenticated onSignOut={onSignOut} onReport={() => {}} />, {
      locale: "es",
    });

    expect(screen.queryByText("Tengo un negocio")).toBeNull();
    expect(screen.queryByText("Iniciar sesión")).toBeNull();
    expect(screen.queryByText("Mis negocios")).toBeNull();
    expect(screen.queryByText("Eliminar cuenta")).toBeNull();
    expect(screen.getByText("Aviso de privacidad")).toBeTruthy();
    expect(screen.getByText("Términos y condiciones")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
    expect(screen.getByText("Cerrar sesión")).toBeTruthy();
    expect(screen.queryByText("Idioma")).toBeNull();
    expect(screen.queryByText("Tema")).toBeNull();

    fireEvent.click(screen.getByTestId("menu-sign-out"));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("centers the legal links", () => {
    renderWithProviders(<MenuContent onReport={() => {}} />, { locale: "es" });

    const links = screen.getByTestId("menu-legal-links");

    expect(getComputedStyle(links).justifyContent).toBe("center");
    expect(getComputedStyle(links).flexWrap).toBe("wrap");
  });

  it("calls the provided handlers from every action", () => {
    const onCreateAccount = vi.fn();
    const onLogin = vi.fn();
    const onPrivacy = vi.fn();
    const onTerms = vi.fn();
    const onReport = vi.fn();

    renderWithProviders(
      <MenuContent
        onCreateAccount={onCreateAccount}
        onLogin={onLogin}
        onPrivacy={onPrivacy}
        onTerms={onTerms}
        onReport={onReport}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("menu-business"));
    fireEvent.click(screen.getByTestId("menu-login"));
    fireEvent.click(screen.getByTestId("menu-privacy"));
    fireEvent.click(screen.getByTestId("menu-terms"));
    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onCreateAccount).toHaveBeenCalledTimes(1);
    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onPrivacy).toHaveBeenCalledTimes(1);
    expect(onTerms).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledTimes(1);
  });
});
