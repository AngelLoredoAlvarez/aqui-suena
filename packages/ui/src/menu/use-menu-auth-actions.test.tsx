// @vitest-environment jsdom

import { useMenuAuthActions } from "@aqui-suena/ui/menu/use-menu-auth-actions";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({
  status: "unauthenticated" as "loading" | "authenticated" | "unauthenticated",
  signOut: vi.fn<() => Promise<void>>(),
}));

vi.mock("@aqui-suena/ui/auth/auth-session", () => ({
  useAuthSession: () => session,
}));

describe("useMenuAuthActions", () => {
  beforeEach(() => {
    session.status = "unauthenticated";
    session.signOut.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it("maps loading and unauthenticated sessions to guest actions", () => {
    const { result, rerender } = renderHook(() => useMenuAuthActions({ push: vi.fn() }));

    expect(result.current.authenticated).toBe(false);

    session.status = "loading";
    rerender();
    expect(result.current.authenticated).toBe(false);
  });

  it("marks authenticated sessions and wires sign-out through the session hook", async () => {
    session.status = "authenticated";
    const push = vi.fn();
    const close = vi.fn();
    const { result } = renderHook(() => useMenuAuthActions({ push, close }));

    expect(result.current.authenticated).toBe(true);

    act(() => {
      result.current.onSignOut();
    });

    expect(close).toHaveBeenCalledOnce();
    expect(session.signOut).toHaveBeenCalledOnce();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });

  it("exposes the guest and sign-in routes", () => {
    const push = vi.fn();
    const { result } = renderHook(() => useMenuAuthActions({ push }));

    act(() => {
      result.current.onCreateAccount();
      result.current.onLogin();
    });

    expect(push).toHaveBeenNthCalledWith(1, "/register");
    expect(push).toHaveBeenNthCalledWith(2, "/login");
  });
});
