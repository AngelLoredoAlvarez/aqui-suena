// @vitest-environment jsdom

import RootLayout from "@aqui-suena/mobile/app/_layout";
import { useFonts } from "@expo-google-fonts/plus-jakarta-sans";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ui = vi.hoisted(() => ({
  detectNativeLocale: vi.fn((tag?: string) => (tag?.startsWith("es") ? "es" : "en")),
  loadPersistedLocaleAsync: vi.fn(async (): Promise<"es" | "en" | undefined> => undefined),
  savePersistedLocaleAsync: vi.fn(async (): Promise<void> => {}),
}));

const theme = vi.hoisted(() => ({
  loadPersistedThemeAsync: vi.fn(async (): Promise<"noche" | "brasa" | undefined> => undefined),
  savePersistedThemeAsync: vi.fn(async (): Promise<void> => {}),
}));

const auth = vi.hoisted(() => ({
  createMobileAuthSessionClient: vi.fn<() => { readonly id: string } | null>(() => null),
}));

vi.mock("@aqui-suena/mobile/lib/supabase-auth-client", () => ({
  createMobileAuthSessionClient: auth.createMobileAuthSessionClient,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  AuthSessionProvider: ({
    client,
    children,
  }: {
    client?: { readonly id?: string } | null;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "auth-provider", "data-client": client?.id ?? "none" },
      children,
    ),
}));

vi.mock("@aqui-suena/ui/state", () => ({
  loadPersistedThemeAsync: theme.loadPersistedThemeAsync,
  savePersistedThemeAsync: theme.savePersistedThemeAsync,
}));

vi.mock("tamagui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("tamagui")>()),
  useTheme: () => ({}),
}));

vi.mock("@aqui-suena/ui/menu", () => ({
  MenuDialog: () => null,
  useMenuAuthActions: () => ({
    authenticated: false,
    onCreateAccount: () => {},
    onLogin: () => {},
    onSignOut: () => {},
  }),
  useMenuController: () => ({ open: false, toggle: () => {}, close: () => {} }),
}));

vi.mock("@aqui-suena/ui", () => ({
  UiProvider: ({
    theme: scheme,
    onThemeChange,
    children,
  }: {
    theme?: string;
    onThemeChange?: (next: string) => void;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "ui-provider",
        "data-theme": scheme,
        onClick: () => onThemeChange?.("brasa"),
      },
      children,
    ),
  PlaybackProvider: ({ children }: { children?: unknown }) => children,
  LocaleProvider: ({
    locale,
    onChange,
    children,
  }: {
    locale?: string;
    onChange?: (next: string) => void;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "locale-provider",
        "data-locale": locale,
        onClick: () => onChange?.("en"),
      },
      children,
    ),
  detectNativeLocale: ui.detectNativeLocale,
  getDictionary: () => ({ playing: "Playing" }),
  loadPersistedLocaleAsync: ui.loadPersistedLocaleAsync,
  savePersistedLocaleAsync: ui.savePersistedLocaleAsync,
}));

afterEach(cleanup);

async function flushMacrotask(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  vi.mocked(useFonts as unknown as { mockReturnValue: (value: unknown) => void }).mockReturnValue([
    true,
    null,
  ]);
  ui.loadPersistedLocaleAsync.mockResolvedValue(undefined);
  theme.loadPersistedThemeAsync.mockResolvedValue(undefined);
  auth.createMobileAuthSessionClient.mockReset().mockReturnValue(null);
});

describe("RootLayout", () => {
  it("detects the native locale and restores the persisted choice", () => {
    render(<RootLayout />);

    expect(ui.detectNativeLocale).toHaveBeenCalledWith("es-MX");
    expect(screen.getByTestId("stack")).toBeTruthy();
    expect(ui.loadPersistedLocaleAsync).toHaveBeenCalled();
  });

  it("defers creating the auth client past the first render", async () => {
    auth.createMobileAuthSessionClient.mockReturnValueOnce({ id: "native-client" });

    render(<RootLayout />);

    expect(auth.createMobileAuthSessionClient).not.toHaveBeenCalled();

    await flushMacrotask();

    expect(auth.createMobileAuthSessionClient).toHaveBeenCalled();
  });

  it("wraps the app in the auth session provider with the native client", async () => {
    auth.createMobileAuthSessionClient.mockReturnValueOnce({ id: "native-client" });

    render(<RootLayout />);
    await flushMacrotask();

    expect(screen.getByTestId("auth-provider").dataset.client).toBe("native-client");
    expect(screen.getByTestId("stack")).toBeTruthy();
  });

  it("renders nothing while the fonts are loading", () => {
    vi.mocked(useFonts as unknown as { mockReturnValue: (value: unknown) => void }).mockReturnValue(
      [false, null],
    );

    const { container } = render(<RootLayout />);

    expect(container.firstChild).toBeNull();
  });

  it("keeps the detected locale when restoring storage fails", async () => {
    ui.loadPersistedLocaleAsync.mockRejectedValueOnce(new Error("denied"));

    render(<RootLayout />);
    await act(async () => {});

    expect(screen.getByTestId("locale-provider").dataset.locale).toBe("es");
  });

  it("restores the persisted locale", async () => {
    ui.loadPersistedLocaleAsync.mockResolvedValueOnce("en");

    render(<RootLayout />);
    await act(async () => {});

    expect(screen.getByTestId("locale-provider").dataset.locale).toBe("en");
  });

  it("persists a manual locale change", () => {
    render(<RootLayout />);

    fireEvent.click(screen.getByTestId("locale-provider"));

    expect(ui.savePersistedLocaleAsync).toHaveBeenCalledWith(expect.anything(), "en");
  });

  it("restores the persisted theme", async () => {
    theme.loadPersistedThemeAsync.mockResolvedValueOnce("brasa");

    render(<RootLayout />);
    await act(async () => {});

    expect(screen.getByTestId("ui-provider").dataset.theme).toBe("brasa");
  });

  it("persists a manual theme change", () => {
    render(<RootLayout />);

    fireEvent.click(screen.getByTestId("ui-provider"));

    expect(theme.savePersistedThemeAsync).toHaveBeenCalledWith(expect.anything(), "brasa");
  });
});
