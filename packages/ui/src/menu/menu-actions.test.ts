import { createMenuAuthActions } from "@aqui-suena/ui/menu/menu-actions";
import { describe, expect, it, vi } from "vitest";

describe("menu auth actions", () => {
  it("closes the menu and opens the register route", () => {
    const push = vi.fn();
    const close = vi.fn();

    createMenuAuthActions({ push, close }).onCreateAccount();

    expect(close).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/register");
    expect(close.mock.invocationCallOrder[0]).toBeLessThan(push.mock.invocationCallOrder[0] ?? 0);
  });

  it("closes the menu and opens the sign-in route", () => {
    const push = vi.fn();
    const close = vi.fn();

    createMenuAuthActions({ push, close }).onLogin();

    expect(close).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("navigates when there is no close handler", () => {
    const push = vi.fn();

    createMenuAuthActions({ push }).onLogin();

    expect(push).toHaveBeenCalledWith("/login");
  });

  it("closes the menu and opens the owner portal from the my-businesses action", () => {
    const push = vi.fn();
    const close = vi.fn();

    createMenuAuthActions({ push, close }).onMyBusinesses();

    expect(close).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/owner");
  });

  it("closes the menu, signs out and opens the home route after sign-out resolves", async () => {
    const push = vi.fn();
    const close = vi.fn();

    let resolveSignOut!: () => void;
    const signOut = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSignOut = resolve;
        }),
    );

    createMenuAuthActions({ push, close, signOut }).onSignOut();

    expect(close).toHaveBeenCalledOnce();
    expect(signOut).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();

    resolveSignOut();
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/"));
    expect(close.mock.invocationCallOrder[0]).toBeLessThan(
      signOut.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("opens the home route even when sign-out fails", async () => {
    const push = vi.fn();
    const signOut = vi.fn().mockRejectedValue(new Error("network"));

    createMenuAuthActions({ push, signOut }).onSignOut();

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });
});
