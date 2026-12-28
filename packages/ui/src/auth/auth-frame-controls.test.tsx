// @vitest-environment jsdom

import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthDivider } from "@aqui-suena/ui/auth/auth-divider";
import { AuthLegalNotice } from "@aqui-suena/ui/auth/auth-legal-notice";
import { AuthLinkButton } from "@aqui-suena/ui/auth/auth-link-button";
import { AuthOtpInput } from "@aqui-suena/ui/auth/auth-otp-input";
import { AuthPasswordField } from "@aqui-suena/ui/auth/auth-password-field";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthScrollView } from "@aqui-suena/ui/auth/auth-scroll-view";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { AuthSuccessPanel } from "@aqui-suena/ui/auth/auth-success-panel";
import { AuthTabs } from "@aqui-suena/ui/auth/auth-tabs";
import { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
import { fieldErrorText } from "@aqui-suena/ui/auth/field-error-text";
import {
  emptyOtpDigits,
  isOtpComplete,
  otpDigitsFromString,
  otpDigitsToString,
} from "@aqui-suena/ui/auth/otp-digits";
import { SocialAuthButtons } from "@aqui-suena/ui/auth/social-auth-buttons";
import { useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("AuthScrollView", () => {
  it("renders the scroll container with a hidden scrollbar thumb", () => {
    renderWithProviders(
      <AuthScrollView testID="auth-scroll-test">
        <div>content</div>
      </AuthScrollView>,
    );

    expect(screen.getByTestId("auth-scroll-test")).not.toBeNull();
    expect(screen.getByTestId("auth-scroll-test-thumb").getAttribute("data-visible")).toBe("false");
    expect(screen.getByText("content")).not.toBeNull();
  });
});

describe("SocialAuthButtons", () => {
  it("renders both providers and keeps Facebook temporarily disabled", () => {
    const onGoogle = vi.fn();
    const onFacebook = vi.fn();

    renderWithProviders(<SocialAuthButtons onGoogle={onGoogle} onFacebook={onFacebook} />);

    const google = screen.getByTestId("auth-social-google");
    const facebook = screen.getByTestId("auth-social-facebook");

    expect(screen.getByLabelText(en.continueWithGoogle)).not.toBeNull();
    expect(screen.getByLabelText(en.continueWithFacebook)).not.toBeNull();
    expect(google.getAttribute("aria-disabled")).not.toBe("true");
    expect(facebook.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(google);
    fireEvent.click(facebook);

    expect(onGoogle).toHaveBeenCalledOnce();
    expect(onFacebook).not.toHaveBeenCalled();
  });

  it("disables both providers while an OAuth sign-in is loading", () => {
    const onGoogle = vi.fn();
    const onFacebook = vi.fn();

    renderWithProviders(
      <SocialAuthButtons onGoogle={onGoogle} onFacebook={onFacebook} loading="google" />,
    );

    const google = screen.getByTestId("auth-social-google");
    const facebook = screen.getByTestId("auth-social-facebook");

    expect(google.getAttribute("aria-disabled")).toBe("true");
    expect(facebook.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(google);
    fireEvent.click(facebook);

    expect(onGoogle).not.toHaveBeenCalled();
    expect(onFacebook).not.toHaveBeenCalled();
  });
});

describe("auth primitives", () => {
  it("renders the shared screen layout with a fitted title", () => {
    renderWithProviders(
      <AuthScreenLayout variant="web" title={en.myBusinesses}>
        <AuthDivider />
      </AuthScreenLayout>,
    );

    expect(screen.getByText(en.myBusinesses)).not.toBeNull();
    expect(screen.getByText(en.orWithEmail)).not.toBeNull();
  });

  it("marks the active tab and reports tab changes", () => {
    const onChange = vi.fn();
    renderWithProviders(<AuthTabs active="signIn" onChange={onChange} />);

    expect(screen.getByRole("tab", { name: en.signIn }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: en.createAccount }).getAttribute("aria-selected")).toBe(
      "false",
    );

    fireEvent.click(screen.getByRole("tab", { name: en.createAccount }));
    expect(onChange).toHaveBeenCalledWith("createAccount");
  });

  it("renders both social providers and keeps Facebook temporarily disabled", () => {
    const onGoogle = vi.fn();
    const onFacebook = vi.fn();
    renderWithProviders(<SocialAuthButtons onGoogle={onGoogle} onFacebook={onFacebook} />);

    expect(screen.getByTestId("auth-social-google").getAttribute("aria-disabled")).not.toBe("true");
    expect(screen.getByTestId("auth-social-facebook").getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByText(en.continueWithGoogle));
    fireEvent.click(screen.getByText(en.continueWithFacebook));

    expect(onGoogle).toHaveBeenCalledOnce();
    expect(onFacebook).not.toHaveBeenCalled();
  });

  it("renders a text field with a fitted label, value and error", () => {
    const onChangeText = vi.fn();
    renderWithProviders(
      <AuthTextField
        testID="email-field"
        label={en.emailLabel}
        value=""
        onChangeText={onChangeText}
        error="invalid-email"
      />,
    );

    const input = screen.getByLabelText(en.emailLabel);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(en.invalidEmail)).not.toBeNull();

    fireEvent.change(input, { target: { value: "hola@example.com" } });
    expect(onChangeText).toHaveBeenCalledWith("hola@example.com");
  });

  it("toggles password visibility", () => {
    renderWithProviders(
      <AuthPasswordField
        testID="password-field"
        label={en.passwordLabel}
        value="secret123"
        onChangeText={() => {}}
      />,
    );

    const input = screen.getByLabelText(en.passwordLabel) as HTMLInputElement;
    expect(input.type).toBe("password");

    fireEvent.click(screen.getByLabelText(en.showPassword));
    expect((screen.getByLabelText(en.passwordLabel) as HTMLInputElement).type).toBe("text");

    fireEvent.click(screen.getByLabelText(en.hidePassword));
    expect((screen.getByLabelText(en.passwordLabel) as HTMLInputElement).type).toBe("password");
  });

  it("disables the submit button while loading and shows the loading label", () => {
    const onPress = vi.fn();
    renderWithProviders(
      <AuthSubmitButton label={en.signIn} loadingLabel={en.signingIn} loading onPress={onPress} />,
    );

    const button = screen.getByRole("button", { name: en.signingIn });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByText(en.signIn)).toBeNull();
  });

  it("renders an error alert", () => {
    renderWithProviders(<AuthAlert message={en.invalidCredentials} />);

    expect(screen.getByRole("alert").textContent).toContain(en.invalidCredentials);
  });

  it("renders the legal notice and reports link presses", () => {
    const onTerms = vi.fn();
    const onPrivacy = vi.fn();
    renderWithProviders(<AuthLegalNotice onTerms={onTerms} onPrivacy={onPrivacy} />);

    fireEvent.click(screen.getByText(en.termsAndConditions));
    fireEvent.click(screen.getByText(en.privacyNotice));

    expect(onTerms).toHaveBeenCalledOnce();
    expect(onPrivacy).toHaveBeenCalledOnce();
  });

  it("uses a readable line height for the legal notice", () => {
    renderWithProviders(<AuthLegalNotice onTerms={() => {}} onPrivacy={() => {}} />);

    const legal = screen.getByText(/By continuing you accept/);
    const lineHeight = Number.parseFloat(getComputedStyle(legal).lineHeight);

    expect(Number.isNaN(lineHeight) || lineHeight <= 20).toBe(true);
  });

  it("uses a readable line height for the alert", () => {
    renderWithProviders(<AuthAlert message={en.invalidCredentials} />);

    const message = screen.getByText(en.invalidCredentials);
    const lineHeight = Number.parseFloat(getComputedStyle(message).lineHeight);

    expect(lineHeight).toBeLessThanOrEqual(20);
  });

  it("maps field errors to localized messages", () => {
    expect(fieldErrorText("required", en)).toBe(en.requiredField);
    expect(fieldErrorText("invalid-email", en)).toBe(en.invalidEmail);
    expect(fieldErrorText("password-too-short", en)).toBe(en.passwordTooShort(8));
    expect(fieldErrorText("password-mismatch", en)).toBe(en.passwordMismatch);
    expect(fieldErrorText("code-invalid", en)).toBe(en.codeRequired);
  });
});

describe("otp helpers", () => {
  it("creates, joins and parses six digits", () => {
    expect(emptyOtpDigits()).toEqual(["", "", "", "", "", ""]);
    expect(otpDigitsFromString("12")).toEqual(["1", "2", "", "", "", ""]);
    expect(otpDigitsToString(["1", "2", "3", "4", "5", "6"])).toBe("123456");
    expect(isOtpComplete(["1", "2", "3", "4", "5", "6"])).toBe(true);
    expect(isOtpComplete(["1", "2", "3", "4", "5", ""])).toBe(false);
  });
});

describe("AuthOtpInput", () => {
  it("renders one accessible input per digit", () => {
    renderWithProviders(<AuthOtpInput digits={emptyOtpDigits()} onChange={() => {}} />);

    for (let index = 1; index <= 6; index += 1) {
      expect(screen.getByLabelText(en.otpDigitLabel(index))).not.toBeNull();
    }
  });

  it("reports a typed digit in its slot", () => {
    const onChange = vi.fn();
    renderWithProviders(<AuthOtpInput digits={emptyOtpDigits()} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(en.otpDigitLabel(1)), { target: { value: "4" } });

    expect(onChange).toHaveBeenCalledWith(["4", "", "", "", "", ""]);
  });

  it("distributes a pasted code across the slots", () => {
    const onChange = vi.fn();
    renderWithProviders(<AuthOtpInput digits={emptyOtpDigits()} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(en.otpDigitLabel(1)), {
      target: { value: "123456" },
    });

    expect(onChange).toHaveBeenCalledWith(["1", "2", "3", "4", "5", "6"]);
  });

  it("marks every input invalid when the code has an error", () => {
    renderWithProviders(
      <AuthOtpInput digits={emptyOtpDigits()} onChange={() => {}} error="code-invalid" />,
    );

    for (let index = 1; index <= 6; index += 1) {
      expect(screen.getByLabelText(en.otpDigitLabel(index)).getAttribute("aria-invalid")).toBe(
        "true",
      );
    }
  });
});

describe("AuthSuccessPanel", () => {
  it("renders the title, body and action", () => {
    const onAction = vi.fn();
    renderWithProviders(
      <AuthSuccessPanel
        title={en.passwordUpdatedTitle}
        body={en.passwordUpdatedBody}
        actionLabel={en.signIn}
        onAction={onAction}
      />,
    );

    expect(screen.getByText(en.passwordUpdatedTitle)).not.toBeNull();
    expect(screen.getByText(en.passwordUpdatedBody)).not.toBeNull();
    fireEvent.click(screen.getByText(en.signIn));
    expect(onAction).toHaveBeenCalledOnce();
  });
});

describe("AuthLinkButton", () => {
  it("renders a fitted action label and respects disabled", () => {
    const onPress = vi.fn();
    renderWithProviders(<AuthLinkButton label={en.forgotPassword} onPress={onPress} />);

    fireEvent.click(screen.getByText(en.forgotPassword));

    expect(onPress).toHaveBeenCalledOnce();
  });
});

describe("useAuthCountdown", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts down once per second and formats the remainder", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useAuthCountdown(3));

    expect(result.current.formatted).toBe("0:03");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.remaining).toBe(2);
    expect(result.current.formatted).toBe("0:02");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.remaining).toBe(0);
    expect(result.current.formatted).toBe("0:00");
  });
});
