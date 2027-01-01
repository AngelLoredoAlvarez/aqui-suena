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

const api = vi.hoisted(() => ({
  fetchBusinessDraft: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/api/client/business-draft", () => api);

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
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  session.status = "authenticated";
  session.signOut.mockReset().mockResolvedValue(undefined);
  api.fetchBusinessDraft.mockReset().mockResolvedValue(null);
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

  it("opens business registration when there is no draft", async () => {
    renderComponent(createElement(OwnerHomePage));

    click("register");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register"));
  });

  it("resumes the saved server draft at the deepest valid step", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "",
        whatsapp: "",
        address: "",
        phoneCountry: "MX",
        whatsappCountry: "MX",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free" as const,
        deliveryConditions: [],
        deliveryConditionOther: "",
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });
    renderComponent(createElement(OwnerHomePage));

    click("register");

    await vi.waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/owner/register/details?category=trades&subcategory=electrician",
      ),
    );
  });

  it("resumes at the plan step when classification and details are complete", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "4871078749",
        whatsapp: "",
        address: "Calle Hidalgo 214",
        phoneCountry: "MX",
        whatsappCountry: "MX",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free" as const,
        deliveryConditions: [],
        deliveryConditionOther: "",
        ownsMedia: true,
      },
      plan: {
        planId: null,
        billingPeriod: "annual" as const,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });
    renderComponent(createElement(OwnerHomePage));

    click("register");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register/plan"));
  });

  it("resumes at the flyer step when classification, details and plan are complete", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "4871078749",
        whatsapp: "",
        address: "Calle Hidalgo 214",
        phoneCountry: "MX",
        whatsappCountry: "MX",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free" as const,
        deliveryConditions: [],
        deliveryConditionOther: "",
        ownsMedia: true,
      },
      plan: {
        planId: "commerce",
        billingPeriod: "annual" as const,
      },
      flyer: {
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });
    renderComponent(createElement(OwnerHomePage));

    click("register");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register/flyer"));
  });

  it("falls back to the category step when the draft cannot be read", async () => {
    api.fetchBusinessDraft.mockRejectedValueOnce(new Error("network"));
    renderComponent(createElement(OwnerHomePage));

    click("register");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register"));
  });

  it("signs out and returns to the landing", async () => {
    renderComponent(createElement(OwnerHomePage));

    click("sign-out");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(session.signOut).toHaveBeenCalledOnce();
  });

  it("returns to the landing even when sign-out fails", async () => {
    session.signOut.mockRejectedValueOnce(new Error("network"));
    renderComponent(createElement(OwnerHomePage));

    click("sign-out");

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });
});
