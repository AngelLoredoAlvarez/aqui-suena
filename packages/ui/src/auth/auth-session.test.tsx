// @vitest-environment jsdom

import { AuthSessionProvider, useAuthSession } from "@aqui-suena/ui/auth/auth-session";
import type {
  AuthOAuthError,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSignUpResult,
  AuthVerifyOtpResult,
} from "@aqui-suena/ui/auth/types";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setApiAccessToken } = vi.hoisted(() => ({ setApiAccessToken: vi.fn() }));

vi.mock("@aqui-suena/api/client/core", () => ({ setApiAccessToken }));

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

type MockAuthSessionClient = AuthSessionClient & {
  getSession: ReturnType<typeof vi.fn>;
  onAuthStateChange: ReturnType<typeof vi.fn>;
  signInWithPassword: ReturnType<typeof vi.fn>;
  signInWithOAuth: ReturnType<typeof vi.fn>;
  signOut: ReturnType<typeof vi.fn>;
  signUp: ReturnType<typeof vi.fn>;
  verifyOtp: ReturnType<typeof vi.fn>;
  resend: ReturnType<typeof vi.fn>;
  requestPasswordReset: ReturnType<typeof vi.fn>;
  verifyRecoveryOtp: ReturnType<typeof vi.fn>;
  updatePassword: ReturnType<typeof vi.fn>;
};

function makeClient(overrides: Partial<AuthSessionClient> = {}): MockAuthSessionClient {
  return {
    getSession: vi.fn().mockResolvedValue(UNAUTHENTICATED),
    onAuthStateChange: vi.fn(() => vi.fn()),
    signInWithPassword: vi.fn().mockResolvedValue(null),
    signInWithOAuth: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
    signUp: vi.fn().mockResolvedValue({ status: "verification-required" }),
    verifyOtp: vi.fn().mockResolvedValue({ status: "error", error: "invalid-code" }),
    resend: vi.fn().mockResolvedValue(null),
    requestPasswordReset: vi.fn().mockResolvedValue(null),
    verifyRecoveryOtp: vi.fn().mockResolvedValue({ status: "error", error: "invalid-code" }),
    updatePassword: vi.fn().mockResolvedValue(null),
    ...overrides,
  } as MockAuthSessionClient;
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

  it("signs in with OAuth, tracks the loading provider and applies the session", async () => {
    let resolveOAuth: ((failure: AuthOAuthError | null) => void) | null = null;

    const signedIn = authenticated("token-after-oauth");

    const client = makeClient({
      getSession: vi.fn().mockResolvedValueOnce(UNAUTHENTICATED).mockResolvedValueOnce(signedIn),
      signInWithOAuth: vi.fn(
        () =>
          new Promise<AuthOAuthError | null>((resolve) => {
            resolveOAuth = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<AuthOAuthError | null>;

    act(() => {
      pending = result.current.signInWithOAuth("google");
    });

    expect(result.current.oauthSigningIn).toBe("google");
    expect(result.current.oauthError).toBeNull();
    expect(client.signInWithOAuth).toHaveBeenCalledWith("google");

    await act(async () => {
      resolveOAuth?.(null);
      await pending;
    });

    expect(result.current.oauthSigningIn).toBeNull();
    expect(result.current.oauthError).toBeNull();
    expect(result.current.status).toBe("authenticated");
    expect(result.current.accessToken).toBe("token-after-oauth");
    expect(setApiAccessToken).toHaveBeenCalledWith("token-after-oauth");
  });

  it("exposes typed OAuth errors and maps unexpected failures to unknown", async () => {
    const client = makeClient({
      signInWithOAuth: vi
        .fn()
        .mockResolvedValueOnce("cancelled")
        .mockResolvedValueOnce("too-many-attempts")
        .mockRejectedValueOnce(new Error("network down")),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let failure: AuthOAuthError | null = null;

    await act(async () => {
      failure = await result.current.signInWithOAuth("google");
    });

    expect(failure).toBe("cancelled");
    expect(result.current.oauthError).toBe("cancelled");
    expect(result.current.oauthSigningIn).toBeNull();

    await act(async () => {
      failure = await result.current.signInWithOAuth("facebook");
    });

    expect(failure).toBe("too-many-attempts");
    expect(result.current.oauthError).toBe("too-many-attempts");
    expect(result.current.oauthSigningIn).toBeNull();

    await act(async () => {
      failure = await result.current.signInWithOAuth("google");
    });

    expect(failure).toBe("unknown");
    expect(result.current.oauthError).toBe("unknown");
    expect(result.current.oauthSigningIn).toBeNull();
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

  it("signs up and reports that email verification is required", async () => {
    let resolveSignUp: ((result: AuthSignUpResult) => void) | null = null;

    const client = makeClient({
      signUp: vi.fn(
        () =>
          new Promise<AuthSignUpResult>((resolve) => {
            resolveSignUp = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<AuthSignUpResult>;

    act(() => {
      pending = result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(result.current.signingUp).toBe(true);
    expect(result.current.signUpError).toBeNull();
    expect(result.current.signingIn).toBe(false);
    expect(client.signUp).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
    });

    let outcome: AuthSignUpResult | undefined;

    await act(async () => {
      resolveSignUp?.({ status: "verification-required" });
      outcome = await pending;
    });

    expect(outcome?.status).toBe("verification-required");
    expect(result.current.signingUp).toBe(false);
    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.signUpError).toBeNull();
  });

  it("applies an authenticated session returned by sign-up", async () => {
    const signedUp = authenticated("token-signup");

    const client = makeClient({
      signUp: vi.fn().mockResolvedValue({
        status: "authenticated",
        session: signedUp,
      } satisfies AuthSignUpResult),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let outcome: AuthSignUpResult | undefined;

    await act(async () => {
      outcome = await result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(outcome?.status).toBe("authenticated");
    expect(result.current.status).toBe("authenticated");
    expect(result.current.accessToken).toBe("token-signup");
    expect(setApiAccessToken).toHaveBeenCalledWith("token-signup");
  });

  it("forwards the signup locale to the client", async () => {
    const client = makeClient({
      signUp: vi.fn().mockResolvedValue({ status: "verification-required" }),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    await act(async () => {
      await result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
        locale: "en",
      });
    });

    expect(client.signUp).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
      locale: "en",
    });
  });

  it("exposes sign-up errors and maps unexpected failures to unknown", async () => {
    const client = makeClient({
      signUp: vi
        .fn()
        .mockResolvedValueOnce({ status: "error", error: "email-in-use" })
        .mockRejectedValueOnce(new Error("network down")),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let outcome: AuthSignUpResult | undefined;

    await act(async () => {
      outcome = await result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(outcome).toEqual({ status: "error", error: "email-in-use" });
    expect(result.current.signUpError).toBe("email-in-use");
    expect(result.current.signingUp).toBe(false);

    await act(async () => {
      outcome = await result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
      });
    });

    expect(outcome).toEqual({ status: "error", error: "unknown" });
    expect(result.current.signUpError).toBe("unknown");
    expect(result.current.signingUp).toBe(false);
  });

  it("verifies an OTP code and applies the returned session", async () => {
    let resolveVerify: ((result: AuthVerifyOtpResult) => void) | null = null;

    const verified = authenticated("token-after-verify");

    const client = makeClient({
      verifyOtp: vi.fn(
        () =>
          new Promise<AuthVerifyOtpResult>((resolve) => {
            resolveVerify = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<AuthVerifyOtpResult>;

    act(() => {
      pending = result.current.verifyOtp({
        email: "hola@example.com",
        token: "123456",
      });
    });

    expect(result.current.verifyingOtp).toBe(true);
    expect(result.current.verifyOtpError).toBeNull();
    expect(client.verifyOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
    });

    let outcome: AuthVerifyOtpResult | undefined;

    await act(async () => {
      resolveVerify?.({ status: "verified", session: verified });
      outcome = await pending;
    });

    expect(outcome).toEqual({ status: "verified", session: verified });
    expect(result.current.verifyingOtp).toBe(false);
    expect(result.current.status).toBe("authenticated");
    expect(result.current.accessToken).toBe("token-after-verify");
    expect(setApiAccessToken).toHaveBeenCalledWith("token-after-verify");
    expect(result.current.verifyOtpError).toBeNull();
  });

  it("exposes OTP verification errors", async () => {
    const client = makeClient({
      verifyOtp: vi.fn().mockResolvedValue({ status: "error", error: "expired" }),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let outcome: AuthVerifyOtpResult | undefined;

    await act(async () => {
      outcome = await result.current.verifyOtp({
        email: "hola@example.com",
        token: "123456",
      });
    });

    expect(outcome).toEqual({ status: "error", error: "expired" });
    expect(result.current.verifyOtpError).toBe("expired");
    expect(result.current.verifyingOtp).toBe(false);
  });

  it("resends the verification code and exposes resend failures", async () => {
    let resolveResend: ((failure: "too-many-attempts" | "unknown" | null) => void) | null = null;

    const client = makeClient({
      resend: vi.fn(
        () =>
          new Promise<"too-many-attempts" | "unknown" | null>((resolve) => {
            resolveResend = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<"too-many-attempts" | "unknown" | null>;

    act(() => {
      pending = result.current.resend("hola@example.com");
    });

    expect(result.current.resendingOtp).toBe(true);
    expect(result.current.resendError).toBeNull();
    expect(client.resend).toHaveBeenCalledWith("hola@example.com");

    let failure: "too-many-attempts" | "unknown" | null | undefined;

    await act(async () => {
      resolveResend?.("too-many-attempts");
      failure = await pending;
    });

    expect(failure).toBe("too-many-attempts");
    expect(result.current.resendingOtp).toBe(false);
    expect(result.current.resendError).toBe("too-many-attempts");
  });

  it("requests a password recovery code and exposes failures", async () => {
    let resolveRequest: ((failure: "too-many-attempts" | "unknown" | null) => void) | null = null;

    const client = makeClient({
      requestPasswordReset: vi.fn(
        () =>
          new Promise<"too-many-attempts" | "unknown" | null>((resolve) => {
            resolveRequest = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<"invalid-email" | "too-many-attempts" | "unknown" | null>;

    act(() => {
      pending = result.current.requestPasswordReset("hola@example.com");
    });

    expect(result.current.requestingPasswordReset).toBe(true);
    expect(result.current.passwordResetRequestError).toBeNull();
    expect(client.requestPasswordReset).toHaveBeenCalledWith("hola@example.com");

    let failure: "invalid-email" | "too-many-attempts" | "unknown" | null | undefined;

    await act(async () => {
      resolveRequest?.("too-many-attempts");
      failure = await pending;
    });

    expect(failure).toBe("too-many-attempts");
    expect(result.current.requestingPasswordReset).toBe(false);
    expect(result.current.passwordResetRequestError).toBe("too-many-attempts");

    const rejecting = makeClient({
      requestPasswordReset: vi.fn().mockRejectedValue(new Error("network down")),
    });

    const { result: rejectingResult } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(rejecting),
    });

    await waitFor(() => expect(rejectingResult.current.status).toBe("unauthenticated"));

    let rejectedFailure: "invalid-email" | "too-many-attempts" | "unknown" | null = null;

    await act(async () => {
      rejectedFailure = await rejectingResult.current.requestPasswordReset("hola@example.com");
    });

    expect(rejectedFailure).toBe("unknown");
    expect(rejectingResult.current.passwordResetRequestError).toBe("unknown");
    expect(rejectingResult.current.requestingPasswordReset).toBe(false);
  });

  it("verifies a recovery OTP and applies the recovery session", async () => {
    let resolveVerify: ((result: AuthVerifyOtpResult) => void) | null = null;

    const verified = authenticated("token-after-recovery-verify");

    const client = makeClient({
      verifyRecoveryOtp: vi.fn(
        () =>
          new Promise<AuthVerifyOtpResult>((resolve) => {
            resolveVerify = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<AuthVerifyOtpResult>;

    act(() => {
      pending = result.current.verifyRecoveryOtp({
        email: "hola@example.com",
        token: "123456",
      });
    });

    expect(result.current.verifyingRecoveryOtp).toBe(true);
    expect(result.current.recoveryOtpError).toBeNull();
    expect(client.verifyRecoveryOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
    });

    let outcome: AuthVerifyOtpResult | undefined;

    await act(async () => {
      resolveVerify?.({ status: "verified", session: verified });
      outcome = await pending;
    });

    expect(outcome).toEqual({ status: "verified", session: verified });
    expect(result.current.verifyingRecoveryOtp).toBe(false);
    expect(result.current.status).toBe("authenticated");
    expect(result.current.accessToken).toBe("token-after-recovery-verify");
    expect(setApiAccessToken).toHaveBeenCalledWith("token-after-recovery-verify");
    expect(result.current.recoveryOtpError).toBeNull();
  });

  it("exposes recovery OTP errors and maps unexpected failures to invalid-code", async () => {
    const client = makeClient({
      verifyRecoveryOtp: vi
        .fn()
        .mockResolvedValueOnce({ status: "error", error: "expired" })
        .mockRejectedValueOnce(new Error("network down")),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let outcome: AuthVerifyOtpResult | undefined;

    await act(async () => {
      outcome = await result.current.verifyRecoveryOtp({
        email: "hola@example.com",
        token: "123456",
      });
    });

    expect(outcome).toEqual({ status: "error", error: "expired" });
    expect(result.current.recoveryOtpError).toBe("expired");
    expect(result.current.verifyingRecoveryOtp).toBe(false);

    await act(async () => {
      outcome = await result.current.verifyRecoveryOtp({
        email: "hola@example.com",
        token: "123456",
      });
    });

    expect(outcome).toEqual({ status: "error", error: "invalid-code" });
    expect(result.current.recoveryOtpError).toBe("invalid-code");
  });

  it("updates the password and exposes update failures", async () => {
    let resolveUpdate: ((failure: "weak-password" | "unknown" | null) => void) | null = null;

    const client = makeClient({
      updatePassword: vi.fn(
        () =>
          new Promise<"weak-password" | "unknown" | null>((resolve) => {
            resolveUpdate = resolve;
          }),
      ),
    });

    const { result } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let pending: Promise<"weak-password" | "unknown" | null>;

    act(() => {
      pending = result.current.updatePassword("secret123");
    });

    expect(result.current.updatingPassword).toBe(true);
    expect(result.current.updatePasswordError).toBeNull();
    expect(client.updatePassword).toHaveBeenCalledWith("secret123");

    let failure: "weak-password" | "unknown" | null | undefined;

    await act(async () => {
      resolveUpdate?.("weak-password");
      failure = await pending;
    });

    expect(failure).toBe("weak-password");
    expect(result.current.updatingPassword).toBe(false);
    expect(result.current.updatePasswordError).toBe("weak-password");

    const rejecting = makeClient({
      updatePassword: vi.fn().mockRejectedValue(new Error("network down")),
    });

    const { result: rejectingResult } = renderHook(() => useAuthSession(), {
      wrapper: wrapperFor(rejecting),
    });

    await waitFor(() => expect(rejectingResult.current.status).toBe("unauthenticated"));

    let rejectedFailure: "weak-password" | "unknown" | null = null;

    await act(async () => {
      rejectedFailure = await rejectingResult.current.updatePassword("secret123");
    });

    expect(rejectedFailure).toBe("unknown");
    expect(rejectingResult.current.updatePasswordError).toBe("unknown");
    expect(rejectingResult.current.updatingPassword).toBe(false);
  });

  it("stays loading while the auth client is initializing, then resolves unauthenticated", async () => {
    let initializing = true;

    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <AuthSessionProvider client={null} initializing={initializing}>
          {children}
        </AuthSessionProvider>
      );
    }

    const { result, rerender } = renderHook(() => useAuthSession(), {
      wrapper: Wrapper,
    });

    expect(result.current.status).toBe("loading");

    initializing = false;
    rerender();

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    expect(setApiAccessToken).toHaveBeenCalledWith(null);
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

    let oauthFailure: AuthOAuthError | null = null;

    await act(async () => {
      oauthFailure = await result.current.signInWithOAuth("google");
    });

    expect(oauthFailure).toBe("unknown");
    expect(result.current.oauthError).toBe("unknown");
    expect(result.current.oauthSigningIn).toBeNull();

    expect(failure).toBe("invalid-credentials");
    expect(result.current.error).toBe("invalid-credentials");

    let signUpOutcome: AuthSignUpResult | undefined;
    let verifyOutcome: AuthVerifyOtpResult | undefined;
    let recoveryVerifyOutcome: AuthVerifyOtpResult | undefined;
    let resendFailure: "too-many-attempts" | "unknown" | null | undefined;
    let resetRequestFailure: "invalid-email" | "too-many-attempts" | "unknown" | null | undefined;
    let updatePasswordFailure: "weak-password" | "unknown" | null | undefined;

    await act(async () => {
      signUpOutcome = await result.current.signUp({
        email: "hola@example.com",
        password: "secret123",
      });

      verifyOutcome = await result.current.verifyOtp({
        email: "hola@example.com",
        token: "123456",
      });

      recoveryVerifyOutcome = await result.current.verifyRecoveryOtp({
        email: "hola@example.com",
        token: "123456",
      });

      resendFailure = await result.current.resend("hola@example.com");
      resetRequestFailure = await result.current.requestPasswordReset("hola@example.com");
      updatePasswordFailure = await result.current.updatePassword("secret123");
    });

    expect(signUpOutcome).toEqual({ status: "error", error: "unknown" });
    expect(verifyOutcome).toEqual({ status: "error", error: "invalid-code" });
    expect(recoveryVerifyOutcome).toEqual({ status: "error", error: "invalid-code" });
    expect(resendFailure).toBe("unknown");
    expect(resetRequestFailure).toBe("unknown");
    expect(updatePasswordFailure).toBe("unknown");
    expect(result.current.signUpError).toBe("unknown");
    expect(result.current.verifyOtpError).toBe("invalid-code");
    expect(result.current.recoveryOtpError).toBe("invalid-code");
    expect(result.current.resendError).toBe("unknown");
    expect(result.current.passwordResetRequestError).toBe("unknown");
    expect(result.current.updatePasswordError).toBe("unknown");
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
