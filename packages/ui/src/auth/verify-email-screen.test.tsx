// @vitest-environment jsdom

import { emptyOtpDigits } from "@aqui-suena/ui/auth/otp-digits";
import { VerifyEmailScreen } from "@aqui-suena/ui/auth/verify-email-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const email = "hola@example.com";

describe("VerifyEmailScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the code entry with the email copy", () => {
    renderWithProviders(<VerifyEmailScreen variant="web" email={email} resendSeconds={45} />);

    expect(screen.getByText(en.verifyEmailTitle)).not.toBeNull();
    expect(screen.getByText(en.enterCode)).not.toBeNull();
    expect(screen.getByText(en.codeSentTo(email))).not.toBeNull();
    expect(screen.getByLabelText(en.otpDigitLabel(1))).not.toBeNull();
    expect(screen.getByText(en.resendCodeIn("0:45"))).not.toBeNull();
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

  it("exposes the empty digits helper for parent state", () => {
    expect(emptyOtpDigits()).toHaveLength(6);
  });
});
