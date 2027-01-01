// @vitest-environment jsdom

import BusinessRegistrationSpotPage from "@aqui-suena/web/app/owner/register/spot/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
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

const nav = vi.hoisted(() => ({
  guard: null as string | null,
  kind: "products" as "products" | "services" | "professional-services" | null,
  spotTab: true,
}));

const media = vi.hoisted(() => ({
  pickSpotAudio: vi.fn(async (_input: HTMLInputElement | null) => null),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draftState,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => status,
}));

vi.mock("@aqui-suena/web/app/spot-media", () => media);

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  businessRegistrationCatalogKind: () => nav.kind,
  businessRegistrationCatalogRootPath: () => "/owner/register/products",
  businessRegistrationCatalogRouteGuard: () => nav.guard,
  businessRegistrationResumePath: () => "/owner/register/flyer",
  useBusinessRegistrationSpotTab: () => nav.spotTab,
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
    pickAudio,
  }: {
    variant: string;
    tabs: readonly { id: string; target: string }[];
    onSelectStep?: (tab: {
      id: string;
      target: string;
      enabled: boolean;
      current: boolean;
      completed: boolean;
    }) => void;
    pickAudio?: () => Promise<unknown>;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "spot-registration-screen",
        "data-variant": variant,
        "data-tabs": tabs.map((tab) => tab.id).join(","),
      },
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onSelectStep?.({
              id: "catalog",
              target: "/owner/register/products",
              enabled: true,
              current: false,
              completed: false,
            }),
        },
        "select-tab",
      ),
      createElement("button", { type: "button", onClick: () => void pickAudio?.() }, "pick-audio"),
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
  };
  status.data = { enabled: true, eligible: true };
  status.isError = false;
  status.isPending = false;
  nav.guard = null;
  nav.kind = "products";
  nav.spotTab = true;
  media.pickSpotAudio.mockClear();
});

describe("BusinessRegistrationSpotPage", () => {
  it("renders the spot step inside the registration tabs and navigates", () => {
    renderComponent(createElement(BusinessRegistrationSpotPage));

    const screenNode = node("spot-registration-screen");

    expect(screenNode?.getAttribute("data-variant")).toBe("web");
    expect(screenNode?.getAttribute("data-tabs")).toBe("catalog,spot");

    click("select-tab");
    expect(router.push).toHaveBeenCalledWith("/owner/register/products");
  });

  it("picks spot audio through the hidden file input", async () => {
    renderComponent(createElement(BusinessRegistrationSpotPage));

    click("pick-audio");

    expect(media.pickSpotAudio).toHaveBeenCalledTimes(1);
    expect(media.pickSpotAudio.mock.calls[0]?.[0]).toBeInstanceOf(HTMLInputElement);
    await expect(media.pickSpotAudio.mock.results[0]?.value).resolves.toBeNull();
  });

  it("redirects incomplete registrations through the catalog guard", () => {
    nav.guard = "/owner/register/flyer";
    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/flyer");
    expect(node("spot-registration-screen")).toBeNull();
  });

  it("redirects to the catalog root when the spots flag is off or status fails", () => {
    status.data = { enabled: false, eligible: true };
    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(node("spot-registration-screen")).toBeNull();
  });

  it("fails closed to the catalog root when the status request errors", () => {
    status.data = undefined;
    status.isError = true;
    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(node("spot-registration-screen")).toBeNull();
  });

  it("falls back to the resume path when the plan has no catalog kind and spots are off", () => {
    status.data = { enabled: false, eligible: true };
    nav.kind = null;
    nav.spotTab = false;

    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register/flyer");
    expect(node("spot-registration-screen")).toBeNull();
  });

  it("enables the tab from the status when the registration flag is off", () => {
    nav.spotTab = false;

    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(node("spot-registration-screen")).not.toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("renders nothing until the draft hook is ready or when no draft exists", () => {
    draftState.ready = false;

    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(node("spot-registration-screen")).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();

    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;

    draftState.ready = true;
    draftState.draft = undefined;
    renderComponent(createElement(BusinessRegistrationSpotPage));

    expect(node("spot-registration-screen")).toBeNull();
  });
});
