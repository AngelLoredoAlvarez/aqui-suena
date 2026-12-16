// @vitest-environment jsdom

import { LoginScreen } from "@aqui-suena/ui/auth/login-screen";
import { RegisterScreen } from "@aqui-suena/ui/auth/register-screen";
import { en } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();
  const React = await import("react");

  return {
    ...actual,
    Input: (props: Record<string, unknown>) => {
      const radius = props.rounded ?? props.borderRadius;

      if (typeof radius !== "number") {
        throw new Error("Android TextInput requires a numeric corner radius");
      }

      return React.createElement(actual.Input, props);
    },
  };
});

describe("auth inputs on native", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders login with numeric input corner radii", () => {
    renderWithProviders(<LoginScreen variant="mobile" />);

    expect(screen.getByLabelText(en.emailLabel)).toBeTruthy();
    expect(screen.getByLabelText(en.passwordLabel)).toBeTruthy();
  });

  it("renders registration with numeric input corner radii", () => {
    renderWithProviders(<RegisterScreen variant="mobile" />);

    expect(screen.getByLabelText(en.emailLabel)).toBeTruthy();
    expect(screen.getByLabelText(en.passwordLabel)).toBeTruthy();
    expect(screen.getByLabelText(en.confirmPasswordLabel)).toBeTruthy();
  });
});
