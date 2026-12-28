// @vitest-environment jsdom

import { ForgotPasswordScreen } from "@aqui-suena/ui/auth/forgot-password-screen";
import { LoginScreen } from "@aqui-suena/ui/auth/login-screen";
import { emptyOtpDigits } from "@aqui-suena/ui/auth/otp-digits";
import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth/password-updated-screen";
import { RecoverySentScreen } from "@aqui-suena/ui/auth/recovery-sent-screen";
import { RegisterScreen } from "@aqui-suena/ui/auth/register-screen";
import { ResetPasswordScreen } from "@aqui-suena/ui/auth/reset-password-screen";
import { VerifyEmailScreen } from "@aqui-suena/ui/auth/verify-email-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const email = "hola@example.com";

afterEach(cleanup);

describe("LoginScreen", () => {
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

describe("RegisterScreen", () => {
  it("renders the register composition", () => {
    renderWithProviders(<RegisterScreen variant="web" />);

    expect(screen.getAllByText(en.createAccount).length).toBeGreaterThan(0);
    expect((screen.getAllByText(en.createAccount)[0] as HTMLElement).style.textAlign).toBe(
      "center",
    );
    expect(screen.getByText(en.continueWithGoogle)).not.toBeNull();
    expect(screen.getByLabelText(en.emailLabel)).not.toBeNull();
    expect(screen.getByLabelText(en.passwordLabel)).not.toBeNull();
    expect(screen.getByLabelText(en.confirmPasswordLabel)).not.toBeNull();
    expect(screen.getByText(en.emailUsageHint)).not.toBeNull();
    expect(screen.getByTestId("auth-register-submit")).not.toBeNull();
  });

  it("pairs email and password in one row on tablet", () => {
    renderWithProviders(<RegisterScreen variant="tablet" />);

    const row = screen.getByTestId("register-credentials-row");

    expect(row.contains(screen.getByLabelText(en.emailLabel))).toBe(true);
    expect(row.contains(screen.getByLabelText(en.passwordLabel))).toBe(true);
  });

  it("validates email, password and confirmation before submitting", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<RegisterScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.emailLabel), { target: { value: "hola" } });
    fireEvent.change(screen.getByLabelText(en.passwordLabel), { target: { value: "short" } });
    fireEvent.change(screen.getByLabelText(en.confirmPasswordLabel), {
      target: { value: "other" },
    });
    fireEvent.click(screen.getByTestId("auth-register-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.invalidEmail)).not.toBeNull();
    expect(screen.getByText(en.passwordTooShort(8))).not.toBeNull();
    expect(screen.getByText(en.passwordMismatch)).not.toBeNull();
  });

  it("submits valid values", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<RegisterScreen variant="mobile" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(en.emailLabel), {
      target: { value: "hola@example.com" },
    });
    fireEvent.change(screen.getByLabelText(en.passwordLabel), {
      target: { value: "secret123" },
    });
    fireEvent.change(screen.getByLabelText(en.confirmPasswordLabel), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByTestId("auth-register-submit"));

    expect(onSubmit).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
      confirmation: "secret123",
    });
  });

  it("navigates back to sign in", () => {
    const onSignIn = vi.fn();
    renderWithProviders(<RegisterScreen variant="mobile" onSignIn={onSignIn} />);

    fireEvent.click(screen.getByRole("tab", { name: en.signIn }));

    expect(onSignIn).toHaveBeenCalledOnce();
  });

  it("disables submission while loading", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<RegisterScreen variant="mobile" onSubmit={onSubmit} loading />);

    fireEvent.click(screen.getByTestId("auth-register-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId("auth-register-submit").getAttribute("aria-disabled")).toBe("true");
  });

  it("shows registration errors", () => {
    const { rerender } = renderWithProviders(<RegisterScreen variant="web" error="email-in-use" />);

    expect(screen.getByRole("alert").textContent).toContain(en.emailAlreadyRegistered);

    rerender(<RegisterScreen variant="web" error="weak-password" />);
    expect(screen.getByRole("alert").textContent).toContain(en.weakPassword);
  });

  it("invokes the Google callback and keeps Facebook temporarily disabled", () => {
    const onGoogle = vi.fn();
    const onFacebook = vi.fn();
    renderWithProviders(
      <RegisterScreen variant="mobile" onGoogle={onGoogle} onFacebook={onFacebook} />,
    );

    const google = screen.getByTestId("auth-social-google");
    const facebook = screen.getByTestId("auth-social-facebook");

    expect(google.getAttribute("aria-disabled")).not.toBe("true");
    expect(facebook.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(google);
    fireEvent.click(facebook);

    expect(onGoogle).toHaveBeenCalledOnce();
    expect(onFacebook).not.toHaveBeenCalled();
  });

  it("shows social sign-up errors with the existing alert and ignores cancellation", () => {
    const { rerender } = renderWithProviders(
      <RegisterScreen variant="web" socialError="unknown" />,
    );

    expect(screen.getByRole("alert").textContent).toContain(en.authGenericError);

    rerender(<RegisterScreen variant="web" socialError="too-many-attempts" />);
    expect(screen.getByRole("alert").textContent).toContain(en.tooManyAttempts);

    rerender(<RegisterScreen variant="web" socialError="cancelled" />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("disables social buttons while an OAuth sign-in is loading", () => {
    renderWithProviders(<RegisterScreen variant="mobile" socialLoading="facebook" />);

    expect(screen.getByTestId("auth-social-google").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByTestId("auth-social-facebook").getAttribute("aria-disabled")).toBe("true");
  });
});

describe("VerifyEmailScreen", () => {
  it("renders the code entry with the email copy", () => {
    renderWithProviders(<VerifyEmailScreen variant="web" email={email} resendSeconds={45} />);

    expect(screen.getByText(en.verifyEmailTitle)).not.toBeNull();
    expect(screen.getByText(en.enterCode)).not.toBeNull();
    expect(screen.getByText(en.codeSentTo(email))).not.toBeNull();
    expect(screen.getByLabelText(en.otpDigitLabel(1))).not.toBeNull();
    expect(screen.getByText(en.resendCodeIn("0:45"))).not.toBeNull();
  });

  it("accepts a custom title for other OTP flows", () => {
    renderWithProviders(
      <VerifyEmailScreen
        variant="web"
        email={email}
        title={en.recoverPasswordTitle}
        titleAlign="center"
        resendSeconds={45}
      />,
    );

    expect(screen.getByText(en.recoverPasswordTitle)).not.toBeNull();
    expect((screen.getByText(en.recoverPasswordTitle) as HTMLElement).style.textAlign).toBe(
      "center",
    );
    expect(screen.queryByText(en.verifyEmailTitle)).toBeNull();
    expect(screen.getByText(en.codeSentTo(email))).not.toBeNull();
  });

  it("requires a complete code before verifying", () => {
    const onVerify = vi.fn();
    renderWithProviders(<VerifyEmailScreen variant="mobile" email={email} onVerify={onVerify} />);

    fireEvent.click(screen.getByTestId("auth-verify-submit"));

    expect(onVerify).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(en.codeRequired);
  });

  it("verifies a complete code", () => {
    const onVerify = vi.fn();
    renderWithProviders(<VerifyEmailScreen variant="mobile" email={email} onVerify={onVerify} />);

    fireEvent.change(screen.getByLabelText(en.otpDigitLabel(1)), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByTestId("auth-verify-submit"));

    expect(onVerify).toHaveBeenCalledWith("123456");
  });

  it("shows the invalid and expired alerts", () => {
    const { rerender } = renderWithProviders(
      <VerifyEmailScreen variant="web" email={email} error="invalid-code" />,
    );

    expect(screen.getByRole("alert").textContent).toContain(en.codeInvalid);

    rerender(<VerifyEmailScreen variant="web" email={email} error="expired" />);
    expect(screen.getByRole("alert").textContent).toContain(en.codeExpired);
  });

  it("enables resend when the countdown finished", () => {
    const onResend = vi.fn();
    renderWithProviders(
      <VerifyEmailScreen variant="mobile" email={email} resendSeconds={0} onResend={onResend} />,
    );

    expect(screen.queryByText(en.resendCodeIn("0:00"))).toBeNull();
    fireEvent.click(screen.getByText(en.resendCode));

    expect(onResend).toHaveBeenCalledOnce();
  });

  it("restarts the countdown after resending and blocks resend while sending", () => {
    vi.useFakeTimers();

    try {
      const onResend = vi.fn();

      const { rerender } = renderWithProviders(
        <VerifyEmailScreen variant="mobile" email={email} resendSeconds={1} onResend={onResend} />,
      );

      expect(screen.getByText(en.resendCodeIn("0:01"))).not.toBeNull();

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      fireEvent.click(screen.getByText(en.resendCode));

      expect(onResend).toHaveBeenCalledOnce();
      expect(screen.getByText(en.resendCodeIn("0:01"))).not.toBeNull();

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      rerender(
        <VerifyEmailScreen
          variant="mobile"
          email={email}
          resendSeconds={1}
          onResend={onResend}
          resending
        />,
      );

      fireEvent.click(screen.getByText(en.resendCode));

      expect(onResend).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("exposes the empty digits helper for parent state", () => {
    expect(emptyOtpDigits()).toHaveLength(6);
  });
});

describe("ForgotPasswordScreen", () => {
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
  it("confirms the new password and returns to sign in", () => {
    const onSignIn = vi.fn();
    renderWithProviders(<PasswordUpdatedScreen variant="mobile" onSignIn={onSignIn} />);

    expect(screen.getByText(en.passwordUpdatedTitle)).not.toBeNull();
    expect(screen.getByText(en.passwordUpdatedBody)).not.toBeNull();
    fireEvent.click(screen.getByText(en.signIn));
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});
