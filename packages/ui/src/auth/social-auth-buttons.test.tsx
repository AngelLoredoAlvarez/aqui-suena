// @vitest-environment jsdom

import { SocialAuthButtons } from "@aqui-suena/ui/auth/social-auth-buttons";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("SocialAuthButtons", () => {
  afterEach(() => {
    cleanup();
  });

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
