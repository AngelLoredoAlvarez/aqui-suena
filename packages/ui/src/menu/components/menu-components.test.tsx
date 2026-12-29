// @vitest-environment jsdom

import { LabsInfoCard } from "@aqui-suena/ui/menu/components/labs-info-card";
import { MenuContent } from "@aqui-suena/ui/menu/components/menu-content";
import { MenuDialog } from "@aqui-suena/ui/menu/components/menu-dialog";
import { MenuScreen } from "@aqui-suena/ui/menu/components/menu-screen";
import { useMenuController } from "@aqui-suena/ui/menu/use-menu-controller";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

describe("MenuScreen", () => {
  it("renders the menu title and guest actions", () => {
    renderWithProviders(<MenuScreen onReport={() => {}} />, { locale: "es" });

    expect(screen.getByTestId("menu-screen")).toBeTruthy();
    expect(screen.getByText("Menú")).toBeTruthy();
    expect(screen.getByTestId("labs-card")).toBeTruthy();
    expect(screen.getByText("Software a medida")).toBeTruthy();
    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
  });

  it("reports content from the menu", () => {
    const onReport = vi.fn();

    renderWithProviders(<MenuScreen onReport={onReport} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onReport).toHaveBeenCalledTimes(1);
  });
});

describe("MenuDialog", () => {
  it("renders the panel and closes from the close button", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    expect(screen.getByTestId("menu-dialog")).toBeTruthy();
    expect(screen.getByText("Menú")).toBeTruthy();
    expect(screen.getByTestId("labs-card")).toBeTruthy();
    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByTestId("menu-dialog-panel").getAttribute("role")).toBe("dialog");

    fireEvent.click(screen.getByTestId("menu-dialog-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the backdrop and Escape", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-dialog-backdrop"));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("reports content from the dialog", () => {
    const onReport = vi.fn();

    renderWithProviders(<MenuDialog onClose={() => {}} onReport={onReport} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onReport).toHaveBeenCalledTimes(1);
  });
});

describe("MenuContent", () => {
  it("renders the guest actions without the signed-in actions or the language/theme rows", () => {
    renderWithProviders(<MenuContent onReport={() => {}} />, { locale: "es" });

    expect(screen.getByText("Tengo un negocio")).toBeTruthy();
    expect(screen.getByText("Crea tu cuenta y publica tu anuncio")).toBeTruthy();
    expect(screen.getByText("Iniciar sesión")).toBeTruthy();
    expect(screen.getByText("Ya tengo una cuenta")).toBeTruthy();
    expect(screen.getByText("Aviso de privacidad")).toBeTruthy();
    expect(screen.getByText("Términos y condiciones")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
    expect(screen.queryByTestId("menu-my-businesses")).toBeNull();
    expect(screen.queryByTestId("menu-delete-account")).toBeNull();
    expect(screen.queryByTestId("menu-account-actions")).toBeNull();
    expect(screen.queryByText("Cerrar sesión")).toBeNull();
    expect(screen.queryByText("Eliminar cuenta")).toBeNull();
    expect(screen.queryByText("Idioma")).toBeNull();
    expect(screen.queryByText("Tema")).toBeNull();
  });

  it("renders the signed-in options without guest actions", () => {
    const onSignOut = vi.fn();

    renderWithProviders(<MenuContent authenticated onSignOut={onSignOut} onReport={() => {}} />, {
      locale: "es",
    });

    expect(screen.queryByText("Tengo un negocio")).toBeNull();
    expect(screen.queryByText("Iniciar sesión")).toBeNull();
    expect(screen.getByTestId("menu-my-businesses")).toBeTruthy();
    expect(screen.getByText("Mis negocios")).toBeTruthy();
    expect(screen.getByText("Aviso de privacidad")).toBeTruthy();
    expect(screen.getByText("Términos y condiciones")).toBeTruthy();
    expect(screen.getByText("Reportar contenido")).toBeTruthy();
    expect(screen.getByTestId("menu-sign-out")).toBeTruthy();
    expect(screen.getByText("Cerrar sesión")).toBeTruthy();
    expect(screen.getByTestId("menu-delete-account")).toBeTruthy();
    expect(screen.getByText("Eliminar cuenta")).toBeTruthy();
    expect(screen.queryByText("Idioma")).toBeNull();
    expect(screen.queryByText("Tema")).toBeNull();
  });

  it("groups the sign-out and delete-account actions in one row", () => {
    renderWithProviders(<MenuContent authenticated onReport={() => {}} />, { locale: "es" });

    const row = screen.getByTestId("menu-account-actions");

    expect(getComputedStyle(row).flexDirection).toBe("row");
    expect(row.contains(screen.getByTestId("menu-sign-out"))).toBe(true);
    expect(row.contains(screen.getByTestId("menu-delete-account"))).toBe(true);
  });

  it("calls the provided handlers from every signed-in action", () => {
    const onMyBusinesses = vi.fn();
    const onDeleteAccount = vi.fn();
    const onSignOut = vi.fn();
    const onPrivacy = vi.fn();
    const onTerms = vi.fn();
    const onReport = vi.fn();

    renderWithProviders(
      <MenuContent
        authenticated
        onMyBusinesses={onMyBusinesses}
        onDeleteAccount={onDeleteAccount}
        onSignOut={onSignOut}
        onPrivacy={onPrivacy}
        onTerms={onTerms}
        onReport={onReport}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("menu-my-businesses"));
    fireEvent.click(screen.getByTestId("menu-delete-account"));
    fireEvent.click(screen.getByTestId("menu-sign-out"));
    fireEvent.click(screen.getByTestId("menu-privacy"));
    fireEvent.click(screen.getByTestId("menu-terms"));
    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onMyBusinesses).toHaveBeenCalledTimes(1);
    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(onPrivacy).toHaveBeenCalledTimes(1);
    expect(onTerms).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledTimes(1);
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

type ControllerProps = {
  isOverlay: boolean;
  pathname: string;
  onNavigate: (path: string) => void;
};

describe("useMenuController", () => {
  it("navigates to the menu screen from a compact header and home from the menu route", () => {
    const onNavigate = vi.fn();

    const { result, rerender, unmount } = renderHook(
      (props: ControllerProps) => useMenuController(props),
      { initialProps: { isOverlay: false, pathname: "/business", onNavigate } },
    );

    act(() => {
      result.current.toggle();
    });
    expect(onNavigate).toHaveBeenLastCalledWith("/menu");

    rerender({ isOverlay: false, pathname: "/menu", onNavigate });

    act(() => {
      result.current.toggle();
    });
    expect(onNavigate).toHaveBeenLastCalledWith("/");
    expect(result.current.open).toBe(false);

    unmount();
  });

  it("opens and closes the overlay on wide headers and resets on navigation", () => {
    const onNavigate = vi.fn();

    const { result, rerender, unmount } = renderHook(
      (props: ControllerProps) => useMenuController(props),
      { initialProps: { isOverlay: true, pathname: "/business", onNavigate } },
    );

    expect(result.current.open).toBe(false);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.open).toBe(true);
    expect(onNavigate).not.toHaveBeenCalled();

    act(() => {
      result.current.close();
    });
    expect(result.current.open).toBe(false);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.open).toBe(true);

    rerender({ isOverlay: true, pathname: "/product", onNavigate });
    expect(result.current.open).toBe(false);

    unmount();
  });
});
