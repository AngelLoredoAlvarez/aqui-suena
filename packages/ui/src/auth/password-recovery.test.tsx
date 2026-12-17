// @vitest-environment jsdom

import { ForgotPasswordScreen } from "@aqui-suena/ui/auth/forgot-password-screen";
import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth/password-updated-screen";
import { RecoverySentScreen } from "@aqui-suena/ui/auth/recovery-sent-screen";
import { ResetPasswordScreen } from "@aqui-suena/ui/auth/reset-password-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const email = "hola@example.com";

describe("ForgotPasswordScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the recovery request form", () => {
    renderWithProviders(<ForgotPasswordScreen variant="web" />);

    expect(screen.getByText(en.recoverPasswordTitle)).not.toBeNull();
    expect(screen.getByText(en.forgotPassword)).not.toBeNull();
    expect(screen.getByText(en.recoverIntro)).not.toBeNull();
    expect(screen.getByLabelText(en.emailLabel)).not.toBeNull();
    expect(screen.getByTestId("auth-forgot-submit")).not.toBeNull();
  });

  it("centers the recovery title and heading", () => {
    renderWithProviders(<ForgotPasswordScreen variant="mobile" />);

    expect((screen.getByText(en.recoverPasswordTitle) as HTMLElement).style.textAlign).toBe(
      "center",
    );
    expect((screen.getByText(en.forgotPassword) as HTMLElement).style.textAlign).toBe("center");
  });

  it("validates the email before sending", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<ForgotPasswordScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("auth-forgot-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.requiredField)).not.toBeNull();
  });

  it("sends a valid email", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<ForgotPasswordScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.emailLabel), { target: { value: email } });
    fireEvent.click(screen.getByTestId("auth-forgot-submit"));

    expect(onSubmit).toHaveBeenCalledWith({ email });
  });

  it("disables submission while loading", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<ForgotPasswordScreen variant="mobile" onSubmit={onSubmit} loading />);

    fireEvent.click(screen.getByTestId("auth-forgot-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId("auth-forgot-submit").getAttribute("aria-disabled")).toBe("true");
  });

  it("shows the mapped recovery request errors", () => {
    const { rerender } = renderWithProviders(
      <ForgotPasswordScreen variant="web" error="too-many-attempts" />,
    );

    expect(screen.getByRole("alert").textContent).toContain(en.tooManyAttempts);

    rerender(<ForgotPasswordScreen variant="web" error="invalid-email" />);
    expect(screen.getByRole("alert").textContent).toContain(en.invalidEmail);

    rerender(<ForgotPasswordScreen variant="web" error="unknown" />);
    expect(screen.getByRole("alert").textContent).toContain(en.authGenericError);

    rerender(<ForgotPasswordScreen variant="web" error={null} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("RecoverySentScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("confirms the email and continues to the code step", () => {
    const onEnterCode = vi.fn();
    renderWithProviders(
      <RecoverySentScreen variant="web" email={email} onEnterCode={onEnterCode} />,
    );

    expect(screen.getByText(en.checkEmailTitle)).not.toBeNull();
    expect(screen.getByText(en.checkEmailBody(email))).not.toBeNull();
    expect((screen.getByText(en.recoverPasswordTitle) as HTMLElement).style.textAlign).toBe(
      "center",
    );
    fireEvent.click(screen.getByText(en.enterCodeAction));
    expect(onEnterCode).toHaveBeenCalledOnce();
  });
});

describe("ResetPasswordScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the new password form", () => {
    renderWithProviders(<ResetPasswordScreen variant="web" />);

    expect(screen.getAllByText(en.newPasswordTitle).length).toBeGreaterThan(0);
    expect(screen.getByText(en.newPasswordHeading)).not.toBeNull();
    expect(screen.getByText(en.newPasswordIntro)).not.toBeNull();
    expect(screen.getByLabelText(en.newPasswordTitle)).not.toBeNull();
    expect(screen.getByLabelText(en.confirmPasswordLabel)).not.toBeNull();
    expect(screen.getByTestId("auth-reset-submit")).not.toBeNull();
  });

  it("validates the password and confirmation", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<ResetPasswordScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.newPasswordTitle), {
      target: { value: "short" },
    });
    fireEvent.change(screen.getByLabelText(en.confirmPasswordLabel), {
      target: { value: "other" },
    });
    fireEvent.click(screen.getByTestId("auth-reset-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.passwordTooShort(8))).not.toBeNull();
    expect(screen.getByText(en.passwordMismatch)).not.toBeNull();
  });

  it("submits a valid new password", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<ResetPasswordScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.newPasswordTitle), {
      target: { value: "secret123" },
    });
    fireEvent.change(screen.getByLabelText(en.confirmPasswordLabel), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByTestId("auth-reset-submit"));

    expect(onSubmit).toHaveBeenCalledWith({ password: "secret123", confirmation: "secret123" });
  });

  it("shows the mapped password update errors", () => {
    const { rerender } = renderWithProviders(
      <ResetPasswordScreen variant="web" error="weak-password" />,
    );

    expect(screen.getByRole("alert").textContent).toContain(en.weakPassword);

    rerender(<ResetPasswordScreen variant="web" error="unknown" />);
    expect(screen.getByRole("alert").textContent).toContain(en.authGenericError);

    rerender(<ResetPasswordScreen variant="web" error={null} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("PasswordUpdatedScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("confirms the new password and returns to sign in", () => {
    const onSignIn = vi.fn();
    renderWithProviders(<PasswordUpdatedScreen variant="mobile" onSignIn={onSignIn} />);

    expect(screen.getByText(en.passwordUpdatedTitle)).not.toBeNull();
    expect(screen.getByText(en.passwordUpdatedBody)).not.toBeNull();
    fireEvent.click(screen.getByText(en.signIn));
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});
