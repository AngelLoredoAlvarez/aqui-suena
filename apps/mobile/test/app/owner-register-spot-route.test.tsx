// @vitest-environment jsdom

import BusinessRegistrationSpotRoute from "@aqui-suena/mobile/app/owner/register/spot";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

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
  } as unknown,
}));

const status = vi.hoisted(() => ({
  data: undefined as { enabled: boolean; eligible: boolean } | undefined,
  isError: false,
  isPending: false,
}));

const nav = vi.hoisted(() => ({ guard: null as string | null }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/mobile/lib/spot-media", () => ({
  pickSpotAudio: vi.fn(async () => null),
}));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draftState,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => status,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  businessRegistrationCatalogKind: () => "products",
  businessRegistrationCatalogRootPath: () => "/owner/register/products",
  businessRegistrationCatalogRouteGuard: () => nav.guard,
  businessRegistrationResumePath: () => "/owner/register/flyer",
  useBusinessRegistrationSpotTab: () => true,
  businessRegistrationStepTabs: ({ activeStep }: { activeStep: string }) => [
    {
      id: "catalog",
      target: "/owner/register/products",
      enabled: true,
      current: false,
      completed: false,
    },
    {
      id: "spot",
      target: "/owner/register/spot",
      enabled: true,
      current: activeStep === "spot",
      completed: false,
    },
  ],
  BusinessSpotScreen: ({
    variant,
    tabs,
    onSelectStep,
  }: {
    variant: string;
    tabs: readonly { id: string }[];
    onSelectStep?: (tab: { id: string; target: string }) => void;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "spot-registration-screen",
        "data-variant": variant,
        "data-tabs": tabs.map((tab) => tab.id).join(","),
      },
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onSelectStep?.({
              id: "catalog",
              target: "/owner/register/products",
            }),
        },
        "select-tab",
      ),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  draftState.ready = true;
  status.data = { enabled: true, eligible: true };
  status.isError = false;
  status.isPending = false;
  nav.guard = null;
});

describe("BusinessRegistrationSpotRoute", () => {
  it("renders the spot step on mobile with the registration tabs", () => {
    render(<BusinessRegistrationSpotRoute />);

    const screenNode = screen.queryByTestId("spot-registration-screen");

    expect(screenNode?.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode?.getAttribute("data-tabs")).toBe("catalog,spot");
  });

  it("redirects to the catalog root when the flag is off", () => {
    status.data = { enabled: false, eligible: true };
    render(<BusinessRegistrationSpotRoute />);

    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(screen.queryByTestId("spot-registration-screen")).toBeNull();
  });

  it("renders nothing while the draft is loading", () => {
    draftState.ready = false;
    render(<BusinessRegistrationSpotRoute />);

    expect(screen.queryByTestId("spot-registration-screen")).toBeNull();
  });

  it("navigates through the registration step tabs", () => {
    render(<BusinessRegistrationSpotRoute />);

    fireEvent.click(screen.getByText("select-tab"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/products");
  });

  it("redirects through the catalog guard when prerequisites are incomplete", () => {
    nav.guard = "/owner/register/plan";
    render(<BusinessRegistrationSpotRoute />);

    expect(router.replace).toHaveBeenCalledWith("/owner/register/plan");
    expect(screen.queryByTestId("spot-registration-screen")).toBeNull();
  });
});
