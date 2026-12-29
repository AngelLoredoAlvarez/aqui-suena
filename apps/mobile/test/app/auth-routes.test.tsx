// @vitest-environment jsdom

import AuthCallbackRoute from "@aqui-suena/mobile/app/auth/callback";
import ForgotPasswordRoute from "@aqui-suena/mobile/app/forgot-password";
import LoginRoute from "@aqui-suena/mobile/app/login";
import PasswordUpdatedRoute from "@aqui-suena/mobile/app/password-updated";
import RecoverySentRoute from "@aqui-suena/mobile/app/recovery-sent";
import RegisterRoute from "@aqui-suena/mobile/app/register";
import ResetPasswordRoute from "@aqui-suena/mobile/app/reset-password";
import VerifyEmailRoute from "@aqui-suena/mobile/app/verify-email";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { authEmailPath } from "@aqui-suena/ui/auth/routes";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }));
const params = vi.hoisted(() => ({ current: {} as { email?: string } }));
const locale = vi.hoisted(() => ({ current: "es" as "es" | "en" }));

const AUTHENTICATED_SESSION = {
  status: "authenticated",
  accessToken: "token-1",
  user: { id: "user-1", email: "hola@example.com" },
};

const authState = vi.hoisted(() => ({
  status: "unauthenticated",
  accessToken: null as string | null,
  user: null as { id: string; email: string | null } | null,
  signingIn: false,
  error: null as "invalid-credentials" | "too-many-attempts" | null,
  signInWithPassword: vi.fn(),
  oauthSigningIn: null as "google" | "facebook" | null,
  oauthError: null as "cancelled" | "too-many-attempts" | "unknown" | null,
  signInWithOAuth: vi.fn(),
  signingUp: false,
  signUpError: null as
    | "email-in-use"
    | "invalid-email"
    | "weak-password"
    | "too-many-attempts"
    | "unknown"
    | null,
  signUp: vi.fn(),
  verifyingOtp: false,
  verifyOtpError: null as "invalid-code" | "expired" | null,
  verifyOtp: vi.fn(),
  resendingOtp: false,
  resendError: null as "too-many-attempts" | "unknown" | null,
  resend: vi.fn(),
  requestingPasswordReset: false,
  passwordResetRequestError: null as "invalid-email" | "too-many-attempts" | "unknown" | null,
  requestPasswordReset: vi.fn(),
  verifyingRecoveryOtp: false,
  recoveryOtpError: null as "invalid-code" | "expired" | null,
  verifyRecoveryOtp: vi.fn(),
  updatingPassword: false,
  updatePasswordError: null as "weak-password" | "unknown" | null,
  updatePassword: vi.fn(),
  signOut: vi.fn(),
  clearError: vi.fn(),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => params.current,
}));

vi.mock("@aqui-suena/ui/i18n", () => ({
  useLocale: () => ({
    locale: locale.current,
    dictionary: { recoverPasswordTitle: "Recuperar contraseña" },
  }),
}));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
  XStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
  ScrollView: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  PersistentPlayer: () => React.createElement("div", { "data-testid": "player" }),
  PlayerDockLayout: ({
    children,
    player,
  }: {
    children?: React.ReactNode;
    player?: React.ReactNode;
  }) => React.createElement("div", { "data-testid": "player-dock-layout" }, children, player),
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  AuthScrollView: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement("div", { "data-testid": testID }, children),
  useAuthSession: () => authState,
  LoginScreen: ({
    variant,
    onSubmit,
    onGoogle,
    onFacebook,
    loading,
    error,
    socialLoading,
    socialError,
    onCreateAccount,
    onForgotPassword,
  }: {
    variant?: string;
    onSubmit?: (values: { email: string; password: string }) => void;
    onGoogle?: () => void;
    onFacebook?: () => void;
    loading?: boolean;
    error?: string | null;
    socialLoading?: "google" | "facebook" | null;
    socialError?: string | null;
    onCreateAccount?: () => void;
    onForgotPassword?: () => void;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "login-screen",
        "data-variant": variant,
        "data-loading": String(loading),
        "data-error": error ?? "",
        "data-social-loading": socialLoading ?? "",
        "data-social-error": socialError ?? "",
      },
      React.createElement("button", { type: "button", onClick: onCreateAccount }, "go-register"),
      React.createElement("button", { type: "button", onClick: onForgotPassword }, "go-forgot"),
      React.createElement("button", { type: "button", onClick: onGoogle }, "google-login"),
      React.createElement("button", { type: "button", onClick: onFacebook }, "facebook-login"),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onSubmit?.({ email: "hola@example.com", password: "secret123" }),
        },
        "submit-login",
      ),
    ),
  RegisterScreen: ({
    variant,
    onSignIn,
    onSubmit,
    onGoogle,
    onFacebook,
    loading,
    error,
    socialLoading,
    socialError,
  }: {
    variant?: string;
    onSignIn?: () => void;
    onSubmit?: (values: { email: string; password: string; confirmation: string }) => void;
    onGoogle?: () => void;
    onFacebook?: () => void;
    loading?: boolean;
    error?: string | null;
    socialLoading?: "google" | "facebook" | null;
    socialError?: string | null;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "register-screen",
        "data-variant": variant,
        "data-loading": String(loading),
        "data-error": error ?? "",
        "data-social-loading": socialLoading ?? "",
        "data-social-error": socialError ?? "",
      },
      React.createElement("button", { type: "button", onClick: onSignIn }, "go-signin"),
      React.createElement("button", { type: "button", onClick: onGoogle }, "google-register"),
      React.createElement("button", { type: "button", onClick: onFacebook }, "facebook-register"),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onSubmit?.({
              email: "hola@example.com",
              password: "secret123",
              confirmation: "secret123",
            }),
        },
        "submit-register",
      ),
    ),
  VerifyEmailScreen: ({
    email,
    title,
    onVerify,
    onResend,
    loading,
    resending,
    error,
  }: {
    email: string;
    title?: string;
    onVerify?: (code: string) => void;
    onResend?: () => void;
    loading?: boolean;
    resending?: boolean;
    error?: string | null;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "verify-screen",
        "data-email": email,
        "data-title": title ?? "",
        "data-loading": String(loading),
        "data-resending": String(resending),
        "data-error": error ?? "",
      },
      React.createElement(
        "button",
        { type: "button", onClick: () => onVerify?.("123456") },
        "verify-code",
      ),
      React.createElement("button", { type: "button", onClick: onResend }, "resend-code"),
    ),
  ForgotPasswordScreen: ({
    onSubmit,
    loading,
    error,
  }: {
    onSubmit?: (values: { email: string }) => void;
    loading?: boolean;
    error?: string | null;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "forgot-screen",
        "data-loading": String(loading),
        "data-error": error ?? "",
      },
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onSubmit?.({ email: "hola@example.com" }),
        },
        "submit-forgot",
      ),
    ),
  RecoverySentScreen: ({ email, onEnterCode }: { email?: string; onEnterCode?: () => void }) =>
    React.createElement(
      "button",
      {
        type: "button",
        "data-email": email,
        onClick: onEnterCode,
      },
      "enter-code",
    ),
  ResetPasswordScreen: ({
    onSubmit,
    loading,
    error,
  }: {
    onSubmit?: (values: { password: string; confirmation: string }) => void;
    loading?: boolean;
    error?: string | null;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "reset-screen",
        "data-loading": String(loading),
        "data-error": error ?? "",
      },
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onSubmit?.({ password: "secret123", confirmation: "secret123" }),
        },
        "submit-reset",
      ),
    ),
  PasswordUpdatedScreen: ({ onSignIn }: { onSignIn?: () => void }) =>
    React.createElement("button", { type: "button", onClick: onSignIn }, "go-login"),
}));

function resetAuthState(): void {
  Object.assign(authState, {
    status: "unauthenticated",
    accessToken: null,
    user: null,
    signingIn: false,
    error: null,
    oauthSigningIn: null,
    oauthError: null,
    signingUp: false,
    signUpError: null,
    verifyingOtp: false,
    verifyOtpError: null,
    resendingOtp: false,
    resendError: null,
    requestingPasswordReset: false,
    passwordResetRequestError: null,
    verifyingRecoveryOtp: false,
    recoveryOtpError: null,
    updatingPassword: false,
    updatePasswordError: null,
  });
  authState.signInWithPassword.mockReset().mockResolvedValue(null);
  authState.signInWithOAuth.mockReset().mockResolvedValue(null);
  authState.signUp.mockReset().mockResolvedValue({ status: "verification-required" });
  authState.verifyOtp
    .mockReset()
    .mockResolvedValue({ status: "verified", session: AUTHENTICATED_SESSION });
  authState.resend.mockReset().mockResolvedValue(null);
  authState.requestPasswordReset.mockReset().mockResolvedValue(null);
  authState.verifyRecoveryOtp
    .mockReset()
    .mockResolvedValue({ status: "verified", session: AUTHENTICATED_SESSION });
  authState.updatePassword.mockReset().mockResolvedValue(null);
  authState.signOut.mockReset().mockResolvedValue(undefined);
  authState.clearError.mockReset();
}

async function press(label: string): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByText(label));
    await Promise.resolve();
  });
}

describe("mobile auth routes", () => {
  beforeEach(() => {
    router.push.mockClear();
    router.replace.mockClear();
    router.back.mockClear();
    params.current = {};
    locale.current = "es";
    resetAuthState();
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 375,
      height: 812,
      scale: 1,
      fontScale: 1,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("builds and reads the email parameter", () => {
    expect(authEmailPath("/verify-email", "hola@example.com")).toBe(
      "/verify-email?email=hola%40example.com",
    );
    expect(authEmailParam(" hola@example.com ")).toBe("hola@example.com");
    expect(authEmailParam(["hola@example.com", "other"])).toBe("hola@example.com");
    expect(authEmailParam([])).toBe("");
    expect(authEmailParam(undefined)).toBe("");
  });

  it("selects the tablet and web variants from the window width", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 1024,
      height: 768,
      scale: 1,
      fontScale: 1,
    });
    render(<LoginRoute />);
    expect(screen.getByTestId("login-screen").getAttribute("data-variant")).toBe("tablet");
    cleanup();

    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 1440,
      height: 900,
      scale: 1,
      fontScale: 1,
    });
    render(<LoginRoute />);
    expect(screen.getByTestId("login-screen").getAttribute("data-variant")).toBe("web");
  });

  it("renders login inside the player dock shell and navigates", () => {
    render(<LoginRoute />);

    expect(screen.getByTestId("login-screen")).not.toBeNull();
    expect(screen.getByTestId("player")).not.toBeNull();
    expect(screen.getByTestId("player-dock-layout")).not.toBeNull();

    fireEvent.click(screen.getByText("go-register"));
    fireEvent.click(screen.getByText("go-forgot"));

    expect(router.push).toHaveBeenNthCalledWith(1, "/register");
    expect(router.push).toHaveBeenNthCalledWith(2, "/forgot-password");
  });

  it("wires sign-in, loading/error props and landing navigation", async () => {
    authState.signingIn = true;
    authState.error = "invalid-credentials";
    authState.signInWithPassword
      .mockResolvedValueOnce("invalid-credentials")
      .mockResolvedValueOnce(null);

    render(<LoginRoute />);

    const loginScreen = screen.getByTestId("login-screen");
    expect(loginScreen.dataset.loading).toBe("true");
    expect(loginScreen.dataset.error).toBe("invalid-credentials");

    await press("submit-login");

    expect(authState.signInWithPassword).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
    });
    expect(router.push).not.toHaveBeenCalled();

    await press("submit-login");

    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("wires social sign-in on login with loading/errors and landing navigation", async () => {
    authState.oauthSigningIn = "google";
    authState.oauthError = "unknown";
    authState.signInWithOAuth
      .mockResolvedValueOnce("cancelled")
      .mockResolvedValueOnce("too-many-attempts")
      .mockResolvedValueOnce(null);

    render(<LoginRoute />);

    const loginScreen = screen.getByTestId("login-screen");
    expect(loginScreen.dataset.socialLoading).toBe("google");
    expect(loginScreen.dataset.socialError).toBe("unknown");

    await press("google-login");

    expect(authState.signInWithOAuth).toHaveBeenNthCalledWith(1, "google");
    expect(router.push).not.toHaveBeenCalled();

    await press("facebook-login");

    expect(authState.signInWithOAuth).toHaveBeenNthCalledWith(2, "facebook");
    expect(router.push).not.toHaveBeenCalled();

    await press("google-login");

    expect(authState.signInWithOAuth).toHaveBeenNthCalledWith(3, "google");
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("wires signup with locale, loading/errors and destinations", async () => {
    locale.current = "en";
    authState.signingUp = true;
    authState.signUpError = "email-in-use";
    authState.signUp
      .mockResolvedValueOnce({ status: "verification-required" })
      .mockResolvedValueOnce({ status: "authenticated", session: AUTHENTICATED_SESSION })
      .mockResolvedValueOnce({ status: "error", error: "email-in-use" });

    render(<RegisterRoute />);

    const registerScreen = screen.getByTestId("register-screen");
    expect(registerScreen.dataset.loading).toBe("true");
    expect(registerScreen.dataset.error).toBe("email-in-use");

    await press("submit-register");

    expect(authState.signUp).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
      locale: "en",
    });
    expect(router.push).toHaveBeenNthCalledWith(1, "/verify-email?email=hola%40example.com");

    await press("submit-register");
    expect(router.push).toHaveBeenNthCalledWith(2, "/owner/register");

    await press("submit-register");
    expect(router.push).toHaveBeenCalledTimes(2);
  });

  it("wires social sign-in on register with loading/errors and landing navigation", async () => {
    authState.oauthSigningIn = "facebook";
    authState.oauthError = "too-many-attempts";
    authState.signInWithOAuth.mockResolvedValueOnce("unknown").mockResolvedValueOnce(null);

    render(<RegisterRoute />);

    const registerScreen = screen.getByTestId("register-screen");
    expect(registerScreen.dataset.socialLoading).toBe("facebook");
    expect(registerScreen.dataset.socialError).toBe("too-many-attempts");

    await press("facebook-register");

    expect(authState.signInWithOAuth).toHaveBeenNthCalledWith(1, "facebook");
    expect(router.push).not.toHaveBeenCalled();

    await press("google-register");

    expect(authState.signInWithOAuth).toHaveBeenNthCalledWith(2, "google");
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("register navigates to sign in and verify email", () => {
    render(<RegisterRoute />);

    fireEvent.click(screen.getByText("go-signin"));

    expect(router.push).toHaveBeenCalledWith("/login");
  });

  it("wires email OTP verification and resend", async () => {
    params.current = { email: " hola@example.com " };
    authState.verifyingOtp = true;
    authState.verifyOtpError = "expired";
    authState.resendingOtp = true;
    authState.verifyOtp
      .mockResolvedValueOnce({ status: "error", error: "expired" })
      .mockResolvedValueOnce({ status: "verified", session: AUTHENTICATED_SESSION });

    render(<VerifyEmailRoute />);

    const verifyScreen = screen.getByTestId("verify-screen");
    expect(verifyScreen.dataset.email).toBe("hola@example.com");
    expect(verifyScreen.dataset.loading).toBe("true");
    expect(verifyScreen.dataset.resending).toBe("true");
    expect(verifyScreen.dataset.error).toBe("expired");

    await press("verify-code");

    expect(authState.verifyOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
    });
    expect(router.push).not.toHaveBeenCalled();

    await press("verify-code");
    expect(router.push).toHaveBeenCalledWith("/owner/register");

    await press("resend-code");
    expect(authState.resend).toHaveBeenCalledWith("hola@example.com");
  });

  it("wires password recovery requests and navigates on success", async () => {
    authState.requestingPasswordReset = true;
    authState.passwordResetRequestError = "too-many-attempts";
    authState.requestPasswordReset
      .mockResolvedValueOnce("too-many-attempts")
      .mockResolvedValueOnce(null);

    render(<ForgotPasswordRoute />);

    const forgotScreen = screen.getByTestId("forgot-screen");
    expect(forgotScreen.dataset.loading).toBe("true");
    expect(forgotScreen.dataset.error).toBe("too-many-attempts");

    await press("submit-forgot");

    expect(authState.requestPasswordReset).toHaveBeenCalledWith("hola@example.com");
    expect(router.push).not.toHaveBeenCalled();

    await press("submit-forgot");
    expect(router.push).toHaveBeenCalledWith("/recovery-sent?email=hola%40example.com");
  });

  it("recovery sent navigates to the reset screen", () => {
    params.current = { email: "hola@example.com" };
    render(<RecoverySentRoute />);

    fireEvent.click(screen.getByText("enter-code"));

    expect(router.push).toHaveBeenCalledWith("/reset-password?email=hola%40example.com");
  });

  it("wires recovery OTP verification, resend and password update", async () => {
    params.current = { email: " hola@example.com " };
    authState.verifyingRecoveryOtp = true;
    authState.recoveryOtpError = "invalid-code";
    authState.requestingPasswordReset = true;
    authState.updatingPassword = true;
    authState.updatePasswordError = "weak-password";
    authState.verifyRecoveryOtp
      .mockResolvedValueOnce({ status: "error", error: "invalid-code" })
      .mockResolvedValueOnce({ status: "verified", session: AUTHENTICATED_SESSION });
    authState.updatePassword.mockResolvedValueOnce("weak-password").mockResolvedValueOnce(null);

    render(<ResetPasswordRoute />);

    const verifyScreen = screen.getByTestId("verify-screen");
    expect(verifyScreen.dataset.email).toBe("hola@example.com");
    expect(verifyScreen.dataset.title).toBe("Recuperar contraseña");
    expect(verifyScreen.dataset.loading).toBe("true");
    expect(verifyScreen.dataset.resending).toBe("true");
    expect(verifyScreen.dataset.error).toBe("invalid-code");

    await press("verify-code");

    expect(authState.verifyRecoveryOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
    });
    expect(screen.queryByTestId("reset-screen")).toBeNull();

    await press("resend-code");
    expect(authState.requestPasswordReset).toHaveBeenCalledWith("hola@example.com");

    await press("verify-code");

    const resetScreen = screen.getByTestId("reset-screen");
    expect(resetScreen.dataset.loading).toBe("true");
    expect(resetScreen.dataset.error).toBe("weak-password");

    await press("submit-reset");

    expect(authState.updatePassword).toHaveBeenCalledWith("secret123");
    expect(router.push).not.toHaveBeenCalled();

    await press("submit-reset");
    expect(router.push).toHaveBeenCalledWith("/password-updated");
  });

  it("password updated navigates back to sign in", () => {
    render(<PasswordUpdatedRoute />);

    fireEvent.click(screen.getByText("go-login"));

    expect(router.push).toHaveBeenCalledWith("/login");
  });

  it("waits for an in-flight OAuth session before resolving the callback route", () => {
    authState.status = "loading";
    render(<AuthCallbackRoute />);
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.queryByTestId("player-dock-layout")).toBeNull();
    cleanup();

    authState.status = "unauthenticated";
    authState.oauthSigningIn = "google";
    render(<AuthCallbackRoute />);
    expect(router.replace).not.toHaveBeenCalled();
    cleanup();

    authState.oauthSigningIn = null;
    render(<AuthCallbackRoute />);
    expect(router.replace).toHaveBeenCalledWith("/login");
    cleanup();

    router.replace.mockClear();
    authState.status = "authenticated";
    render(<AuthCallbackRoute />);
    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
