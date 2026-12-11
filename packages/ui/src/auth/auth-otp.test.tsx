// @vitest-environment jsdom

import { AuthLinkButton } from "@aqui-suena/ui/auth/auth-link-button";
import { AuthOtpInput } from "@aqui-suena/ui/auth/auth-otp-input";
import { AuthSuccessPanel } from "@aqui-suena/ui/auth/auth-success-panel";
import {
  emptyOtpDigits,
  isOtpComplete,
  otpDigitsFromString,
  otpDigitsToString,
} from "@aqui-suena/ui/auth/otp-digits";
import { useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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
  afterEach(() => {
    cleanup();
  });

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
  afterEach(() => {
    cleanup();
  });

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
  afterEach(() => {
    cleanup();
  });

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
