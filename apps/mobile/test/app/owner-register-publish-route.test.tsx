// @vitest-environment jsdom

import BusinessRegistrationPublishRoute from "@aqui-suena/mobile/app/owner/register/publish";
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
    plan: { planId: "commerce", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [{}], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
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
  businessPublishRequiresPayment: (planId: string | null) =>
    planId === "trades" || planId === "commerce",
  businessRegistrationRoutes: {
    publish: "/owner/register/publish",
    payment: "/owner/register/payment",
    published: "/owner/register/published",
  },
  businessRegistrationPublishRouteGuard: () => nav.guard,
  businessRegistrationStepTabs: ({ activeStep }: { activeStep: string }) => [
    {
      id: "publish",
      target: "/owner/register/publish",
      enabled: true,
      current: activeStep === "publish",
      completed: false,
    },
  ],
  useBusinessRegistrationSpotTab: () => true,
  BusinessPublishScreen: ({
    variant,
    planId,
    tabs,
    onSelectStep,
    onSubmit,
  }: {
    variant: string;
    planId: string | null;
    tabs: readonly { id: string; target: string }[];
    onSelectStep?: (tab: { id: string; target: string }) => void;
    onSubmit?: () => void;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "publish-screen",
        "data-variant": variant,
        "data-plan": planId ?? "",
        "data-tabs": tabs.map((tab) => tab.id).join(","),
      },
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onSelectStep?.({ id: "publish", target: "/owner/register/publish" }),
        },
        "select-tab",
      ),
      React.createElement("button", { type: "button", onClick: () => onSubmit?.() }, "submit"),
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
    plan: { planId: "commerce", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [{}], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  };
});

describe("BusinessRegistrationPublishRoute", () => {
  it("renders the publish step and sends paid plans to payment", () => {
    render(<BusinessRegistrationPublishRoute />);

    const node = screen.getByTestId("publish-screen");

    expect(node.getAttribute("data-variant")).toBe("mobile");
    expect(node.getAttribute("data-plan")).toBe("commerce");
    expect(node.getAttribute("data-tabs")).toBe("publish");

    fireEvent.click(screen.getByText("select-tab"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");

    fireEvent.click(screen.getByText("submit"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/payment");
  });

  it("sends community plans to the published confirmation", () => {
    (draftState.draft as { plan: { planId: string | null } }).plan.planId = "community";
    render(<BusinessRegistrationPublishRoute />);

    fireEvent.click(screen.getByText("submit"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/published");
  });

  it("redirects guarded drafts once and hides the screen", () => {
    nav.guard = "/owner/register/products";

    const view = render(<BusinessRegistrationPublishRoute />);

    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(screen.queryByTestId("publish-screen")).toBeNull();

    nav.guard = "/owner/register/flyer";
    view.rerender(<BusinessRegistrationPublishRoute />);
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("passes a null plan when the draft has no plan", () => {
    (draftState.draft as { plan?: unknown }).plan = undefined;
    render(<BusinessRegistrationPublishRoute />);

    expect(screen.getByTestId("publish-screen").getAttribute("data-plan")).toBe("");
  });

  it("renders nothing while loading or without a draft", () => {
    draftState.ready = false;
    render(<BusinessRegistrationPublishRoute />);
    expect(screen.queryByTestId("publish-screen")).toBeNull();
    cleanup();

    draftState.ready = true;
    draftState.draft = undefined;
    render(<BusinessRegistrationPublishRoute />);
    expect(screen.queryByTestId("publish-screen")).toBeNull();
  });
});
