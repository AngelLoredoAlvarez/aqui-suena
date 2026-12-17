// @vitest-environment jsdom

import { RegisterScreen } from "@aqui-suena/ui/auth/register-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("RegisterScreen", () => {
  afterEach(() => {
    cleanup();
  });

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
