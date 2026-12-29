// @vitest-environment jsdom

import OwnerHomePage from "@aqui-suena/web/app/owner/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const session = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "unauthenticated",
  signOut: vi.fn(async () => {}),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/ui/owner/owner-home-screen", () => ({
  OwnerHomeScreen: ({
    variant,
    sessionStatus,
    onRequireLogin,
    onRegisterBusiness,
    onSignOut,
  }: {
    variant: string;
    sessionStatus: string;
    onRequireLogin: () => void;
    onRegisterBusiness: () => void;
    onSignOut: () => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "owner-home-screen",
        "data-variant": variant,
        "data-session": sessionStatus,
      },
      createElement("button", { type: "button", onClick: onRequireLogin }, "require-login"),
      createElement("button", { type: "button", onClick: onRegisterBusiness }, "register"),
      createElement("button", { type: "button", onClick: onSignOut }, "sign-out"),
    ),
}));

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderComponent(element: ReactElement): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });
}

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();

  act(() => {
    button?.click();
  });
}

afterEach(() => {
  if (root !== null) {
    act(() => {
      root?.unmount();
    });
  }

  container?.remove();
  root = null;
  container = null;
  delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  session.status = "authenticated";
  session.signOut.mockReset().mockResolvedValue(undefined);
});

describe("OwnerHomePage", () => {
  it("passes the session state and variant to the shared owner screen", () => {
    renderComponent(createElement(OwnerHomePage));

    const screenNode = container?.querySelector('[data-testid="owner-home-screen"]');

    expect(screenNode?.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode?.getAttribute("data-session")).toBe("authenticated");
    expect(container?.querySelector('[data-testid="auth-page-shell"]')).not.toBeNull();
  });

  it("sends unauthenticated sessions to login", () => {
    renderComponent(createElement(OwnerHomePage));

    click("require-login");

    expect(router.replace).toHaveBeenCalledWith("/login");
  });

  it("opens business registration", () => {
    renderComponent(createElement(OwnerHomePage));

    click("register");

    expect(router.push).toHaveBeenCalledWith("/owner/register");
  });

  it("signs out and returns to the landing", async () => {
    renderComponent(createElement(OwnerHomePage));

    click("sign-out");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(session.signOut).toHaveBeenCalledOnce();
  });
});
