// @vitest-environment jsdom

import BusinessRegistrationPublishedRoute from "@aqui-suena/mobile/app/owner/register/published";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const nav = vi.hoisted(() => ({ guard: null as string | null }));

const draftState = vi.hoisted(() => ({
  ready: true,
  draft: {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: { name: "Casa Rosa" },
    plan: { planId: "community", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  } as unknown,
}));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draftState,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  businessRegistrationPublishedRouteGuard: () => nav.guard,
  BusinessPublishedScreen: ({
    variant,
    onViewBusiness,
  }: {
    variant: string;
    onViewBusiness?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "published-screen", "data-variant": variant },
      React.createElement(
        "button",
        { type: "button", onClick: () => onViewBusiness?.() },
        "view-business",
      ),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  nav.guard = null;
  draftState.ready = true;
  draftState.draft = {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: { name: "Casa Rosa" },
    plan: { planId: "community", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  };
});

describe("BusinessRegistrationPublishedRoute", () => {
  it("renders the published screen and returns to the owner home", () => {
    render(<BusinessRegistrationPublishedRoute />);

    expect(screen.getByTestId("published-screen").getAttribute("data-variant")).toBe("mobile");
    fireEvent.click(screen.getByText("view-business"));
    expect(router.push).toHaveBeenCalledWith("/owner");
  });

  it("redirects when the guard requires another step", () => {
    nav.guard = "/owner/register/payment";
    render(<BusinessRegistrationPublishedRoute />);

    expect(router.replace).toHaveBeenCalledWith("/owner/register/payment");
    expect(screen.queryByTestId("published-screen")).toBeNull();
  });

  it("renders nothing while loading or without a draft", () => {
    draftState.ready = false;
    render(<BusinessRegistrationPublishedRoute />);
    expect(screen.queryByTestId("published-screen")).toBeNull();
    cleanup();

    draftState.ready = true;
    draftState.draft = undefined;
    render(<BusinessRegistrationPublishedRoute />);
    expect(screen.queryByTestId("published-screen")).toBeNull();
  });
});
