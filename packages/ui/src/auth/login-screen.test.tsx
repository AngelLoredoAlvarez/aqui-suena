// @vitest-environment jsdom

import { LoginScreen } from "@aqui-suena/ui/auth/login-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("LoginScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the shared auth composition", () => {
    renderWithProviders(<LoginScreen variant="web" />);

    expect(screen.getByText(en.myBusinesses)).not.toBeNull();
    expect((screen.getByText(en.myBusinesses) as HTMLElement).style.textAlign).toBe("center");
    expect(screen.getByRole("tab", { name: en.signIn })).not.toBeNull();
    expect(screen.getByText(en.continueWithGoogle)).not.toBeNull();
    expect(screen.getByLabelText(en.emailLabel)).not.toBeNull();
    expect(screen.getByLabelText(en.passwordLabel)).not.toBeNull();
    expect(screen.getByText(en.forgotPassword)).not.toBeNull();
    expect(screen.getByTestId("auth-login-submit")).not.toBeNull();
  });

  it("validates required fields before submitting", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<LoginScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("auth-login-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText(en.requiredField).length).toBeGreaterThanOrEqual(2);
  });

  it("submits valid credentials", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<LoginScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.emailLabel), {
      target: { value: "hola@example.com" },
    });
    fireEvent.change(screen.getByLabelText(en.passwordLabel), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByTestId("auth-login-submit"));

    expect(onSubmit).toHaveBeenCalledWith({ email: "hola@example.com", password: "secret123" });
  });

  it("shows the invalid credentials alert", () => {
    renderWithProviders(<LoginScreen variant="web" error="invalid-credentials" />);

    expect(screen.getByRole("alert").textContent).toContain(en.invalidCredentials);
  });

  it("disables the form while blocked and shows the countdown", () => {
    renderWithProviders(<LoginScreen variant="web" blockedSeconds={14} />);

    const submit = screen.getByTestId("auth-login-submit");
    expect(submit.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText(en.tryAgainIn("0:14"))).not.toBeNull();
    expect(screen.getByRole("alert").textContent).toContain(en.tooManyAttempts);
  });

  it("navigates to create account and forgot password", () => {
    const onCreateAccount = vi.fn();
    const onForgotPassword = vi.fn();
    renderWithProviders(
      <LoginScreen
        variant="mobile"
        onCreateAccount={onCreateAccount}
        onForgotPassword={onForgotPassword}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: en.createAccount }));
    fireEvent.click(screen.getByText(en.forgotPassword));

    expect(onCreateAccount).toHaveBeenCalledOnce();
    expect(onForgotPassword).toHaveBeenCalledOnce();
  });

  it("invokes the Google callback and keeps Facebook temporarily disabled", () => {
    const onGoogle = vi.fn();
    const onFacebook = vi.fn();
    renderWithProviders(<LoginScreen variant="web" onGoogle={onGoogle} onFacebook={onFacebook} />);

    const google = screen.getByTestId("auth-social-google");
    const facebook = screen.getByTestId("auth-social-facebook");

    expect(google.getAttribute("aria-disabled")).not.toBe("true");
    expect(facebook.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(google);
    fireEvent.click(facebook);

    expect(onGoogle).toHaveBeenCalledOnce();
    expect(onFacebook).not.toHaveBeenCalled();
  });

  it("shows social sign-in errors with the existing alert and ignores cancellation", () => {
    const { rerender } = renderWithProviders(
      <LoginScreen variant="web" socialError="too-many-attempts" />,
    );

    expect(screen.getByRole("alert").textContent).toContain(en.tooManyAttempts);

    rerender(<LoginScreen variant="web" socialError="unknown" />);
    expect(screen.getByRole("alert").textContent).toContain(en.authGenericError);

    rerender(<LoginScreen variant="web" socialError="cancelled" />);
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(<LoginScreen variant="web" socialError={null} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("disables social buttons while an OAuth sign-in is loading", () => {
    renderWithProviders(<LoginScreen variant="mobile" socialLoading="google" />);

    expect(screen.getByTestId("auth-social-google").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByTestId("auth-social-facebook").getAttribute("aria-disabled")).toBe("true");
  });
});
