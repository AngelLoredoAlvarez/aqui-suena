// @vitest-environment jsdom

import OwnerHomeRoute from "@aqui-suena/mobile/app/owner/index";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const session = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "unauthenticated",
  signOut: vi.fn(async () => {}),
}));

const api = vi.hoisted(() => ({
  fetchBusinessDraft: vi.fn(),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/api/client/business-draft", () => api);

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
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
    React.createElement(
      "div",
      {
        "data-testid": "owner-home-screen",
        "data-variant": variant,
        "data-session": sessionStatus,
      },
      React.createElement("button", { type: "button", onClick: onRequireLogin }, "require-login"),
      React.createElement("button", { type: "button", onClick: onRegisterBusiness }, "register"),
      React.createElement("button", { type: "button", onClick: onSignOut }, "sign-out"),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  session.status = "authenticated";
  session.signOut.mockReset().mockResolvedValue(undefined);
  api.fetchBusinessDraft.mockReset().mockResolvedValue(null);
});

describe("OwnerHomeRoute", () => {
  it("passes the session state and variant to the shared owner screen", () => {
    render(<OwnerHomeRoute />);

    const screenNode = screen.getByTestId("owner-home-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode.getAttribute("data-session")).toBe("authenticated");
    expect(screen.getByTestId("auth-route-shell")).toBeTruthy();
  });

  it("sends unauthenticated sessions to login", () => {
    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("require-login"));

    expect(router.replace).toHaveBeenCalledWith("/login");
  });

  it("opens business registration when there is no draft", async () => {
    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("register"));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register"));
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

    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("register"));

    await waitFor(() =>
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

    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("register"));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register/plan"));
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

    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("register"));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register/flyer"));
  });

  it("falls back to the category step when the draft cannot be read", async () => {
    api.fetchBusinessDraft.mockRejectedValueOnce(new Error("network"));

    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("register"));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/register"));
  });

  it("signs out and returns to the landing", async () => {
    render(<OwnerHomeRoute />);

    fireEvent.click(screen.getByText("sign-out"));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(session.signOut).toHaveBeenCalledOnce();
  });
});
