// @vitest-environment jsdom

import BusinessRegistrationDetailsRoute from "@aqui-suena/mobile/app/owner/register/details";
import BusinessRegistrationFlyerRoute from "@aqui-suena/mobile/app/owner/register/flyer";
import BusinessRegistrationCategoryRoute from "@aqui-suena/mobile/app/owner/register/index";
import BusinessRegistrationPlanCompareRoute from "@aqui-suena/mobile/app/owner/register/plan/compare";
import BusinessRegistrationPlanRoute from "@aqui-suena/mobile/app/owner/register/plan/index";
import BusinessRegistrationSubcategoryRoute from "@aqui-suena/mobile/app/owner/register/subcategory";
import { resetBusinessRegistrationDraftCacheForTests } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }));
const params = vi.hoisted(() => ({ current: {} as Record<string, string> }));

const api = vi.hoisted(() => ({
  fetchBusinessDraft: vi.fn(),
  saveBusinessDraft: vi.fn(),
}));

const media = vi.hoisted(() => ({
  pickBusinessMedia: vi.fn(async () => null),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => params.current,
}));

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => ({ status: "authenticated" }),
}));

vi.mock("@aqui-suena/api/client/business-draft", () => api);

vi.mock("@aqui-suena/mobile/lib/business-media", () => media);

vi.mock("@aqui-suena/ui/business-registration", () => {
  const routes = {
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
    planCompare: "/owner/register/plan/compare",
    flyer: "/owner/register/flyer",
  };

  type MockClassification = {
    category: string | null;
    subcategory: string | null;
    categoryOther?: string | null;
    subcategoryOther?: string | null;
  };

  type MockDetails = {
    name?: string;
    phone?: string;
    address?: string;
    ownsMedia?: boolean;
  };

  const detailsComplete = (details?: MockDetails) =>
    Boolean(
      details?.name?.trim() &&
        details?.phone?.trim() &&
        details?.address?.trim() &&
        details?.ownsMedia,
    );

  const emptyClassification: MockClassification = {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  };

  const classificationComplete = (classification: MockClassification) => {
    if (classification.category === null || classification.category === "other") return false;

    if (classification.category === "trades" || classification.category === "professional") {
      if (classification.subcategory === null) return false;

      if (
        classification.subcategory === "other-trade" ||
        classification.subcategory === "other-professional"
      ) {
        return false;
      }
    }

    return true;
  };

  const detailsPath = (selection: Record<string, unknown>) =>
    `/owner/register/details?${new URLSearchParams(
      Object.entries(selection)
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([key, value]) => [key, String(value)]),
    ).toString()}`;

  const stepTabs = ({
    classification,
    details,
    plan,
    activeStep,
  }: {
    classification: MockClassification;
    details?: MockDetails;
    plan?: { planId: string | null };
    activeStep: string;
  }) => {
    const complete = classificationComplete(classification);
    const completeDetails = complete && detailsComplete(details);

    const tabs: Array<Record<string, unknown>> = [
      {
        id: "category",
        target: routes.category,
        enabled: true,
        current: activeStep === "category",
        completed: classification.category !== null,
      },
    ];

    if (classification.category === "trades" || classification.category === "professional") {
      tabs.push({
        id: "subcategory",
        target: `/owner/register/subcategory?category=${classification.category}`,
        enabled: true,
        current: activeStep === "subcategory",
        completed: complete,
        subcategoryCategory: classification.category,
      });
    }

    tabs.push({
      id: "details",
      target: complete ? detailsPath(classification) : routes.details,
      enabled: complete,
      current: activeStep === "details",
      completed: completeDetails,
    });

    tabs.push({
      id: "plan",
      target: completeDetails ? routes.plan : "",
      enabled: completeDetails,
      current: activeStep === "plan",
      completed: completeDetails && Boolean(plan?.planId),
    });

    const flyerEnabled = completeDetails && Boolean(plan?.planId);

    tabs.push({
      id: "flyer",
      target: flyerEnabled ? routes.flyer : "",
      enabled: flyerEnabled,
      current: activeStep === "flyer",
      completed: false,
    });

    tabs.push({
      id: "publish",
      target: "",
      enabled: false,
      current: activeStep === "publish",
      completed: false,
    });

    return tabs;
  };

  const resumePath = (
    classification: MockClassification,
    details?: MockDetails,
    plan?: { planId: string | null },
  ) => {
    const complete = classificationComplete(classification);

    if (classification.category === null || classification.category === "other") {
      return routes.category;
    }

    if (classification.category === "trades" || classification.category === "professional") {
      if (!complete) {
        return `/owner/register/subcategory?category=${classification.category}`;
      }
      if (detailsComplete(details)) {
        return plan?.planId ? routes.flyer : routes.plan;
      }

      return detailsPath(classification);
    }

    if (detailsComplete(details)) {
      return plan?.planId ? routes.flyer : routes.plan;
    }

    return detailsPath(classification);
  };

  return {
    EMPTY_BUSINESS_CLASSIFICATION: emptyClassification,
    businessRegistrationRoutes: routes,
    businessRegistrationStepTabs: stepTabs,
    businessRegistrationClassificationComplete: classificationComplete,
    businessRegistrationDetailsComplete: detailsComplete,
    businessRegistrationPlanAvailable: (
      classification: MockClassification,
      details?: MockDetails,
    ) => classificationComplete(classification) && detailsComplete(details),
    businessRegistrationResumePath: resumePath,
    BusinessComparePlansScreen: ({ variant }: { variant: string }) =>
      React.createElement("div", {
        "data-testid": "compare-screen",
        "data-variant": variant,
      }),
    BusinessPlanScreen: ({
      variant,
      category,
      initialBillingPeriod,
      onBillingPeriodChange,
      onSubmit,
      onCompare,
      tabs,
      onSelectStep,
    }: {
      variant: string;
      category?: string | null;
      initialBillingPeriod?: string;
      onBillingPeriodChange?: (period: "monthly" | "annual") => void;
      onSubmit?: (selection: { planId: "trades"; billingPeriod: "monthly" }) => void;
      onCompare?: () => void;
      tabs?: readonly { id: string; target: string; enabled: boolean }[];
      onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "plan-screen",
          "data-variant": variant,
          "data-category": category ?? "",
          "data-initial-billing-period": initialBillingPeriod ?? "",
        },
        React.createElement(
          "button",
          { type: "button", onClick: () => onBillingPeriodChange?.("monthly") },
          "change-billing",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => onSubmit?.({ planId: "trades", billingPeriod: "monthly" }),
          },
          "submit-plan",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => onCompare?.(),
          },
          "open-compare",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const detailsTab = tabs?.find((tab) => tab.id === "details");

              if (detailsTab !== undefined) {
                onSelectStep?.(detailsTab);
              }
            },
          },
          "select-details-tab",
        ),
      ),
    BusinessCategoryScreen: ({
      variant,
      initialCategory,
      onOpenSubcategory,
      onSubmit,
      onDraftChange,
      tabs,
      onSelectStep,
    }: {
      variant: string;
      initialCategory?: string | null;
      onOpenSubcategory?: (category: "trades" | "professional") => void;
      onSubmit?: (value: { category: "food" }) => void;
      onDraftChange?: (value: { category: string | null }) => void;
      tabs?: readonly { id: string; target: string; enabled: boolean }[];
      onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "category-screen",
          "data-variant": variant,
          "data-initial-category": initialCategory ?? "",
        },
        React.createElement(
          "button",
          { type: "button", onClick: () => onOpenSubcategory?.("trades") },
          "open-subcategory",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onOpenSubcategory?.("professional") },
          "open-professional",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.({ category: "food" }) },
          "submit-category",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => onDraftChange?.({ category: "food" }),
          },
          "draft-category",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const detailsTab = tabs?.find((tab) => tab.id === "details");

              if (detailsTab !== undefined) {
                onSelectStep?.(detailsTab);
              }
            },
          },
          "select-details-tab",
        ),
      ),
    BusinessSubcategoryScreen: ({
      variant,
      category,
      initialSubcategory,
      onSubmit,
      onDraftChange,
      tabs,
      onSelectStep,
    }: {
      variant: string;
      category: string;
      initialSubcategory?: string | null;
      onSubmit?: (value: { subcategory: "electrician" }) => void;
      onDraftChange?: (value: { subcategory: string | null }) => void;
      tabs?: readonly { id: string; target: string; enabled: boolean }[];
      onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "subcategory-screen",
          "data-variant": variant,
          "data-category": category,
          "data-initial-subcategory": initialSubcategory ?? "",
        },
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => onSubmit?.({ subcategory: "electrician" }),
          },
          "submit-subcategory",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => onDraftChange?.({ subcategory: "electrician" }),
          },
          "draft-subcategory",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const detailsTab = tabs?.find((tab) => tab.id === "details");

              if (detailsTab !== undefined) {
                onSelectStep?.(detailsTab);
              }
            },
          },
          "select-details-tab",
        ),
      ),
    BusinessDetailsScreen: ({
      variant,
      category,
      initialValue,
      onDraftChange,
      onSubmit,
      onPickLogo,
      onPickCover,
      tabs,
      onSelectStep,
    }: {
      variant: string;
      category?: string | null;
      initialValue?: { name?: string };
      onDraftChange?: (value: Record<string, unknown>) => void;
      onSubmit?: (value: Record<string, unknown>) => void;
      onPickLogo?: () => Promise<unknown>;
      onPickCover?: () => Promise<unknown>;
      tabs?: readonly { id: string; target: string; enabled: boolean }[];
      onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    }) => {
      const value = {
        name: "Casa Rosa",
        phone: "4871078749",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214",
        weeklyHours: [{ day: 1, open: "08:00", close: "14:00" }],
        specialHours: [],
        delivery: true,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      };

      return React.createElement(
        "div",
        {
          "data-testid": "details-screen",
          "data-variant": variant,
          "data-category": category ?? "",
          "data-name": initialValue?.name ?? "",
        },
        React.createElement(
          "button",
          { type: "button", onClick: () => onDraftChange?.(value) },
          "draft-details",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.(value) },
          "submit-details",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => void onPickLogo?.() },
          "pick-logo",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => void onPickCover?.() },
          "pick-cover",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const subcategoryTab = tabs?.find((tab) => tab.id === "subcategory");

              if (subcategoryTab !== undefined) {
                onSelectStep?.(subcategoryTab);
              }
            },
          },
          "select-subcategory-tab",
        ),
      );
    },
    businessDetailsPath: (selection: Record<string, unknown>) =>
      `/owner/register/details?${new URLSearchParams(
        Object.entries(selection)
          .filter(([, value]) => value !== null && value !== undefined)
          .map(([key, value]) => [key, String(value)]),
      ).toString()}`,
    businessRegistrationPlanComplete: (plan?: { planId: string | null }) => Boolean(plan?.planId),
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
      onPickFlyer?: () => Promise<unknown>;
      onDraftChange?: (value: { ownsMedia: boolean }) => void;
      onSubmit?: (value: { flyer: { uri: string; mimeType: string }; ownsMedia: boolean }) => void;
      tabs?: readonly { id: string; target: string; enabled: boolean }[];
      onSelectStep?: (tab: { id: string; target: string; enabled: boolean }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "flyer-screen",
          "data-variant": variant,
          "data-initial-owns-media": String(Boolean(initialOwnsMedia)),
        },
        React.createElement(
          "button",
          { type: "button", onClick: () => void onPickFlyer?.() },
          "pick-flyer",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onDraftChange?.({ ownsMedia: true }) },
          "draft-flyer",
        ),
        React.createElement(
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
        React.createElement(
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
    businessSubcategoryPath: (category: string) =>
      `/owner/register/subcategory?category=${category}`,
    parseBusinessClassificationParams: (value: Record<string, string | undefined>) => {
      let category: "professional" | "trades" | "food" | null = null;

      if (value.category === "professional") {
        category = "professional";
      } else if (value.category === "trades") {
        category = "trades";
      } else if (value.category === "food") {
        category = "food";
      }

      return {
        category,
        subcategory: value.subcategory ?? null,
        categoryOther: null,
        subcategoryOther: null,
      };
    },
  };
});

function savedDraft(index = -1): Record<string, unknown> {
  const calls = api.saveBusinessDraft.mock.calls;

  return (calls.at(index)?.[0] ?? {}) as Record<string, unknown>;
}

beforeEach(() => {
  resetBusinessRegistrationDraftCacheForTests();
  api.fetchBusinessDraft.mockReset().mockResolvedValue(null);
  api.saveBusinessDraft.mockReset().mockResolvedValue({});
  media.pickBusinessMedia.mockClear();
  router.push.mockClear();
  router.replace.mockClear();
  params.current = {};
});

afterEach(() => {
  cleanup();
});

describe("business registration mobile routes", () => {
  it("renders the category screen and navigates to subcategory or details", async () => {
    render(<BusinessRegistrationCategoryRoute />);

    const screenNode = await screen.findByTestId("category-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");

    fireEvent.click(screen.getByText("open-subcategory"));
    fireEvent.click(screen.getByText("open-professional"));
    fireEvent.click(screen.getByText("submit-category"));

    expect(router.push.mock.calls).toEqual([
      ["/owner/register/subcategory?category=trades"],
      ["/owner/register/subcategory?category=professional"],
      ["/owner/register/details?category=food"],
    ]);
    await waitFor(
      () => expect(savedDraft()).toMatchObject({ classification: { category: "food" } }),
      { timeout: 2000 },
    );
  });

  it("hydrates the category screen from the draft and saves draft changes", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "",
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationCategoryRoute />);

    const screenNode = await screen.findByTestId("category-screen");

    expect(screenNode.getAttribute("data-initial-category")).toBe("food");

    fireEvent.click(screen.getByText("draft-category"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          classification: { category: "food", categoryOther: null },
        }),
      { timeout: 2000 },
    );
  });

  it("keeps the saved subtype when continuing from the category step for the same category", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "",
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationCategoryRoute />);
    await screen.findByTestId("category-screen");

    fireEvent.click(screen.getByText("open-subcategory"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          classification: { category: "trades", subcategory: "electrician" },
        }),
      { timeout: 2000 },
    );
  });

  it("renders the subcategory screen for both categories", async () => {
    params.current = { category: "professional" };
    const { rerender } = render(<BusinessRegistrationSubcategoryRoute />);

    const professional = await screen.findByTestId("subcategory-screen");

    expect(professional.getAttribute("data-category")).toBe("professional");

    fireEvent.click(screen.getByText("submit-subcategory"));

    expect(router.push).toHaveBeenCalledWith(
      "/owner/register/details?category=professional&subcategory=electrician",
    );

    params.current = { category: "trades", categoryOther: "ignored" };
    rerender(<BusinessRegistrationSubcategoryRoute />);

    expect(screen.getByTestId("subcategory-screen").getAttribute("data-category")).toBe("trades");
  });

  it("hydrates the subcategory screen from a matching draft and saves changes", async () => {
    params.current = { category: "trades" };
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "trades",
        subcategory: "plumber",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "",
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationSubcategoryRoute />);

    const screenNode = await screen.findByTestId("subcategory-screen");

    expect(screenNode.getAttribute("data-initial-subcategory")).toBe("plumber");

    fireEvent.click(screen.getByText("draft-subcategory"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          classification: {
            category: "trades",
            subcategory: "electrician",
            subcategoryOther: null,
          },
        }),
      { timeout: 2000 },
    );
  });

  it("returns to the category form when the query has no valid category", async () => {
    render(<BusinessRegistrationSubcategoryRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register"));
    expect(screen.queryByTestId("subcategory-screen")).toBeNull();
  });

  it("renders the business details screen and saves changes and submits", async () => {
    params.current = {
      category: "trades",
      subcategory: "electrician",
    };
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationDetailsRoute />);

    const screenNode = await screen.findByTestId("details-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode.getAttribute("data-category")).toBe("trades");
    expect(screenNode.getAttribute("data-name")).toBe("Casa Rosa");

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          classification: { category: "trades", subcategory: "electrician" },
          details: { name: "Casa Rosa" },
        }),
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByText("draft-details"));
    fireEvent.click(screen.getByText("submit-details"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          details: {
            name: "Casa Rosa",
            phone: "4871078749",
            delivery: true,
            offersEmergency24h: false,
            offers24hService: false,
            ownsMedia: true,
          },
        }),
      { timeout: 2000 },
    );
    expect(router.push).toHaveBeenCalledWith("/owner/register/plan");

    fireEvent.click(screen.getByText("pick-logo"));
    fireEvent.click(screen.getByText("pick-cover"));

    expect(media.pickBusinessMedia).toHaveBeenCalledTimes(2);
  });

  it("returns to the incomplete form when details are opened without a complete classification", async () => {
    render(<BusinessRegistrationDetailsRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register"));
    expect(screen.queryByTestId("details-screen")).toBeNull();
  });

  it("allows navigating to completed forms from the tabs and blocks incomplete targets", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "",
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationCategoryRoute />);
    await screen.findByTestId("category-screen");

    fireEvent.click(screen.getByText("select-details-tab"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/details?category=food");
  });

  it("navigates back to a completed subcategory form from the details tab bar", async () => {
    params.current = { category: "trades", subcategory: "electrician" };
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationDetailsRoute />);
    await screen.findByTestId("details-screen");

    fireEvent.click(screen.getByText("select-subcategory-tab"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/subcategory?category=trades");
  });

  it("renders the plan screen with the saved billing period, saves changes and submits a plan", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "trades",
        subcategory: "electrician",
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationPlanRoute />);

    const screenNode = await screen.findByTestId("plan-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode.getAttribute("data-category")).toBe("trades");
    expect(screenNode.getAttribute("data-initial-billing-period")).toBe("annual");

    fireEvent.click(screen.getByText("change-billing"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          plan: { planId: null, billingPeriod: "monthly" },
        }),
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByText("submit-plan"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          plan: { planId: "trades", billingPeriod: "monthly" },
        }),
      { timeout: 2000 },
    );
    expect(router.push).toHaveBeenCalledWith("/owner/register/flyer");

    fireEvent.click(screen.getByText("select-details-tab"));

    expect(router.push).toHaveBeenCalledWith(
      "/owner/register/details?category=trades&subcategory=electrician",
    );

    fireEvent.click(screen.getByText("open-compare"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/plan/compare");
  });

  it("renders the compare plans route with the comparison table screen when details are complete", async () => {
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationPlanCompareRoute />);

    const screenNode = await screen.findByTestId("compare-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("redirects the compare plans route when the business details are incomplete", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationPlanCompareRoute />);

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/owner/register/details?category=food"),
    );
    expect(screen.queryByTestId("compare-screen")).toBeNull();
  });

  it("redirects the plan route to details when the business details are incomplete", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce({
      classification: {
        category: "food",
        subcategory: null,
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationPlanRoute />);

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/owner/register/details?category=food"),
    );
    expect(screen.queryByTestId("plan-screen")).toBeNull();
  });

  it("renders the flyer route, hydrates the declaration and persists changes", async () => {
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: {
        planId: "commerce",
        billingPeriod: "annual",
      },
      flyer: {
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationFlyerRoute />);

    const screenNode = await screen.findByTestId("flyer-screen");

    expect(screenNode.getAttribute("data-variant")).toBe("mobile");
    expect(screenNode.getAttribute("data-initial-owns-media")).toBe("false");

    fireEvent.click(screen.getByText("pick-flyer"));

    expect(media.pickBusinessMedia).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("draft-flyer"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          flyer: { ownsMedia: true },
        }),
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByText("submit-flyer"));

    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          plan: { planId: "commerce", billingPeriod: "annual" },
          flyer: { ownsMedia: true },
        }),
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByText("select-flyer-tab"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/flyer");
  });

  it("redirects the flyer route to the plan step when no plan is selected", async () => {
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      flyer: {
        ownsMedia: false,
      },
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationFlyerRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(screen.queryByTestId("flyer-screen")).toBeNull();
  });
});
