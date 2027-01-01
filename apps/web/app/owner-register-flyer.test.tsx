// @vitest-environment jsdom

import BusinessRegistrationFlyerPage from "@aqui-suena/web/app/owner/register/flyer/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const media = vi.hoisted(() => ({
  pickBusinessImage: vi.fn(async (_input: HTMLInputElement | null) => ({
    uri: "data:image/webp;base64,FLYER",
    mimeType: "image/webp",
  })),
}));

const draft = vi.hoisted(() => ({
  ready: true,
  hasDraft: true,
  draft: {
    classification: {
      category: "food" as const,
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
      planId: "commerce" as "community" | "commerce" | "trades" | null,
      billingPeriod: "annual" as const,
    },
    flyer: {
      ownsMedia: false,
    },
  },
  updateFlyer: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
}));

vi.mock("@aqui-suena/web/app/business-media", () => media);

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => ({
    ready: draft.ready,
    draft: draft.hasDraft ? draft.draft : undefined,
    updateFlyer: draft.updateFlyer,
  }),
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessFlyerScreen: ({
    variant,
    initialOwnsMedia,
    onPickFlyer,
    onDraftChange,
    onSubmit,
    tabs,
    onSelectStep,
  }: {
    variant: string;
    initialOwnsMedia?: boolean;
    onPickFlyer?: (input?: unknown) => Promise<unknown>;
    onDraftChange?: (value: { ownsMedia: boolean }) => void;
    onSubmit?: (value: { flyer: { uri: string; mimeType: string }; ownsMedia: boolean }) => void;
    tabs?: readonly { id: string; target: string; enabled: boolean }[];
    onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "flyer-screen",
        "data-variant": variant,
        "data-initial-owns-media": String(Boolean(initialOwnsMedia)),
      },
      createElement(
        "button",
        { type: "button", onClick: () => void onPickFlyer?.(undefined) },
        "pick-flyer",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onDraftChange?.({ ownsMedia: true }) },
        "draft-flyer",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onSubmit?.({
              flyer: { uri: "data:image/webp;base64,FLYER", mimeType: "image/webp" },
              ownsMedia: true,
            }),
        },
        "submit-flyer",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => {
            const flyerTab = tabs?.find((tab) => tab.id === "flyer");

            if (flyerTab !== undefined) {
              onSelectStep?.(flyerTab);
            }
          },
        },
        "select-flyer-tab",
      ),
    ),
  businessRegistrationRoutes: {
    publish: "/owner/register/publish",
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
    planCompare: "/owner/register/plan/compare",
    flyer: "/owner/register/flyer",
  },
  businessRegistrationCatalogKind: ({
    classification,
    plan,
  }: {
    classification: { category: string | null };
    plan?: { planId: string | null };
  }) => {
    if (plan?.planId === "commerce") {
      return "products";
    }

    if (plan?.planId === "trades") {
      return classification.category === "professional" ? "professional-services" : "services";
    }

    return null;
  },
  businessRegistrationCatalogRootPath: (kind: string) =>
    kind === "products" ? "/owner/register/products" : "/owner/register/services",
  businessRegistrationPlanAvailable: () => true,
  businessRegistrationPlanComplete: (plan?: { planId: string | null }) => Boolean(plan?.planId),
  businessRegistrationResumePath: (
    _classification: unknown,
    _details?: unknown,
    plan?: { planId: string | null },
  ) => (plan?.planId ? "/owner/register/flyer" : "/owner/register/plan"),
  useBusinessRegistrationSpotTab: () => false,
  businessRegistrationStepTabs: () => [
    {
      id: "flyer",
      target: "/owner/register/flyer",
      enabled: true,
      current: true,
      completed: false,
    },
  ],
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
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

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  media.pickBusinessImage.mockClear();
  draft.ready = true;
  draft.hasDraft = true;
  draft.draft.plan.planId = "commerce";
  draft.updateFlyer.mockClear();
});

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

describe("BusinessRegistrationFlyerPage", () => {
  it("renders the flyer screen, wires the file picker and persists changes and submissions", async () => {
    renderComponent(createElement(BusinessRegistrationFlyerPage));

    const screenNode = container?.querySelector('[data-testid="flyer-screen"]');

    expect(screenNode?.getAttribute("data-variant")).toBe("web");
    expect(screenNode?.getAttribute("data-initial-owns-media")).toBe("false");

    click("pick-flyer");

    expect(media.pickBusinessImage).toHaveBeenCalledTimes(1);

    const input = media.pickBusinessImage.mock.calls[0]?.[0];
    expect(input).toBeInstanceOf(HTMLInputElement);

    if (input instanceof HTMLInputElement) {
      expect(input.getAttribute("type")).toBe("file");
      expect(input.getAttribute("accept")).toBe("image/jpeg,image/png,image/webp");
    }

    click("draft-flyer");
    click("submit-flyer");

    expect(draft.updateFlyer).toHaveBeenNthCalledWith(1, { ownsMedia: true });
    expect(draft.updateFlyer).toHaveBeenNthCalledWith(2, { ownsMedia: true });
    expect(router.push).toHaveBeenCalledWith("/owner/register/products");

    click("select-flyer-tab");

    expect(router.push).toHaveBeenCalledWith("/owner/register/flyer");
  });

  it("navigates to publish after saving the flyer for Community", () => {
    draft.draft.plan.planId = "community";
    renderComponent(createElement(BusinessRegistrationFlyerPage));

    click("submit-flyer");

    expect(draft.updateFlyer).toHaveBeenCalledWith({ ownsMedia: true });
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("redirects to the first incomplete form when no plan is selected", async () => {
    draft.draft.plan.planId = null;

    renderComponent(createElement(BusinessRegistrationFlyerPage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(container?.querySelector('[data-testid="flyer-screen"]')).toBeNull();
  });

  it("redirects to the plan step when no draft exists", async () => {
    draft.hasDraft = false;

    renderComponent(createElement(BusinessRegistrationFlyerPage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(container?.querySelector('[data-testid="flyer-screen"]')).toBeNull();
  });
});
