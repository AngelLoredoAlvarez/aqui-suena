// @vitest-environment jsdom

import { AuthSessionProvider, useAuthSession } from "@aqui-suena/ui/auth/auth-session";
import type { AuthSessionClient, AuthSessionSnapshot } from "@aqui-suena/ui/auth/types";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setApiAccessToken } = vi.hoisted(() => ({ setApiAccessToken: vi.fn() }));

vi.mock("@aqui-suena/api/client", () => ({ setApiAccessToken }));

const UNAUTHENTICATED: AuthSessionSnapshot = {
  status: "unauthenticated",
  accessToken: null,
  user: null,
};

function authenticated(token = "token-1", email: string | null = "hola@example.com") {
  return {
    status: "authenticated",
    accessToken: token,
    user: { id: "user-1", email },
  } satisfies AuthSessionSnapshot;
}

function wrapperFor(client: AuthSessionClient | null) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AuthSessionProvider client={client}>{children}</AuthSessionProvider>;
  };
}

function makeClient(overrides: Partial<AuthSessionClient> = {}): AuthSessionClient & {
  getSession: ReturnType<typeof vi.fn>;
  onAuthStateChange: ReturnType<typeof vi.fn>;
  signInWithPassword: ReturnType<typeof vi.fn>;
  signOut: ReturnType<typeof vi.fn>;
} {
  return {
    getSession: vi.fn().mockResolvedValue(UNAUTHENTICATED),
    onAuthStateChange: vi.fn(() => vi.fn()),
    signInWithPassword: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as AuthSessionClient & {
    getSession: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
    signInWithPassword: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
  };
}

describe("AuthSessionProvider", () => {
  beforeEach(() => {
    setApiAccessToken.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("loads the initial session, syncs auth state and clears the token on unmount", async () => {
    let listener: ((snapshot: AuthSessionSnapshot) => void) | null = null;

    const unsubscribe = vi.fn();

    const client = makeClient({
      getSession: vi.fn().mockResolvedValue(authenticated()),
      onAuthStateChange: vi.fn((callback: (snapshot: AuthSessionSnapshot) => void) => {
        listener = callback;
        return unsubscribe;
      }),
    });

    const { result, unmount } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.user).toEqual({ id: "user-1", email: "hola@example.com" });
    expect(result.current.accessToken).toBe("token-1");
    expect(setApiAccessToken).toHaveBeenCalledWith("token-1");

    act(() => {
      listener?.(authenticated("token-2", null));
    });

    expect(result.current.accessToken).toBe("token-2");
    expect(result.current.user?.email).toBeNull();
    expect(setApiAccessToken).toHaveBeenCalledWith("token-2");

    unmount();

    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(setApiAccessToken).toHaveBeenLastCalledWith(null);
  });

  it("falls back to unauthenticated when the initial session lookup fails", async () => {
    const client = makeClient({
      getSession: vi.fn().mockRejectedValue(new Error("session failed")),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    expect(result.current.user).toBeNull();
    expect(setApiAccessToken).toHaveBeenCalledWith(null);
  });

  it("signs in with email and password and refreshes the session snapshot", async () => {
    let resolveSignIn:
      | ((error: "invalid-credentials" | "too-many-attempts" | null) => void)
      | null = null;

    const signedIn = authenticated("token-after-login");

    const client = makeClient({
      getSession: vi.fn().mockResolvedValueOnce(UNAUTHENTICATED).mockResolvedValueOnce(signedIn),
      signInWithPassword: vi.fn(
        () =>
          new Promise<"invalid-credentials" | "too-many-attempts" | null>((resolve) => {
            resolveSignIn = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<"invalid-credentials" | "too-many-attempts" | null>;

    act(() => {
      pending = result.current.signInWithPassword({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(result.current.signingIn).toBe(true);
    expect(result.current.error).toBeNull();
    expect(client.signInWithPassword).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
    });

    await act(async () => {
      resolveSignIn?.(null);
      await pending;
    });

    expect(result.current.signingIn).toBe(false);
    expect(result.current.status).toBe("authenticated");
    expect(result.current.accessToken).toBe("token-after-login");
    expect(result.current.error).toBeNull();
  });

  it("exposes login errors and clears them on request", async () => {
    const client = makeClient({
      signInWithPassword: vi.fn().mockResolvedValue("too-many-attempts"),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let failure: "invalid-credentials" | "too-many-attempts" | null = null;

    await act(async () => {
      failure = await result.current.signInWithPassword({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(failure).toBe("too-many-attempts");
    expect(result.current.error).toBe("too-many-attempts");
    expect(result.current.signingIn).toBe(false);

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  it("maps an unexpected sign-in failure to invalid credentials", async () => {
    const client = makeClient({
      signInWithPassword: vi.fn().mockRejectedValue(new Error("network down")),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    await act(async () => {
      await result.current.signInWithPassword({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(result.current.error).toBe("invalid-credentials");
    expect(result.current.signingIn).toBe(false);
  });

  it("handles a missing auth client without crashing", async () => {
    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(null),
    });

    expect(result.current.status).toBe("unauthenticated");
    expect(setApiAccessToken).toHaveBeenCalledWith(null);

    let failure: "invalid-credentials" | "too-many-attempts" | null = null;

    await act(async () => {
      failure = await result.current.signInWithPassword({
        email: "hola@example.com",
        password: "secret123",
      });
      await result.current.signOut();
    });

    expect(failure).toBe("invalid-credentials");
    expect(result.current.error).toBe("invalid-credentials");
  });

  it("signs out and clears the api token", async () => {
    const client = makeClient({
      getSession: vi.fn().mockResolvedValue(authenticated()),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("authenticated"));

    await act(async () => {
      await result.current.signOut();
    });

    expect(client.signOut).toHaveBeenCalledOnce();
    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.accessToken).toBeNull();
    expect(setApiAccessToken).toHaveBeenLastCalledWith(null);
  });

  it("requires a provider", () => {
    expect(() => renderHook(() => useAuthSession())).toThrow(
      "useAuthSession must be used within AuthSessionProvider",
    );
  });
});
