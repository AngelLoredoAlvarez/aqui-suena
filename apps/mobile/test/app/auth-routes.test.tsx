// @vitest-environment jsdom

import ForgotPasswordRoute from "@aqui-suena/mobile/app/forgot-password";
import LoginRoute from "@aqui-suena/mobile/app/login";
import PasswordUpdatedRoute from "@aqui-suena/mobile/app/password-updated";
import RecoverySentRoute from "@aqui-suena/mobile/app/recovery-sent";
import RegisterRoute from "@aqui-suena/mobile/app/register";
import ResetPasswordRoute from "@aqui-suena/mobile/app/reset-password";
import VerifyEmailRoute from "@aqui-suena/mobile/app/verify-email";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { authEmailPath } from "@aqui-suena/ui/auth/routes";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));
const params = vi.hoisted(() => ({ current: {} as { email?: string } }));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => params.current,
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
  LoginScreen: ({
    variant,
    onCreateAccount,
    onForgotPassword,
  }: {
    variant?: string;
    onCreateAccount?: () => void;
    onForgotPassword?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "login-screen", "data-variant": variant },
      React.createElement("button", { type: "button", onClick: onCreateAccount }, "go-register"),
      React.createElement("button", { type: "button", onClick: onForgotPassword }, "go-forgot"),
    ),
  RegisterScreen: ({
    onSignIn,
    onSubmit,
  }: {
    onSignIn?: () => void;
    onSubmit?: (values: { email: string; password: string; confirmation: string }) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "register-screen" },
      React.createElement("button", { type: "button", onClick: onSignIn }, "go-signin"),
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
  VerifyEmailScreen: ({ email }: { email: string }) =>
    React.createElement("div", { "data-testid": "verify-screen", "data-email": email }),
  ForgotPasswordScreen: ({ onSubmit }: { onSubmit?: (values: { email: string }) => void }) =>
    React.createElement(
      "button",
      { type: "button", onClick: () => onSubmit?.({ email: "hola@example.com" }) },
      "submit-forgot",
    ),
  RecoverySentScreen: ({ onEnterCode }: { onEnterCode?: () => void }) =>
    React.createElement("button", { type: "button", onClick: onEnterCode }, "enter-code"),
  ResetPasswordScreen: ({ onSubmit }: { onSubmit?: () => void }) =>
    React.createElement("button", { type: "button", onClick: onSubmit }, "submit-reset"),
  PasswordUpdatedScreen: ({ onSignIn }: { onSignIn?: () => void }) =>
    React.createElement("button", { type: "button", onClick: onSignIn }, "go-login"),
}));

describe("mobile auth routes", () => {
  beforeEach(() => {
    router.push.mockClear();
    params.current = {};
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

  it("register navigates to sign in and verify email", () => {
    render(<RegisterRoute />);

    fireEvent.click(screen.getByText("go-signin"));
    fireEvent.click(screen.getByText("submit-register"));

    expect(router.push).toHaveBeenNthCalledWith(1, "/login");
    expect(router.push).toHaveBeenNthCalledWith(2, "/verify-email?email=hola%40example.com");
  });

  it("verify email reads the email parameter", () => {
    params.current = { email: " hola@example.com " };
    render(<VerifyEmailRoute />);

    expect(screen.getByTestId("verify-screen").getAttribute("data-email")).toBe("hola@example.com");
  });

  it("forgot password navigates to the sent confirmation", () => {
    render(<ForgotPasswordRoute />);

    fireEvent.click(screen.getByText("submit-forgot"));

    expect(router.push).toHaveBeenCalledWith("/recovery-sent?email=hola%40example.com");
  });

  it("recovery sent navigates to the reset screen", () => {
    params.current = { email: "hola@example.com" };
    render(<RecoverySentRoute />);

    fireEvent.click(screen.getByText("enter-code"));

    expect(router.push).toHaveBeenCalledWith("/reset-password?email=hola%40example.com");
  });

  it("reset password navigates to the updated confirmation", () => {
    render(<ResetPasswordRoute />);

    fireEvent.click(screen.getByText("submit-reset"));

    expect(router.push).toHaveBeenCalledWith("/password-updated");
  });

  it("password updated navigates back to sign in", () => {
    render(<PasswordUpdatedRoute />);

    fireEvent.click(screen.getByText("go-login"));

    expect(router.push).toHaveBeenCalledWith("/login");
  });
});
