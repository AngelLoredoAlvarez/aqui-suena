// @vitest-environment jsdom

import BusinessRegistrationDetailsRoute from "@aqui-suena/mobile/app/owner/register/details";
import BusinessRegistrationFlyerRoute from "@aqui-suena/mobile/app/owner/register/flyer";
import BusinessRegistrationCategoryRoute from "@aqui-suena/mobile/app/owner/register/index";
import BusinessRegistrationPlanCompareRoute from "@aqui-suena/mobile/app/owner/register/plan/compare";
import BusinessRegistrationPlanRoute from "@aqui-suena/mobile/app/owner/register/plan/index";
import BusinessProductFormRoute from "@aqui-suena/mobile/app/owner/register/products/form";
import BusinessRegistrationProductsRoute from "@aqui-suena/mobile/app/owner/register/products/index";
import BusinessRegistrationServicesRoute from "@aqui-suena/mobile/app/owner/register/services/index";
import BusinessRegistrationServiceWorksRoute from "@aqui-suena/mobile/app/owner/register/services/works";
import BusinessRegistrationSubcategoryRoute from "@aqui-suena/mobile/app/owner/register/subcategory";
import { resetBusinessRegistrationDraftCacheForTests } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }));
const params = vi.hoisted(() => ({ current: {} as Record<string, string> }));
const view = vi.hoisted(() => ({
  variant: "mobile" as "mobile" | "tablet" | "web",
}));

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
  AuthRouteShell: ({ children }: { children: (variant: string) => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children(view.variant)),
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => ({ status: "authenticated" }),
}));

vi.mock("@aqui-suena/api/client/business-draft", () => api);

vi.mock("@aqui-suena/mobile/lib/business-media", () => media);

vi.mock("@aqui-suena/mobile/lib/spot-media", () => ({
  pickSpotAudio: vi.fn(async () => null),
}));

vi.mock("@aqui-suena/ui/spots/spot-capture-section", () => ({
  SpotCaptureSection: () => null,
}));

vi.mock("@aqui-suena/ui/business-registration", () => {
  const routes = {
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
    planCompare: "/owner/register/plan/compare",
    flyer: "/owner/register/flyer",
    publish: "/owner/register/publish",
    products: "/owner/register/products",
    productForm: "/owner/register/products/form",
    services: "/owner/register/services",
    serviceWorks: "/owner/register/services/works",
  };

  const emptyCatalog = () => ({
    products: [],
    services: [],
    workEntries: [],
    workPhotos: { ownsMedia: false },
  });

  const catalogKind = ({
    classification,
    plan,
  }: {
    classification: MockClassification;
    plan?: { planId: string | null };
  }) => {
    if (plan?.planId === "commerce") {
      return "products";
    }

    if (plan?.planId === "trades") {
      return classification.category === "professional" ? "professional-services" : "services";
    }

    return null;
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

  const catalogGuard = ({
    classification,
    details,
    plan,
    allowed,
  }: {
    classification: MockClassification;
    details?: MockDetails;
    plan?: { planId: string | null };
    allowed: readonly string[];
  }) => {
    if (!classificationComplete(classification) || !detailsComplete(details) || !plan?.planId) {
      return resumePath(classification, details, plan);
    }

    const kind = catalogKind({ classification, plan });

    if (kind === null) {
      return resumePath(classification, details, plan);
    }

    if (allowed.includes(kind)) {
      return null;
    }

    return kind === "products" ? routes.products : routes.services;
  };

  const upsertBusinessProduct = (products: readonly { id: string }[], product: { id: string }) =>
    products.some((current) => current.id === product.id)
      ? products.map((current) => (current.id === product.id ? product : current))
      : [...products, product];

  const productFixture = {
    id: "product-1",
    name: "Cuernito",
    priceCents: 4000,
    description: "Horneado",
    ingredients: [],
    allergens: [],
    partCode: "",
    brand: "",
    condition: null,
    warranty: "",
    compatibility: [],
    ownsMedia: true,
  };

  return {
    EMPTY_BUSINESS_CLASSIFICATION: emptyClassification,
    businessRegistrationRoutes: routes,
    useBusinessRegistrationSpotTab: () => false,
    businessRegistrationStepTabs: stepTabs,
    businessRegistrationCatalogKind: catalogKind,
    businessRegistrationCatalogRootPath: (kind: string) =>
      kind === "products" ? routes.products : routes.services,
    businessRegistrationCatalogRouteGuard: catalogGuard,
    businessProductFormPath: (id?: string | null) =>
      id ? `/owner/register/products/form?id=${encodeURIComponent(id)}` : routes.productForm,
    businessPlanQuotas: (plan?: { planId?: string | null }) => {
      if (plan?.planId === "commerce") {
        return {
          products: 50,
          services: 30,
          workEntries: 10,
          workEntriesPerService: 3,
          photosPerProduct: 3,
          workPhotosPerEntry: 3,
          photosPerService: 3,
        };
      }

      if (plan?.planId === "trades") {
        return {
          products: 0,
          services: 30,
          workEntries: 90,
          workEntriesPerService: 3,
          photosPerProduct: 0,
          workPhotosPerEntry: 3,
          photosPerService: 3,
        };
      }

      return {
        products: 0,
        services: 0,
        workEntries: 0,
        workEntriesPerService: 0,
        photosPerProduct: 0,
        workPhotosPerEntry: 0,
        photosPerService: 0,
      };
    },
    createEmptyBusinessCatalog: emptyCatalog,
    upsertBusinessProduct,
    removeBusinessProduct: (products: readonly { id: string }[], id: string) =>
      products.filter((current) => current.id !== id),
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
    BusinessProductsScreen: ({
      variant,
      products,
      quota,
      onAdd,
      onEdit,
      onPublish,
      onSelectStep,
    }: {
      variant: string;
      products: readonly { id: string }[];
      quota: number;
      onAdd?: () => void;
      onEdit?: (id: string) => void;
      onPublish?: () => void;
      onSelectStep?: (tab: {
        id: string;
        target: string;
        enabled: boolean;
        current: boolean;
        completed: boolean;
      }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "products-screen",
          "data-variant": variant,
          "data-quota": String(quota),
          "data-ids": products.map((product) => product.id).join(","),
        },
        React.createElement("button", { type: "button", onClick: () => onAdd?.() }, "add-product"),
        React.createElement(
          "button",
          { type: "button", onClick: () => onEdit?.("product-1") },
          "edit-product",
        ),
        React.createElement("button", { type: "button", onClick: () => onPublish?.() }, "publish"),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onSelectStep?.({
                id: "catalog",
                target: "/owner/register/catalog",
                enabled: true,
                current: true,
                completed: false,
              }),
          },
          "select-tab",
        ),
      ),
    BusinessProductFormScreen: ({
      variant,
      category,
      planId,
      initialProduct,
      onPickPhoto,
      onSave,
      onDelete,
    }: {
      variant: string;
      category?: string | null;
      planId?: string | null;
      initialProduct?: { id: string } | null;
      onPickPhoto?: () => Promise<unknown>;
      onSave?: (product: unknown) => void;
      onDelete?: (id: string) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "product-form-screen",
          "data-variant": variant,
          "data-category": category ?? "",
          "data-plan": planId ?? "",
          "data-initial-id": initialProduct?.id ?? "",
        },
        React.createElement(
          "button",
          { type: "button", onClick: () => void onPickPhoto?.() },
          "pick-photo",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onSave?.({
                ...productFixture,
                id: initialProduct?.id ?? "product-new",
                name: "Cuernito nuevo",
              }),
          },
          "save-product",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onDelete?.("product-1") },
          "delete-product",
        ),
      ),
    BusinessProfessionalServicesScreen: ({
      variant,
      services,
      quota,
      onChange,
      onPublish,
      onSelectStep,
    }: {
      variant: string;
      services: readonly unknown[];
      quota: number;
      onChange?: (services: readonly unknown[]) => void;
      onPublish?: () => void;
      onSelectStep?: (tab: {
        id: string;
        target: string;
        enabled: boolean;
        current: boolean;
        completed: boolean;
      }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "professional-services-screen",
          "data-variant": variant,
          "data-quota": String(quota),
          "data-count": String(services.length),
        },
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChange?.([
                ...services,
                {
                  id: "service-new",
                  name: "Contratos",
                  description: "Asesoría",
                  modality: "online",
                  priceCents: null,
                },
              ]),
          },
          "add-service",
        ),
        React.createElement("button", { type: "button", onClick: () => onPublish?.() }, "publish"),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onSelectStep?.({
                id: "catalog",
                target: "/owner/register/services",
                enabled: true,
                current: true,
                completed: false,
              }),
          },
          "select-tab",
        ),
      ),
    BusinessTradeCatalogScreen: ({
      variant,
      step,
      services,
      works,
      workPhotosOwnsMedia,
      onChangeServices,
      onChangeWorks,
      onChangeWorkPhotosOwnsMedia,
      onPickPhoto,
      onContinue,
      onComplete,
      onSelectStep,
    }: {
      variant: string;
      step: string | number;
      services: readonly unknown[];
      works: readonly unknown[];
      workPhotosOwnsMedia: boolean;
      onChangeServices?: (services: readonly unknown[]) => void;
      onChangeWorks?: (works: readonly unknown[]) => void;
      onChangeWorkPhotosOwnsMedia?: (ownsMedia: boolean) => void;
      onPickPhoto?: () => Promise<unknown>;
      onContinue?: () => void;
      onComplete?: () => void;
      onSelectStep?: (tab: {
        id: string;
        target: string;
        enabled: boolean;
        current: boolean;
        completed: boolean;
      }) => void;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "trade-catalog-screen",
          "data-variant": variant,
          "data-step": String(step),
          "data-services": String(services.length),
          "data-works": String(works.length),
          "data-owns": String(workPhotosOwnsMedia),
        },
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChangeServices?.([
                ...services,
                {
                  id: "service-new",
                  name: "Cableado",
                  description: "",
                  modality: null,
                  priceCents: null,
                },
              ]),
          },
          "add-service",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChangeWorks?.([
                ...works,
                {
                  id: "work-new",
                  title: "Trabajo",
                  description: "Trabajo",
                  serviceId: null,
                },
              ]),
          },
          "add-work",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onChangeWorkPhotosOwnsMedia?.(!workPhotosOwnsMedia) },
          "toggle-photos",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => void onPickPhoto?.() },
          "pick",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onContinue?.() },
          "continue",
        ),
        React.createElement(
          "button",
          { type: "button", onClick: () => onComplete?.() },
          "complete",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onSelectStep?.({
                id: "catalog",
                target: "/owner/register/services",
                enabled: true,
                current: true,
                completed: false,
              }),
          },
          "select-tab",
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
  view.variant = "mobile";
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

  it("navigates to the catalog after saving the flyer for paid plans", async () => {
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
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer: { ownsMedia: false },
      catalog: emptyDraftCatalog(),
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationFlyerRoute />);
    await screen.findByTestId("flyer-screen");

    fireEvent.click(screen.getByText("submit-flyer"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/products");
  });

  it("navigates to publish after saving the flyer for Community", async () => {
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
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      },
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: { ownsMedia: false },
      catalog: emptyDraftCatalog(),
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    render(<BusinessRegistrationFlyerRoute />);
    await screen.findByTestId("flyer-screen");

    fireEvent.click(screen.getByText("submit-flyer"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
  });
});

const catalogProduct = {
  id: "product-1",
  name: "Cuernito",
  priceCents: 4000,
  description: "Horneado",
  ingredients: [],
  allergens: [],
  partCode: "",
  brand: "",
  condition: null,
  warranty: "",
  compatibility: [],
  ownsMedia: true,
};

function emptyDraftCatalog() {
  return {
    products: [],
    services: [],
    workEntries: [],
    workPhotos: { ownsMedia: false },
  };
}

function catalogDraft({
  category = "food",
  planId = "commerce",
  catalog = { ...emptyDraftCatalog(), products: [catalogProduct] },
}: {
  category?: "food" | "trades" | "professional";
  planId?: "community" | "trades" | "commerce" | null;
  catalog?: unknown;
} = {}) {
  let subcategory: string | null = null;

  if (category === "trades") {
    subcategory = "electrician";
  } else if (category === "professional") {
    subcategory = "lawyer";
  }

  return {
    classification: {
      category,
      subcategory,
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
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    },
    plan: { planId, billingPeriod: "annual" },
    flyer: { ownsMedia: false },
    catalog,
    updatedAt: "2026-12-29T12:00:00.000Z",
  };
}

describe("business registration catalog mobile routes", () => {
  it("renders the products route, lists products and navigates to add/edit", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(catalogDraft());

    render(<BusinessRegistrationProductsRoute />);

    const node = await screen.findByTestId("products-screen");

    expect(node.getAttribute("data-variant")).toBe("mobile");
    expect(node.getAttribute("data-quota")).toBe("50");
    expect(node.getAttribute("data-ids")).toBe("product-1");

    fireEvent.click(screen.getByText("add-product"));
    fireEvent.click(screen.getByText("edit-product"));
    fireEvent.click(screen.getByText("select-tab"));
    fireEvent.click(screen.getByText("publish"));

    expect(router.push).toHaveBeenNthCalledWith(1, "/owner/register/products/form");
    expect(router.push).toHaveBeenNthCalledWith(2, "/owner/register/products/form?id=product-1");
    expect(router.push).toHaveBeenCalledWith("/owner/register/catalog");
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
  });

  it("redirects the products route through the catalog guard", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({ planId: null, catalog: emptyDraftCatalog() }),
    );

    render(<BusinessRegistrationProductsRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(screen.queryByTestId("products-screen")).toBeNull();
  });

  it("renders a new product form, picks photos and saves to the draft", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(catalogDraft());

    render(<BusinessProductFormRoute />);

    const node = await screen.findByTestId("product-form-screen");

    expect(node.getAttribute("data-category")).toBe("food");
    expect(node.getAttribute("data-plan")).toBe("commerce");
    expect(node.getAttribute("data-initial-id")).toBe("");

    fireEvent.click(screen.getByText("pick-photo"));
    expect(media.pickBusinessMedia).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("save-product"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/products");
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: {
            products: [
              catalogProduct,
              { ...catalogProduct, id: "product-new", name: "Cuernito nuevo" },
            ],
          },
        }),
      { timeout: 2000 },
    );
  });

  it("hydrates, updates and deletes an existing product", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(catalogDraft());
    params.current = { id: "product-1" };

    render(<BusinessProductFormRoute />);

    const node = await screen.findByTestId("product-form-screen");

    expect(node.getAttribute("data-initial-id")).toBe("product-1");

    fireEvent.click(screen.getByText("save-product"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/products");
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: { products: [{ ...catalogProduct, name: "Cuernito nuevo" }] },
        }),
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByText("delete-product"));
    expect(router.push).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(savedDraft()).toMatchObject({ catalog: { products: [] } }), {
      timeout: 2000,
    });
  });

  it("redirects the product form for an unknown product id", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(catalogDraft());
    params.current = { id: "missing" };

    render(<BusinessProductFormRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/products"));
    expect(screen.queryByTestId("product-form-screen")).toBeNull();
  });

  it("redirects the product form when the catalog guard rejects access", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({ planId: null, catalog: emptyDraftCatalog() }),
    );

    render(<BusinessProductFormRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(screen.queryByTestId("product-form-screen")).toBeNull();
  });

  it("renders the professional services route and persists services", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({
        category: "professional",
        planId: "trades",
        catalog: emptyDraftCatalog(),
      }),
    );

    render(<BusinessRegistrationServicesRoute />);

    const node = await screen.findByTestId("professional-services-screen");

    expect(node.getAttribute("data-variant")).toBe("mobile");
    expect(node.getAttribute("data-quota")).toBe("30");

    fireEvent.click(screen.getByText("add-service"));
    fireEvent.click(screen.getByText("select-tab"));
    fireEvent.click(screen.getByText("publish"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/services");
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: {
            services: [
              {
                id: "service-new",
                name: "Contratos",
                description: "Asesoría",
                modality: "online",
              },
            ],
          },
        }),
      { timeout: 2000 },
    );
  });

  it("renders the trade services route and advances to works", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({
        category: "trades",
        planId: "trades",
        catalog: emptyDraftCatalog(),
      }),
    );

    render(<BusinessRegistrationServicesRoute />);

    const node = await screen.findByTestId("trade-catalog-screen");

    expect(node.getAttribute("data-step")).toBe("1");

    fireEvent.click(screen.getByText("add-service"));
    fireEvent.click(screen.getByText("add-work"));
    fireEvent.click(screen.getByText("toggle-photos"));
    fireEvent.click(screen.getByText("pick"));
    fireEvent.click(screen.getByText("select-tab"));
    fireEvent.click(screen.getByText("continue"));
    fireEvent.click(screen.getByText("complete"));

    expect(media.pickBusinessMedia).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/owner/register/services/works");
    expect(router.push).toHaveBeenCalledWith("/owner/register/services");
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: {
            services: [
              {
                id: "service-new",
                name: "Cableado",
                description: "",
                modality: null,
                priceCents: null,
              },
            ],
            workEntries: [
              {
                id: "work-new",
                title: "Trabajo",
                description: "Trabajo",
                serviceId: null,
              },
            ],
            workPhotos: { ownsMedia: true },
          },
        }),
      { timeout: 2000 },
    );
  });

  it("redirects the services route when the catalog guard rejects access", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({ planId: null, catalog: emptyDraftCatalog() }),
    );

    render(<BusinessRegistrationServicesRoute />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(screen.queryByTestId("trade-catalog-screen")).toBeNull();
    expect(screen.queryByTestId("professional-services-screen")).toBeNull();
  });

  it("renders the works route at step 2", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({
        category: "trades",
        planId: "trades",
        catalog: emptyDraftCatalog(),
      }),
    );

    render(<BusinessRegistrationServiceWorksRoute />);

    const node = await screen.findByTestId("trade-catalog-screen");

    expect(node.getAttribute("data-step")).toBe("2");

    fireEvent.click(screen.getByText("add-service"));
    fireEvent.click(screen.getByText("add-work"));
    fireEvent.click(screen.getByText("toggle-photos"));
    fireEvent.click(screen.getByText("select-tab"));
    fireEvent.click(screen.getByText("complete"));

    expect(router.push).toHaveBeenCalledWith("/owner/register/services");
    expect(router.push).toHaveBeenCalledWith("/owner/register/publish");
    expect(router.push).not.toHaveBeenCalledWith("/owner/register/services/photos");
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: {
            services: [
              {
                id: "service-new",
                name: "Cableado",
                description: "",
                modality: null,
                priceCents: null,
              },
            ],
            workEntries: [
              {
                id: "work-new",
                title: "Trabajo",
                description: "Trabajo",
                serviceId: null,
              },
            ],
            workPhotos: { ownsMedia: true },
          },
        }),
      { timeout: 2000 },
    );
  });

  it("renders combined catalog screens on tablet and invokes their callbacks", async () => {
    view.variant = "tablet";
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({
        category: "trades",
        planId: "trades",
        catalog: emptyDraftCatalog(),
      }),
    );
    render(<BusinessRegistrationServicesRoute />);
    expect((await screen.findByTestId("trade-catalog-screen")).getAttribute("data-step")).toBe(
      "combined",
    );
    cleanup();

    view.variant = "tablet";
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({
        category: "trades",
        planId: "trades",
        catalog: emptyDraftCatalog(),
      }),
    );
    render(<BusinessRegistrationServiceWorksRoute />);
    expect((await screen.findByTestId("trade-catalog-screen")).getAttribute("data-step")).toBe(
      "combined",
    );
    fireEvent.click(screen.getByText("add-service"));
    fireEvent.click(screen.getByText("add-work"));
    fireEvent.click(screen.getByText("toggle-photos"));
    fireEvent.click(screen.getByText("pick"));
    fireEvent.click(screen.getByText("select-tab"));
    await waitFor(
      () =>
        expect(savedDraft()).toMatchObject({
          catalog: {
            services: [
              {
                id: "service-new",
                name: "Cableado",
                description: "",
                modality: null,
                priceCents: null,
              },
            ],
            workEntries: [
              {
                id: "work-new",
                title: "Trabajo",
                description: "Trabajo",
                serviceId: null,
              },
            ],
            workPhotos: { ownsMedia: true },
          },
        }),
      { timeout: 2000 },
    );
  });

  it("redirects the works route when the catalog guard rejects access", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(
      catalogDraft({ planId: null, catalog: emptyDraftCatalog() }),
    );
    render(<BusinessRegistrationServiceWorksRoute />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/owner/register/plan"));
    expect(screen.queryByTestId("trade-catalog-screen")).toBeNull();
  });
});
