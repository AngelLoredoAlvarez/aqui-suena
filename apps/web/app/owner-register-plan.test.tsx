// @vitest-environment jsdom

import BusinessRegistrationPlanComparePage from "@aqui-suena/web/app/owner/register/plan/compare/page";
import BusinessRegistrationPlanPage from "@aqui-suena/web/app/owner/register/plan/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const draft = vi.hoisted(() => ({
  ready: true,
  draft: undefined as
    | {
        classification: {
          category: "food" | null;
          subcategory: null;
          categoryOther: null;
          subcategoryOther: null;
        };
        details: {
          name: string;
          phone: string;
          whatsapp: string;
          address: string;
          phoneCountry: string;
          whatsappCountry: string;
          weeklyHours: never[];
          specialHours: never[];
          delivery: false;
          deliveryPricing: "free";
          deliveryConditions: never[];
          deliveryConditionOther: string;
          ownsMedia: boolean;
        };
        plan: { planId: "trades" | null; billingPeriod: "monthly" | "annual" };
      }
    | undefined,
  updateClassification: vi.fn(),
  updateDetails: vi.fn(),
  updatePlan: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
}));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draft,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessComparePlansScreen: ({ variant }: { variant: string }) =>
    createElement("div", { "data-testid": "compare-screen", "data-variant": variant }),
  BusinessPlanScreen: ({
    variant,
    category,
    initialBillingPeriod,
    tabs,
    onSelectStep,
    onBillingPeriodChange,
    onSubmit,
    onCompare,
  }: {
    variant: string;
    category?: string | null;
    initialBillingPeriod?: string;
    tabs?: readonly { id: string; target: string; enabled: boolean }[];
    onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    onBillingPeriodChange?: (period: "monthly") => void;
    onSubmit?: (selection: { planId: "trades"; billingPeriod: "monthly" }) => void;
    onCompare?: () => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "plan-screen",
        "data-variant": variant,
        "data-category": category ?? "",
        "data-initial-billing-period": initialBillingPeriod ?? "",
      },
      createElement(
        "button",
        { type: "button", onClick: () => onBillingPeriodChange?.("monthly") },
        "change-billing",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => onSubmit?.({ planId: "trades", billingPeriod: "monthly" }),
        },
        "submit-plan",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => onCompare?.(),
        },
        "open-compare",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => {
            const tab = tabs?.[0];

            if (tab !== undefined) {
              onSelectStep?.(tab);
            }
          },
        },
        "select-tab",
      ),
    ),
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  businessRegistrationRoutes: {
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
    planCompare: "/owner/register/plan/compare",
    flyer: "/owner/register/flyer",
  },
  businessRegistrationClassificationComplete: (classification: { category: string | null }) =>
    classification.category !== null,
  businessRegistrationDetailsComplete: (details?: { name: string; phone: string }) =>
    Boolean(details?.name && details?.phone),
  businessRegistrationPlanAvailable: (
    classification: { category: string | null },
    details?: { name: string; phone: string },
  ) => classification.category !== null && Boolean(details?.name && details?.phone),
  businessRegistrationResumePath: (
    classification: { category: string | null },
    details?: { name: string; phone: string },
  ) => {
    if (details?.name && details?.phone) {
      return "/owner/register/plan";
    }

    return classification.category !== null ? "/owner/register/details" : "/owner/register";
  },
  useBusinessRegistrationSpotTab: () => false,
  businessRegistrationStepTabs: () => [
    {
      id: "details",
      target: "/owner/register/details?category=food",
      enabled: true,
      current: false,
      completed: true,
    },
  ],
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

function completeDraft(overrides?: { details?: { name: string; phone: string } }) {
  return {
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
      weeklyHours: [] as never[],
      specialHours: [] as never[],
      delivery: false as const,
      deliveryPricing: "free" as const,
      deliveryConditions: [] as never[],
      deliveryConditionOther: "",
      ownsMedia: true,
      ...overrides?.details,
    },
    plan: { planId: null, billingPeriod: "annual" as const },
  };
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  draft.ready = true;
  draft.draft = completeDraft();
  draft.updateClassification.mockClear();
  draft.updateDetails.mockClear();
  draft.updatePlan.mockClear();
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

describe("BusinessRegistrationPlanPage", () => {
  it("renders the plan screen with the saved selection and persists changes", () => {
    draft.draft = {
      ...completeDraft(),
      plan: { planId: "trades", billingPeriod: "monthly" },
    };

    renderComponent(createElement(BusinessRegistrationPlanPage));

    const screenNode = container?.querySelector('[data-testid="plan-screen"]');

    expect(screenNode?.getAttribute("data-variant")).toBe("web");
    expect(screenNode?.getAttribute("data-category")).toBe("food");
    expect(screenNode?.getAttribute("data-initial-billing-period")).toBe("monthly");

    click("change-billing");
    click("submit-plan");
    click("open-compare");
    click("select-tab");

    expect(draft.updatePlan).toHaveBeenNthCalledWith(1, { billingPeriod: "monthly" });
    expect(draft.updatePlan).toHaveBeenNthCalledWith(2, {
      planId: "trades",
      billingPeriod: "monthly",
    });
    expect(router.push).toHaveBeenCalledWith("/owner/register/flyer");
    expect(router.push).toHaveBeenCalledWith("/owner/register/plan/compare");
    expect(router.push).toHaveBeenCalledWith("/owner/register/details?category=food");
  });

  it("redirects to the first incomplete form when the details are incomplete", async () => {
    draft.draft = completeDraft({ details: { name: "Casa Rosa", phone: "" } });

    renderComponent(createElement(BusinessRegistrationPlanPage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/details"));
    expect(container?.querySelector('[data-testid="plan-screen"]')).toBeNull();
  });

  it("redirects to the category step when classification and details are missing", async () => {
    const base = completeDraft();
    draft.draft = {
      ...base,
      classification: {
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: { ...base.details, name: "", phone: "" },
    };

    renderComponent(createElement(BusinessRegistrationPlanPage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register"));
  });

  it("redirects to the category step when no draft exists", async () => {
    draft.draft = undefined;

    renderComponent(createElement(BusinessRegistrationPlanPage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register"));
    expect(container?.querySelector('[data-testid="plan-screen"]')).toBeNull();
  });
});

describe("BusinessRegistrationPlanComparePage", () => {
  it("renders the comparison table screen with the current variant", () => {
    renderComponent(createElement(BusinessRegistrationPlanComparePage));

    const screenNode = container?.querySelector('[data-testid="compare-screen"]');

    expect(screenNode?.getAttribute("data-variant")).toBe("web");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("redirects to the first incomplete step when details are incomplete", async () => {
    draft.draft = completeDraft({ details: { name: "Casa Rosa", phone: "" } });

    renderComponent(createElement(BusinessRegistrationPlanComparePage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/details"));
    expect(container?.querySelector('[data-testid="compare-screen"]')).toBeNull();
  });

  it("redirects to the category step when no draft exists", async () => {
    draft.draft = undefined;

    renderComponent(createElement(BusinessRegistrationPlanComparePage));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register"));
    expect(container?.querySelector('[data-testid="compare-screen"]')).toBeNull();
  });
});
