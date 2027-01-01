// @vitest-environment jsdom

import BusinessRegistrationPublishPage from "@aqui-suena/web/app/owner/register/publish/page";
import BusinessRegistrationPublishedPage from "@aqui-suena/web/app/owner/register/published/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

type PublishDraft = {
  classification: {
    category: string | null;
    subcategory: null;
    categoryOther: null;
    subcategoryOther: null;
  };
  details: { name: string; phone: string };
  plan?: { planId: string | null; billingPeriod: string };
  flyer: { ownsMedia: boolean };
  catalog: {
    products: unknown[];
    services: unknown[];
    workEntries: unknown[];
    workPhotos: { ownsMedia: boolean };
  };
};

function baseDraft(): PublishDraft {
  return {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: { name: "Casa Rosa", phone: "4871078749" },
    plan: { planId: "commerce", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [{}], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  };
}

const draftState = vi.hoisted(() => ({
  ready: true,
  draft: undefined as PublishDraft | undefined,
}));

const nav = vi.hoisted(() => ({
  publishGuard: null as string | null,
  publishedGuard: null as string | null,
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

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
  businessRegistrationPublishRouteGuard: () => nav.publishGuard,
  businessRegistrationPublishedRouteGuard: () => nav.publishedGuard,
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
    onSelectStep?: (tab: {
      id: string;
      target: string;
      enabled: boolean;
      current: boolean;
      completed: boolean;
    }) => void;
    onSubmit?: () => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "publish-screen",
        "data-variant": variant,
        "data-plan": planId ?? "",
        "data-tabs": tabs.map((tab) => tab.id).join(","),
      },
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onSelectStep?.({
              id: "publish",
              target: "/owner/register/publish",
              enabled: true,
              current: true,
              completed: false,
            }),
        },
        "select-tab",
      ),
      createElement("button", { type: "button", onClick: () => onSubmit?.() }, "submit-publish"),
    ),
  BusinessPublishedScreen: ({
    variant,
    onViewBusiness,
  }: {
    variant: string;
    onViewBusiness?: () => void;
  }) =>
    createElement(
      "div",
      { "data-testid": "published-screen", "data-variant": variant },
      createElement(
        "button",
        { type: "button", onClick: () => onViewBusiness?.() },
        "view-business",
      ),
    ),
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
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

function node(testID: string): Element | null {
  return container?.querySelector(`[data-testid="${testID}"]`) ?? null;
}

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();
  act(() => button?.click());
}

afterEach(() => {
  if (root !== null) {
    act(() => root?.unmount());
  }

  container?.remove();
  root = null;
  container = null;
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  draftState.ready = true;
  draftState.draft = baseDraft();
  nav.publishGuard = null;
  nav.publishedGuard = null;
});

describe("BusinessRegistrationPublishPage", () => {
  it("renders the publish step and navigates paid plans to payment", () => {
    renderComponent(createElement(BusinessRegistrationPublishPage));

    expect(node("publish-screen")?.getAttribute("data-plan")).toBe("commerce");
    expect(node("publish-screen")?.getAttribute("data-tabs")).toBe("publish");

    click("submit-publish");
    expect(router.push).toHaveBeenCalledWith("/owner/register/payment");

    click("select-tab");
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
  });

  it("sends community plans to the published confirmation", () => {
    draftState.draft = {
      ...baseDraft(),
      plan: { planId: "community", billingPeriod: "annual" },
    };
    renderComponent(createElement(BusinessRegistrationPublishPage));

    click("submit-publish");
    expect(router.push).toHaveBeenCalledWith("/owner/register/published");
  });

  it("renders without a plan selected", () => {
    draftState.draft = { ...baseDraft(), plan: undefined };
    renderComponent(createElement(BusinessRegistrationPublishPage));

    expect(node("publish-screen")?.getAttribute("data-plan")).toBe("");

    click("submit-publish");
    expect(router.push).toHaveBeenCalledWith("/owner/register/published");
  });

  it("redirects incomplete drafts and renders nothing until ready", () => {
    nav.publishGuard = "/owner/register/products";
    renderComponent(createElement(BusinessRegistrationPublishPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(node("publish-screen")).toBeNull();
  });

  it("renders nothing until the draft hook is ready or when no draft exists", () => {
    draftState.ready = false;
    renderComponent(createElement(BusinessRegistrationPublishPage));
    expect(node("publish-screen")).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();

    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;

    draftState.ready = true;
    draftState.draft = undefined;
    renderComponent(createElement(BusinessRegistrationPublishPage));
    expect(node("publish-screen")).toBeNull();
  });
});

describe("BusinessRegistrationPublishedPage", () => {
  it("renders the published confirmation and navigates to the owner home", () => {
    renderComponent(createElement(BusinessRegistrationPublishedPage));

    expect(node("published-screen")).not.toBeNull();
    click("view-business");
    expect(router.push).toHaveBeenCalledWith("/owner");
  });

  it("redirects when the published guard requires another step", () => {
    nav.publishedGuard = "/owner/register/payment";
    renderComponent(createElement(BusinessRegistrationPublishedPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/payment");
    expect(node("published-screen")).toBeNull();
  });

  it("renders nothing while the draft is loading", () => {
    draftState.ready = false;
    renderComponent(createElement(BusinessRegistrationPublishedPage));

    expect(node("published-screen")).toBeNull();
  });

  it("renders nothing when no draft exists", () => {
    draftState.draft = undefined;
    renderComponent(createElement(BusinessRegistrationPublishedPage));

    expect(node("published-screen")).toBeNull();
  });
});
