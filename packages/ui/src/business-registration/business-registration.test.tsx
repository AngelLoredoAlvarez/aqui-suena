// @vitest-environment jsdom

import { BusinessCategoryScreen } from "@aqui-suena/ui/business-registration/business-category-screen";
import { BusinessComparePlansScreen } from "@aqui-suena/ui/business-registration/business-compare-plans-screen";
import { BusinessDetailsScreen } from "@aqui-suena/ui/business-registration/business-details-screen";
import { BusinessFlyerScreen } from "@aqui-suena/ui/business-registration/business-flyer-screen";
import { BusinessPaymentResultScreen } from "@aqui-suena/ui/business-registration/business-payment-result-screen";
import { BusinessPaymentScreen } from "@aqui-suena/ui/business-registration/business-payment-screen";
import { BusinessPlanScreen } from "@aqui-suena/ui/business-registration/business-plan-screen";
import { BusinessProductFormScreen } from "@aqui-suena/ui/business-registration/business-product-form-screen";
import { BusinessProductsScreen } from "@aqui-suena/ui/business-registration/business-products-screen";
import { BusinessProfessionalServicesScreen } from "@aqui-suena/ui/business-registration/business-professional-services-screen";
import { BusinessPublishScreen } from "@aqui-suena/ui/business-registration/business-publish-screen";
import { BusinessPublishedScreen } from "@aqui-suena/ui/business-registration/business-published-screen";
import { BusinessSubcategoryScreen } from "@aqui-suena/ui/business-registration/business-subcategory-screen";
import { BusinessTradeCatalogScreen } from "@aqui-suena/ui/business-registration/business-trade-catalog-screen";
import { businessRegistrationCatalogRouteGuard } from "@aqui-suena/ui/business-registration/catalog-navigation";
import {
  businessFlyerMediaLayout,
  businessRegistrationMediaLayout,
} from "@aqui-suena/ui/business-registration/media";
import {
  businessDetailsPath,
  businessProductFormPath,
  businessRegistrationBackPath,
  businessRegistrationCatalogRootPath,
  businessRegistrationResumePath,
  businessRegistrationRoutes,
  businessSubcategoryPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration/routes";
import { validateBusinessFlyer } from "@aqui-suena/ui/business-registration/rules/business-flyer-validation";
import {
  validateBusinessCategorySelection,
  validateBusinessDetails,
} from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import {
  businessRegistrationCatalogComplete,
  businessRegistrationClassificationComplete,
  businessRegistrationDetailsComplete,
  businessRegistrationFlyerComplete,
  businessRegistrationPlanAvailable,
  businessRegistrationPlanComplete,
  businessRegistrationStepTabs,
} from "@aqui-suena/ui/business-registration/step-navigation";
import { en, es } from "@aqui-suena/ui/i18n/locales";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

describe("business registration validation", () => {
  it("requires a category before continuing", () => {
    expect(
      validateBusinessCategorySelection({
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ category: "required" });
  });

  it("accepts a plain category without extras", () => {
    expect(
      validateBusinessCategorySelection({
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({});
  });

  it("rejects the legacy custom category even with free text", () => {
    expect(
      validateBusinessCategorySelection({
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      }),
    ).toEqual({ category: "required" });
  });

  it("requires a subcategory for trades and professional services", () => {
    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "professional",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });
  });

  it("rejects the legacy custom subcategories", () => {
    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: "other-trade",
        categoryOther: null,
        subcategoryOther: "Herrería",
      }),
    ).toEqual({ subcategory: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "professional",
        subcategory: "other-professional",
        categoryOther: null,
        subcategoryOther: "Arquitectura",
      }),
    ).toEqual({ subcategory: "required" });
  });

  it("requires the business name, phone, address and ownership declaration", () => {
    expect(
      validateBusinessDetails({
        name: "  ",
        phone: "",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: " ",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      }),
    ).toEqual({
      name: "required",
      phone: "required",
      address: "required",
      ownsMedia: "required",
    });
  });

  it("rejects malformed phone and WhatsApp numbers", () => {
    expect(
      validateBusinessDetails({
        name: "Casa Rosa",
        phone: "abc",
        phoneCountry: "MX",
        whatsapp: "12",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214",
        weeklyHours: [],
        specialHours: [],
        delivery: true,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      }),
    ).toEqual({ phone: "invalid", whatsapp: "invalid" });
  });

  it("rejects names with numbers or special characters", () => {
    expect(
      validateBusinessDetails({
        name: "Casa Rosa 123 & Cía",
        phone: "487 107 8749",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214, Centro",
        weeklyHours: [],
        specialHours: [],
        delivery: true,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      }),
    ).toEqual({ name: "invalid" });
  });

  it("accepts valid business details with an empty WhatsApp", () => {
    expect(
      validateBusinessDetails({
        name: "  Casa Rosa  ",
        phone: "(487) 107 8749",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214, Centro",
        weeklyHours: [
          { day: 1, open: "08:00", close: "14:00" },
          { day: 1, open: "16:00", close: "20:00" },
          { day: 2, open: "09:00", close: "18:00" },
        ],
        specialHours: [
          { date: "2026-12-25", label: "Navidad", closed: true, ranges: [] },
          {
            date: "2027-01-01",
            label: "Año nuevo",
            closed: false,
            ranges: [
              { open: "10:00", close: "14:00" },
              { open: "16:00", close: "20:00" },
            ],
          },
        ],
        delivery: true,
        deliveryPricing: "paid",
        deliveryConditions: ["distance", "other"],
        deliveryConditionOther: "Pedidos foráneos",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: true,
      }),
    ).toEqual({});
  });

  it("rejects invalid weekly schedules, special hours and paid delivery conditions", () => {
    const valid = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [{ day: 1, open: "08:00", close: "14:00" }],
      specialHours: [{ date: "2026-12-25", label: "Navidad", closed: true, ranges: [] }],
      delivery: true,
      deliveryPricing: "paid" as const,
      deliveryConditions: ["distance"] as readonly (
        | "distance"
        | "zone"
        | "minimum-order"
        | "schedule"
        | "other"
      )[],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    expect(
      validateBusinessDetails({
        ...valid,
        weeklyHours: [{ day: 1, open: "18:00", close: "18:00" }],
      }),
    ).toEqual({ weeklyHours: "invalid" });

    expect(
      validateBusinessDetails({
        ...valid,
        specialHours: [{ date: "2026-02-30", label: "Navidad", closed: true, ranges: [] }],
      }),
    ).toEqual({ specialHours: "invalid" });

    expect(
      validateBusinessDetails({
        ...valid,
        specialHours: [
          { date: "2026-12-25", label: "Navidad", closed: true, ranges: [] },
          { date: "2026-12-25", label: "Otra", closed: true, ranges: [] },
        ],
      }),
    ).toEqual({ specialHours: "invalid" });

    expect(
      validateBusinessDetails({
        ...valid,
        specialHours: [{ date: "2026-12-25", label: "Navidad", closed: false, ranges: [] }],
      }),
    ).toEqual({ specialHours: "invalid" });

    expect(
      validateBusinessDetails({
        ...valid,
        specialHours: [
          {
            date: "2026-12-25",
            label: "Navidad",
            closed: false,
            ranges: [{ open: "09:00", close: "09:00" }],
          },
        ],
      }),
    ).toEqual({ specialHours: "invalid" });

    expect(
      validateBusinessDetails({
        ...valid,
        deliveryConditions: [],
      }),
    ).toEqual({ deliveryConditions: "required" });

    expect(
      validateBusinessDetails({
        ...valid,
        deliveryConditions: ["other"],
        deliveryConditionOther: "   ",
      }),
    ).toEqual({ deliveryConditions: "invalid" });
  });
  it("requires the flyer image and ownership declaration", () => {
    expect(validateBusinessFlyer({ hasFlyer: false, ownsMedia: false })).toEqual({
      flyer: "required",
      ownsMedia: "required",
    });
    expect(validateBusinessFlyer({ hasFlyer: true, ownsMedia: false })).toEqual({
      ownsMedia: "required",
    });
    expect(validateBusinessFlyer({ hasFlyer: false, ownsMedia: true })).toEqual({
      flyer: "required",
    });
    expect(validateBusinessFlyer({ hasFlyer: true, ownsMedia: true })).toEqual({});
  });
});

describe("business registration routes", () => {
  it("builds the subcategory, details and plan paths", () => {
    expect(businessSubcategoryPath("trades")).toBe("/owner/register/subcategory?category=trades");
    expect(businessRegistrationRoutes.plan).toBe("/owner/register/plan");
    expect(businessRegistrationRoutes.planCompare).toBe("/owner/register/plan/compare");
    expect(businessRegistrationRoutes.flyer).toBe("/owner/register/flyer");
    expect(businessRegistrationRoutes.products).toBe("/owner/register/products");
    expect(businessRegistrationRoutes.productForm).toBe("/owner/register/products/form");
    expect(businessRegistrationRoutes.services).toBe("/owner/register/services");
    expect(businessRegistrationRoutes.serviceWorks).toBe("/owner/register/services/works");
    expect(businessProductFormPath()).toBe("/owner/register/products/form");
    expect(businessProductFormPath("product 1")).toBe(
      "/owner/register/products/form?id=product%201",
    );
    expect(businessRegistrationCatalogRootPath("products")).toBe("/owner/register/products");
    expect(businessRegistrationCatalogRootPath("services")).toBe("/owner/register/services");
    expect(businessRegistrationCatalogRootPath("professional-services")).toBe(
      "/owner/register/services",
    );
    expect(
      businessDetailsPath({
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: " ignored ",
      }),
    ).toBe("/owner/register/details?category=trades&subcategory=electrician");

    expect(
      businessDetailsPath({
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      }),
    ).toBe("/owner/register/details");
  });

  it("resumes at the plan step once the business details are complete", () => {
    const completeDetails = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const classification = {
      category: "trades" as const,
      subcategory: "electrician" as const,
      categoryOther: null,
      subcategoryOther: null,
    };

    expect(businessRegistrationResumePath(classification, completeDetails)).toBe(
      "/owner/register/plan",
    );
    expect(
      businessRegistrationResumePath(classification, completeDetails, {
        planId: "trades",
        billingPeriod: "annual",
      }),
    ).toBe("/owner/register/flyer");
    expect(
      businessRegistrationResumePath(classification, completeDetails, {
        planId: null,
        billingPeriod: "annual",
      }),
    ).toBe("/owner/register/plan");
    expect(businessRegistrationResumePath(classification, { ...completeDetails, name: "" })).toBe(
      "/owner/register/details?category=trades&subcategory=electrician",
    );
    expect(businessRegistrationResumePath(classification)).toBe(
      "/owner/register/details?category=trades&subcategory=electrician",
    );
  });

  it("resolves the previous registration form for the shared back control", () => {
    expect(businessRegistrationBackPath({ pathname: "/owner/register" })).toBe("/owner");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/" })).toBe("/owner");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/subcategory" })).toBe(
      "/owner/register",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/details" })).toBe(
      "/owner/register",
    );
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/details",
        classification: { category: "trades", subcategory: "electrician" },
      }),
    ).toBe("/owner/register/subcategory?category=trades");
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/details",
        classification: { category: "food", subcategory: null },
      }),
    ).toBe("/owner/register");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/plan" })).toBe(
      "/owner/register/details",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/plan/compare" })).toBe(
      "/owner/register/plan",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/plan/compare/" })).toBe(
      "/owner/register/plan",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/flyer" })).toBe(
      "/owner/register/plan",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/products" })).toBe(
      "/owner/register/flyer",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/products/form" })).toBe(
      "/owner/register/products",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/services" })).toBe(
      "/owner/register/flyer",
    );
    expect(businessRegistrationBackPath({ pathname: "/owner/register/services/works" })).toBe(
      "/owner/register/services",
    );
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/spot",
        classification: { category: "food" },
      }),
    ).toBe("/owner/register/products");
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/spot",
        classification: { category: "trades" },
      }),
    ).toBe("/owner/register/services");
    expect(businessRegistrationBackPath({ pathname: "/owner/register/spot" })).toBe(
      "/owner/register/flyer",
    );
    expect(
      businessRegistrationBackPath({
        pathname: "/owner/register/plan",
        classification: { category: "trades", subcategory: "electrician" },
      }),
    ).toBe("/owner/register/details?category=trades&subcategory=electrician");
    expect(businessRegistrationBackPath({ pathname: "/business" })).toBeNull();
  });

  it("guards catalog routes by prerequisites and plan/giro", () => {
    const emptyClassification = {
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    } as const;

    const details = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const food = {
      category: "food" as const,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    };

    const professional = {
      category: "professional" as const,
      subcategory: "lawyer" as const,
      categoryOther: null,
      subcategoryOther: null,
    };

    const emptyCatalog = {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    const completeCatalog = {
      ...emptyCatalog,
      products: [
        {
          id: "product-1",
          name: "Cuernito",
          priceCents: 4000,
          description: "",
          ingredients: [],
          allergens: [],
          partCode: "",
          brand: "",
          condition: null,
          warranty: "",
          compatibility: [],
          ownsMedia: true,
        },
      ],
    };

    expect(
      businessRegistrationCatalogRouteGuard({
        classification: emptyClassification,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["products"],
      }),
    ).toBe("/owner/register");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details: undefined,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["products"],
      }),
    ).toBe("/owner/register/details?category=food");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: null, billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["products"],
      }),
    ).toBe("/owner/register/plan");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: false },
        allowed: ["products"],
      }),
    ).toBe("/owner/register/flyer");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["products"],
      }),
    ).toBeNull();
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["services", "professional-services"],
      }),
    ).toBe("/owner/register/products");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: professional,
        details,
        plan: { planId: "trades", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["services", "professional-services"],
      }),
    ).toBeNull();
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: professional,
        details,
        plan: { planId: "trades", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["services"],
      }),
    ).toBe("/owner/register/services");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "community", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        allowed: ["products"],
      }),
    ).toBe("/owner/register/flyer");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: emptyCatalog,
        allowed: ["products"],
        requireCatalogComplete: true,
      }),
    ).toBe("/owner/register/products");
    expect(
      businessRegistrationCatalogRouteGuard({
        classification: food,
        details,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: completeCatalog,
        allowed: ["products"],
        requireCatalogComplete: true,
      }),
    ).toBeNull();
  });

  it("parses valid classification params and drops invalid values", () => {
    expect(
      parseBusinessClassificationParams({
        category: "professional",
        subcategory: "lawyer",
        subcategoryOther: "  ",
      }),
    ).toEqual({
      category: "professional",
      subcategory: "lawyer",
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      parseBusinessClassificationParams({
        category: "not-a-category",
        subcategory: "electrician",
      }),
    ).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      parseBusinessClassificationParams({
        category: "trades",
        subcategory: "lawyer",
      }),
    ).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });
});

describe("business registration step navigation", () => {
  const emptyClassification = {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  } as const;

  it("gates the details form until the classification is complete", () => {
    expect(businessRegistrationClassificationComplete(emptyClassification)).toBe(false);
    expect(
      businessRegistrationClassificationComplete({
        ...emptyClassification,
        category: "other",
        categoryOther: "  ",
      }),
    ).toBe(false);
    expect(
      businessRegistrationClassificationComplete({
        ...emptyClassification,
        category: "other",
        categoryOther: "Librería",
      }),
    ).toBe(false);
    expect(
      businessRegistrationClassificationComplete({
        ...emptyClassification,
        category: "food",
      }),
    ).toBe(true);

    const emptyTabs = businessRegistrationStepTabs({
      classification: emptyClassification,
      catalog: undefined,
      activeStep: "category",
    });

    expect(emptyTabs.map((tab) => [tab.id, tab.enabled])).toEqual([
      ["category", true],
      ["details", false],
      ["plan", false],
      ["flyer", false],
      ["publish", false],
    ]);

    const tradesTabs = businessRegistrationStepTabs({
      classification: { ...emptyClassification, category: "trades" },
      catalog: undefined,
      activeStep: "category",
    });

    expect(tradesTabs).toEqual([
      {
        id: "category",
        target: "/owner/register",
        enabled: true,
        current: true,
        completed: true,
      },
      {
        id: "subcategory",
        target: "/owner/register/subcategory?category=trades",
        enabled: true,
        current: false,
        completed: false,
        subcategoryCategory: "trades",
      },
      {
        id: "details",
        target: "/owner/register/details",
        enabled: false,
        current: false,
        completed: false,
      },
      {
        id: "plan",
        target: "",
        enabled: false,
        current: false,
        completed: false,
      },
      {
        id: "flyer",
        target: "",
        enabled: false,
        current: false,
        completed: false,
      },
      {
        id: "publish",
        target: "",
        enabled: false,
        current: false,
        completed: false,
      },
    ]);

    const completeTabs = businessRegistrationStepTabs({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "4871078749",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214",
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
      catalog: undefined,
      activeStep: "details",
    });

    expect(completeTabs.find((tab) => tab.id === "subcategory")?.completed).toBe(true);
    expect(completeTabs.find((tab) => tab.id === "details")).toMatchObject({
      enabled: true,
      current: true,
      completed: true,
      target: "/owner/register/details?category=trades&subcategory=electrician",
    });
    expect(completeTabs.find((tab) => tab.id === "plan")).toMatchObject({
      enabled: true,
      current: false,
      completed: false,
      target: "/owner/register/plan",
    });
    expect(completeTabs.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: false,
      target: "",
    });
    expect(completeTabs.find((tab) => tab.id === "catalog")).toBeUndefined();
    expect(completeTabs.find((tab) => tab.id === "publish")).toMatchObject({
      enabled: false,
      target: "",
    });
  });

  it("marks the plan step complete once details are valid and a plan is selected", () => {
    const completeDetails = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const classification = {
      category: "food" as const,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    };

    expect(businessRegistrationDetailsComplete(completeDetails)).toBe(true);
    expect(businessRegistrationDetailsComplete({ ...completeDetails, name: "" })).toBe(false);
    expect(businessRegistrationPlanAvailable(classification, completeDetails)).toBe(true);
    expect(
      businessRegistrationPlanAvailable(classification, { ...completeDetails, address: "" }),
    ).toBe(false);
    expect(businessRegistrationPlanAvailable(emptyClassification, completeDetails)).toBe(false);
    expect(businessRegistrationPlanComplete({ planId: null, billingPeriod: "annual" })).toBe(false);
    expect(businessRegistrationPlanComplete({ planId: "commerce", billingPeriod: "monthly" })).toBe(
      true,
    );

    const tabs = businessRegistrationStepTabs({
      classification,
      details: completeDetails,
      plan: { planId: "commerce", billingPeriod: "monthly" },
      catalog: undefined,
      activeStep: "plan",
    });

    expect(tabs.find((tab) => tab.id === "plan")).toMatchObject({
      enabled: true,
      current: true,
      completed: true,
      target: "/owner/register/plan",
    });
    expect(tabs.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: true,
      current: false,
      completed: false,
      target: "/owner/register/flyer",
    });
    expect(tabs.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: false,
      current: false,
      completed: false,
      target: "",
      catalogKind: "products",
    });
    expect(tabs.find((tab) => tab.id === "publish")).toMatchObject({
      enabled: false,
      current: false,
      completed: false,
      target: "",
    });

    const flyerTabs = businessRegistrationStepTabs({
      classification,
      details: completeDetails,
      plan: { planId: "commerce", billingPeriod: "monthly" },
      catalog: undefined,
      activeStep: "flyer",
    });

    expect(flyerTabs.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: true,
      current: true,
      completed: false,
      target: "/owner/register/flyer",
    });
    expect(flyerTabs.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: false,
      current: false,
      target: "",
    });
    expect(flyerTabs.find((tab) => tab.id === "publish")).toMatchObject({
      enabled: false,
      current: false,
      target: "",
    });

    const emptyCatalog = {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    const savedFlyerTabs = businessRegistrationStepTabs({
      classification,
      details: completeDetails,
      plan: { planId: "commerce", billingPeriod: "monthly" },
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      activeStep: "catalog",
    });

    expect(savedFlyerTabs.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: true,
      current: false,
      completed: true,
      target: "/owner/register/flyer",
    });
    expect(savedFlyerTabs.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: true,
      current: true,
      completed: false,
      target: "/owner/register/products",
    });
  });

  it("labels the catalog tab by plan and giro and omits it for Community", () => {
    const details = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const emptyCatalog = {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    const professional = businessRegistrationStepTabs({
      classification: {
        category: "professional",
        subcategory: "lawyer",
        categoryOther: null,
        subcategoryOther: null,
      },
      details,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      activeStep: "catalog",
    });

    const trades = businessRegistrationStepTabs({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      activeStep: "catalog",
    });

    const community = businessRegistrationStepTabs({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details,
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      activeStep: "flyer",
    });

    expect(professional.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: true,
      current: true,
      target: "/owner/register/services",
      catalogKind: "professional-services",
    });
    expect(trades.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: true,
      current: true,
      target: "/owner/register/services",
      catalogKind: "services",
    });
    expect(community.find((tab) => tab.id === "catalog")).toBeUndefined();

    renderWithProviders(
      <BusinessPlanScreen
        variant="mobile"
        category="professional"
        initialBillingPeriod="annual"
        tabs={professional}
        onSelectStep={() => {}}
      />,
    );
    expect(screen.getByTestId("business-step-tab-catalog").textContent).toContain(
      en.businessStepProfessional,
    );
    cleanup();

    renderWithProviders(
      <BusinessPlanScreen
        variant="mobile"
        category="trades"
        initialBillingPeriod="annual"
        tabs={trades}
        onSelectStep={() => {}}
      />,
    );
    expect(screen.getByTestId("business-step-tab-catalog").textContent).toContain(
      en.businessStepServices,
    );
  });

  it("inserts the flag-gated spot tab after the catalog and before publish", () => {
    const details = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const classification = {
      ...emptyClassification,
      category: "food" as const,
    };

    const plan = { planId: "commerce" as const, billingPeriod: "annual" as const };

    const emptyCatalog = {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    const catalog = {
      ...emptyCatalog,
      products: [
        {
          id: "product-1",
          name: "Cuernito",
          priceCents: 4000,
          description: "",
          ingredients: [],
          allergens: [],
          partCode: "",
          brand: "",
          condition: null,
          warranty: "",
          compatibility: [],
          ownsMedia: true,
        },
      ],
    };

    const withSpot = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: { ownsMedia: true },
      catalog,
      spotEnabled: true,
      activeStep: "spot",
    });

    const withoutSpot = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: { ownsMedia: true },
      catalog,
      activeStep: "spot",
    });

    const community = businessRegistrationStepTabs({
      classification,
      details,
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog,
      spotEnabled: true,
      activeStep: "spot",
    });

    expect(withSpot.map((tab) => tab.id)).toEqual([
      "category",
      "details",
      "plan",
      "flyer",
      "catalog",
      "spot",
      "publish",
    ]);
    expect(withSpot.find((tab) => tab.id === "spot")).toEqual({
      id: "spot",
      target: "/owner/register/spot",
      enabled: true,
      current: true,
      completed: false,
    });
    expect(withoutSpot.find((tab) => tab.id === "spot")).toBeUndefined();
    expect(community.find((tab) => tab.id === "spot")).toBeUndefined();

    const incompleteCatalog = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      spotEnabled: true,
      activeStep: "catalog",
    });

    expect(incompleteCatalog.find((tab) => tab.id === "spot")).toEqual({
      id: "spot",
      target: "",
      enabled: false,
      current: false,
      completed: false,
    });
  });

  it("gates the catalog and spot tabs behind the previous completed step", () => {
    const details = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const classification = {
      ...emptyClassification,
      category: "food" as const,
    };

    const plan = { planId: "commerce" as const, billingPeriod: "annual" as const };

    const emptyCatalog = {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    const product = {
      id: "product-1",
      name: "Cuernito",
      priceCents: 4000,
      description: "",
      ingredients: [],
      allergens: [],
      partCode: "",
      brand: "",
      condition: null,
      warranty: "",
      compatibility: [],
      ownsMedia: true,
    };

    expect(businessRegistrationFlyerComplete(undefined)).toBe(false);
    expect(businessRegistrationFlyerComplete({ ownsMedia: false })).toBe(false);
    expect(businessRegistrationFlyerComplete({ ownsMedia: true })).toBe(true);
    expect(
      businessRegistrationCatalogComplete({
        classification,
        plan,
        catalog: emptyCatalog,
      }),
    ).toBe(false);
    expect(
      businessRegistrationCatalogComplete({
        classification,
        plan,
        catalog: { ...emptyCatalog, products: [product] },
      }),
    ).toBe(true);
    expect(
      businessRegistrationCatalogComplete({
        classification: {
          category: "professional",
          subcategory: "lawyer",
          categoryOther: null,
          subcategoryOther: null,
        },
        plan: { planId: "trades", billingPeriod: "annual" },
        catalog: {
          ...emptyCatalog,
          services: [
            {
              id: "service-1",
              name: "Asesoría legal",
              description: "Contratos",
              modality: "in-person",
              priceCents: null,
            },
          ],
        },
      }),
    ).toBe(true);
    expect(
      businessRegistrationCatalogComplete({
        classification: {
          category: "trades",
          subcategory: "electrician",
          categoryOther: null,
          subcategoryOther: null,
        },
        plan: { planId: "trades", billingPeriod: "annual" },
        catalog: {
          ...emptyCatalog,
          workEntries: [
            {
              id: "work-1",
              title: "Instalación",
              description: "Tablero nuevo",
              serviceId: null,
            },
          ],
        },
      }),
    ).toBe(true);
    expect(
      businessRegistrationCatalogComplete({
        classification: { ...emptyClassification, category: "food" },
        plan: { planId: "community", billingPeriod: "annual" },
        catalog: { ...emptyCatalog, products: [product] },
      }),
    ).toBe(false);

    const afterPlan = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: undefined,
      catalog: undefined,
      spotEnabled: true,
      activeStep: "flyer",
    });

    expect(afterPlan.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: true,
      completed: false,
    });
    expect(afterPlan.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: false,
      target: "",
      completed: false,
    });
    expect(afterPlan.find((tab) => tab.id === "spot")).toMatchObject({
      enabled: false,
      target: "",
    });

    const afterFlyer = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
      spotEnabled: true,
      activeStep: "catalog",
    });

    expect(afterFlyer.find((tab) => tab.id === "flyer")).toMatchObject({
      enabled: true,
      completed: true,
    });
    expect(afterFlyer.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: true,
      completed: false,
      target: "/owner/register/products",
    });
    expect(afterFlyer.find((tab) => tab.id === "spot")).toMatchObject({
      enabled: false,
      target: "",
    });

    const afterCatalog = businessRegistrationStepTabs({
      classification,
      details,
      plan,
      flyer: { ownsMedia: true },
      catalog: { ...emptyCatalog, products: [product] },
      spotEnabled: true,
      activeStep: "spot",
    });

    expect(afterCatalog.find((tab) => tab.id === "catalog")).toMatchObject({
      enabled: true,
      completed: true,
      target: "/owner/register/products",
    });
    expect(afterCatalog.find((tab) => tab.id === "spot")).toMatchObject({
      enabled: true,
      target: "/owner/register/spot",
      completed: false,
    });
    expect(afterCatalog.find((tab) => tab.id === "publish")).toMatchObject({
      enabled: true,
      target: "/owner/register/publish",
    });
  });

  it("lets a selected plan open the flyer tab and navigate", () => {
    const classification = {
      ...emptyClassification,
      category: "food" as const,
    };

    const details = {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    };

    const tabs = businessRegistrationStepTabs({
      classification,
      details,
      plan: { planId: "commerce", billingPeriod: "annual" },
      catalog: undefined,
      activeStep: "plan",
    });

    const onSelectStep = vi.fn();

    renderWithProviders(
      <BusinessPlanScreen
        variant="mobile"
        category="food"
        initialBillingPeriod="annual"
        tabs={tabs}
        onSelectStep={onSelectStep}
      />,
    );

    fireEvent.click(screen.getByTestId("business-step-tab-flyer"));

    expect(onSelectStep).toHaveBeenCalledWith(tabs.find((tab) => tab.id === "flyer"));
  });

  it("renders clickable top tabs for enabled forms and blocks disabled ones", () => {
    const classification = {
      ...emptyClassification,
      category: "food" as const,
    };
    const tabs = businessRegistrationStepTabs({
      classification,
      catalog: undefined,
      activeStep: "category",
    });
    const onSelectStep = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        initialCategory="food"
        tabs={tabs}
        onSelectStep={onSelectStep}
      />,
    );

    const detailsTab = screen.getByTestId("business-step-tab-details");

    expect(screen.getByTestId("business-step-tab-category").getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(detailsTab.getAttribute("aria-disabled")).not.toBe("true");

    fireEvent.click(detailsTab);

    expect(onSelectStep).toHaveBeenCalledWith(tabs.find((tab) => tab.id === "details"));
  });

  it("does not navigate to the details tab before the category is complete", () => {
    const tabs = businessRegistrationStepTabs({
      classification: emptyClassification,
      catalog: undefined,
      activeStep: "category",
    });
    const onSelectStep = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen variant="mobile" tabs={tabs} onSelectStep={onSelectStep} />,
    );

    const detailsTab = screen.getByTestId("business-step-tab-details");

    expect(detailsTab.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(detailsTab);

    expect(onSelectStep).not.toHaveBeenCalled();
  });
});

describe("BusinessCategoryScreen", () => {
  it("renders the category grid and selects a plain category", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="mobile" onSubmit={onSubmit} />);

    expect(screen.getByText(en.businessCategoryTitle)).not.toBeNull();
    expect(screen.getByText(en.businessCategoryIntro)).not.toBeNull();
    expect(screen.getByTestId("business-category-food")).not.toBeNull();
    expect(screen.getByTestId("business-category-beverages")).not.toBeNull();
    expect(screen.queryByTestId("business-category-other")).toBeNull();
    expect(screen.queryByTestId("business-other-category")).toBeNull();

    fireEvent.click(screen.getByTestId("business-category-food"));
    expect(screen.getByTestId("business-category-food").getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByTestId("business-continue"));
    expect(onSubmit).toHaveBeenCalledWith({ category: "food" });
  });

  it("asks for a category when continuing without one", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="web" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(en.businessCategoryRequired);
  });

  it("opens the subcategory screen when choosing trades or professional services", () => {
    const onOpenSubcategory = vi.fn();
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        onSubmit={onSubmit}
        onOpenSubcategory={onOpenSubcategory}
      />,
    );

    fireEvent.click(screen.getByTestId("business-category-trades"));
    fireEvent.click(screen.getByTestId("business-category-professional"));

    expect(onOpenSubcategory.mock.calls).toEqual([["trades"], ["professional"]]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("emits draft changes when selecting a category", () => {
    const onDraftChange = vi.fn();
    renderWithProviders(<BusinessCategoryScreen variant="mobile" onDraftChange={onDraftChange} />);

    fireEvent.click(screen.getByTestId("business-category-food"));

    expect(onDraftChange).toHaveBeenLastCalledWith({ category: "food" });
  });

  it("emits the selected category before opening the subcategory step", () => {
    const onDraftChange = vi.fn();

    const onOpenSubcategory = vi.fn();

    renderWithProviders(
      <BusinessCategoryScreen
        variant="mobile"
        onDraftChange={onDraftChange}
        onOpenSubcategory={onOpenSubcategory}
      />,
    );

    fireEvent.click(screen.getByTestId("business-category-trades"));

    expect(onDraftChange).toHaveBeenCalledWith({ category: "trades" });
    expect(onOpenSubcategory).toHaveBeenCalledWith("trades");
  });

  it("ignores a legacy custom category in the draft", () => {
    renderWithProviders(<BusinessCategoryScreen variant="mobile" initialCategory="other" />);

    expect(screen.queryByTestId("business-category-other")).toBeNull();
    expect(screen.queryByTestId("business-other-category")).toBeNull();

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(screen.getByRole("alert").textContent).toContain(en.businessCategoryRequired);
  });
});

describe("BusinessSubcategoryScreen", () => {
  it("renders trades and submits a selected subcategory", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="tablet" category="trades" onSubmit={onSubmit} />,
    );

    expect(screen.getByText(en.businessTradeTitle)).not.toBeNull();
    expect(screen.getByTestId("business-subcategory-electrician")).not.toBeNull();
    expect(screen.queryByTestId("business-subcategory-other-trade")).toBeNull();

    fireEvent.click(screen.getByTestId("business-subcategory-electrician"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith({ subcategory: "electrician" });
  });

  it("renders professional services without legacy custom options", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="web" category="professional" onSubmit={onSubmit} />,
    );

    expect(screen.getByText(en.businessProfessionalTitle)).not.toBeNull();
    expect(screen.queryByTestId("business-subcategory-other-professional")).toBeNull();
    expect(screen.queryByTestId("business-other-subcategory")).toBeNull();

    fireEvent.click(screen.getByTestId("business-subcategory-lawyer"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith({ subcategory: "lawyer" });
  });

  it("shows an error when continuing without a subcategory", () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BusinessSubcategoryScreen variant="mobile" category="trades" onSubmit={onSubmit} />,
    );

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(en.businessSubcategoryRequired);
  });

  it("emits draft changes for the selected subtype", () => {
    const onDraftChange = vi.fn();

    renderWithProviders(
      <BusinessSubcategoryScreen
        variant="mobile"
        category="professional"
        onDraftChange={onDraftChange}
      />,
    );

    fireEvent.click(screen.getByTestId("business-subcategory-lawyer"));

    expect(onDraftChange).toHaveBeenLastCalledWith({ subcategory: "lawyer" });
  });

  it("hydrates a valid subtype and ignores a legacy custom one", () => {
    const first = renderWithProviders(
      <BusinessSubcategoryScreen variant="mobile" category="trades" initialSubcategory="plumber" />,
    );

    expect(screen.getByTestId("business-subcategory-plumber").getAttribute("aria-pressed")).toBe(
      "true",
    );

    first.unmount();

    renderWithProviders(
      <BusinessSubcategoryScreen
        variant="mobile"
        category="trades"
        initialSubcategory="other-trade"
      />,
    );

    expect(screen.queryByTestId("business-subcategory-other-trade")).toBeNull();

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(screen.getByRole("alert").textContent).toContain(en.businessSubcategoryRequired);
  });
});

describe("BusinessDetailsScreen", () => {
  function fillRequiredFields(): void {
    fireEvent.change(screen.getByTestId("business-name"), { target: { value: "Casa Rosa" } });
    fireEvent.change(screen.getByTestId("business-phone"), {
      target: { value: "4871078749" },
    });
    fireEvent.change(screen.getByTestId("business-address"), {
      target: { value: "Calle Hidalgo 214" },
    });
    fireEvent.click(screen.getByTestId("business-ownership"));
  }

  it("asks the 24-hour emergency question for service giros", () => {
    const onSubmit = vi.fn();

    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" category="trades" onSubmit={onSubmit} />,
      { locale: "es" },
    );

    expect(screen.getByText(es.businessEmergency24hQuestion)).not.toBeNull();
    expect(screen.queryByTestId("business-24h-service")).toBeNull();

    expect(screen.getByTestId("business-emergency-24h").getAttribute("role")).toBe("switch");
    fireEvent.click(screen.getByTestId("business-emergency-24h"));
    expect(screen.getByTestId("business-emergency-24h").getAttribute("aria-checked")).toBe("true");

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ offersEmergency24h: true, offers24hService: false }),
    );
  });

  it.each(["food", "beverages"] as const)(
    "asks the 24-hour service question for the %s commerce giro",
    (category) => {
      const onSubmit = vi.fn();

      renderWithProviders(
        <BusinessDetailsScreen variant="mobile" category={category} onSubmit={onSubmit} />,
        { locale: "es" },
      );

      expect(screen.getByText(es.business24hServiceQuestion)).not.toBeNull();
      expect(screen.queryByTestId("business-emergency-24h")).toBeNull();

      expect(screen.getByTestId("business-24h-service").getAttribute("role")).toBe("switch");
      fireEvent.click(screen.getByTestId("business-24h-service"));
      expect(screen.getByTestId("business-24h-service").getAttribute("aria-checked")).toBe("true");

      fillRequiredFields();
      fireEvent.click(screen.getByTestId("business-continue"));

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ offersEmergency24h: false, offers24hService: true }),
      );
    },
  );

  it("hides the 24-hour questions when the giro has no commerce or service kind", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" category="other" />);

    expect(screen.queryByTestId("business-emergency-24h")).toBeNull();
    expect(screen.queryByTestId("business-24h-service")).toBeNull();
  });

  it("groups the business details into rounded bordered section cards", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    for (const title of [
      en.businessSectionIdentity,
      en.businessSectionDetails,
      en.businessSectionHours,
      en.businessSectionService,
      en.businessSectionPermissions,
    ]) {
      expect(screen.getByText(title)).not.toBeNull();
    }

    for (const id of ["identity", "details", "hours", "service", "permissions"]) {
      const section = screen.getByTestId(`business-section-${id}`);
      const style = getComputedStyle(section);

      expect(style.borderRadius).not.toBe("");
      expect(style.backgroundColor).not.toBe("");
    }

    expect(screen.queryByTestId("business-section-details-divider")).toBeNull();
  });

  it("renders all business data fields and the logo and cover pickers", () => {
    const onPickLogo = vi.fn(async () => null);
    const onPickCover = vi.fn(async () => null);

    renderWithProviders(
      <BusinessDetailsScreen
        variant="mobile"
        onPickLogo={onPickLogo}
        onPickCover={onPickCover}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText(en.businessNameLabel)).not.toBeNull();
    expect(screen.getByText(en.phone)).not.toBeNull();
    expect(screen.getByText(en.whatsapp)).not.toBeNull();
    expect(screen.getByText(en.address)).not.toBeNull();
    expect(screen.getByText(en.businessScheduleLabel)).not.toBeNull();
    expect(screen.getByText(en.businessSpecialHoursLabel)).not.toBeNull();
    expect(screen.getByText(en.businessDeliveryQuestion)).not.toBeNull();
    expect(screen.getByText(en.businessOwnershipDeclaration)).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    expect(onPickLogo).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTestId("business-cover-upload"));
    expect(onPickCover).toHaveBeenCalledOnce();
  });

  it("defaults both phone inputs to Mexico and selects another country from the floating picker", async () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />, { locale: "es" });

    const phoneCountry = screen.getByTestId("business-phone-country");
    const whatsappCountry = screen.getByTestId("business-whatsapp-country");

    expect(phoneCountry.textContent).toContain("🇲🇽");
    expect(phoneCountry.textContent).toContain("+52");
    expect(whatsappCountry.textContent).toContain("+52");

    fireEvent.click(phoneCountry);

    const popover = await screen.findByTestId("business-country-popover");

    expect(popover.getAttribute("role")).toBe("dialog");
    expect(popover.getAttribute("aria-modal")).toBeNull();
    expect(screen.queryByTestId("business-country-backdrop")).toBeNull();
    expect(
      screen.getByTestId("business-country-scroll").classList.contains("hide-native-scrollbar"),
    ).toBe(true);
    expect(screen.getByTestId("business-country-scroll-thumb")).not.toBeNull();
    expect(screen.getByText("Estados Unidos")).not.toBeNull();

    fireEvent.click(screen.getByTestId("country-option-US"));

    expect(phoneCountry.textContent).toContain("🇺🇸");
    expect(phoneCountry.textContent).toContain("+1");
    expect(whatsappCountry.textContent).toContain("+52");
    await waitFor(() => expect(screen.queryByTestId("business-country-popover")).toBeNull());
  });

  it("closes the country picker from its close button and Escape", async () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const openPicker = async (): Promise<void> => {
      fireEvent.click(screen.getByTestId("business-phone-country"));
      await screen.findByTestId("business-country-popover");
    };

    await openPicker();
    fireEvent.click(screen.getByTestId("business-country-close"));
    await waitFor(() => expect(screen.queryByTestId("business-country-popover")).toBeNull());

    await openPicker();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("business-country-popover")).toBeNull());
  });

  it("filters country codes by accent-insensitive country name", async () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />, { locale: "es" });

    fireEvent.click(screen.getByTestId("business-phone-country"));

    const search = await screen.findByTestId("business-country-search");

    expect(search.getAttribute("placeholder")).toBe(es.businessCountrySearchPlaceholder);

    fireEvent.change(search, { target: { value: "peru" } });
    expect(screen.getByTestId("country-option-PE")).not.toBeNull();
    expect(screen.getByTestId("country-option-PE").textContent).toContain("🇵🇪");
    expect(screen.queryByTestId("country-option-MX")).toBeNull();
    expect(screen.queryByTestId("country-option-US")).toBeNull();

    fireEvent.change(search, { target: { value: "paises bajos" } });
    expect(screen.getByTestId("country-option-NL")).not.toBeNull();
    expect(screen.queryByTestId("country-option-PE")).toBeNull();

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByTestId("business-country-no-results").textContent).toBe(
      es.businessCountryNoResults,
    );

    fireEvent.change(search, { target: { value: "republica dominicana" } });
    fireEvent.click(screen.getByTestId("country-option-DO"));

    expect(screen.getByTestId("business-phone-country").textContent).toContain("+1");
    await waitFor(() => expect(screen.queryByTestId("business-country-popover")).toBeNull());
  });

  it("hydrates saved phone countries, schedules, special hours and delivery settings", () => {
    renderWithProviders(
      <BusinessDetailsScreen
        variant="mobile"
        initialValue={{
          name: "Casa Rosa",
          phone: "4871078749",
          phoneCountry: "US",
          whatsapp: "5551234567",
          whatsappCountry: "ES",
          address: "Calle Hidalgo 214",
          weeklyHours: [
            { day: 1, open: "08:00", close: "14:00" },
            { day: 1, open: "16:00", close: "20:00" },
          ],
          specialHours: [
            {
              date: "2026-12-25",
              label: "Navidad",
              closed: false,
              ranges: [
                { open: "09:00", close: "13:00" },
                { open: "17:00", close: "21:00" },
              ],
            },
          ],
          delivery: true,
          deliveryPricing: "paid",
          deliveryConditions: ["distance", "other"],
          deliveryConditionOther: "Foráneo",
          offersEmergency24h: false,
          offers24hService: false,
          ownsMedia: true,
        }}
      />,
    );

    expect((screen.getByTestId("business-phone") as HTMLInputElement).value).toBe("(487) 107 8749");
    expect(screen.getByTestId("business-phone-country").textContent).toContain("+1");
    expect((screen.getByTestId("business-whatsapp") as HTMLInputElement).value).toBe(
      "(555) 123 4567",
    );
    expect(screen.getByTestId("business-whatsapp-country").textContent).toContain("+34");
    expect((screen.getByTestId("business-hours-1-open-0") as HTMLInputElement).value).toBe(
      "8:00 AM",
    );
    expect((screen.getByTestId("business-hours-1-close-1") as HTMLInputElement).value).toBe(
      "8:00 PM",
    );
    expect((screen.getByTestId("business-special-label-0") as HTMLInputElement).value).toBe(
      "Navidad",
    );
    expect((screen.getByTestId("business-special-date-0") as HTMLInputElement).value).toBe(
      "12/25/2026",
    );
    expect((screen.getByTestId("business-special-open-0-0") as HTMLInputElement).value).toBe(
      "9:00 AM",
    );
    expect((screen.getByTestId("business-special-close-0-1") as HTMLInputElement).value).toBe(
      "9:00 PM",
    );
    expect(screen.getByTestId("business-delivery-pricing-paid").getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(
      screen.getByTestId("business-delivery-condition-distance").getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      (screen.getByTestId("business-delivery-condition-other-input") as HTMLInputElement).value,
    ).toBe("Foráneo");
  });

  it("formats dates and times by locale while storing canonical values", () => {
    const onSubmitEn = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmitEn} />);

    fillRequiredFields();

    fireEvent.click(screen.getByTestId("business-day-1"));
    expect((screen.getByTestId("business-hours-1-open-0") as HTMLInputElement).value).toBe(
      "9:00 AM",
    );
    expect(screen.getByTestId("business-hours-1-open-0").getAttribute("placeholder")).toBe(
      en.businessOpenTimePlaceholder,
    );
    fireEvent.click(screen.getByTestId("business-special-hours-add"));

    const dateEn = screen.getByTestId("business-special-date-0");
    expect(dateEn.getAttribute("placeholder")).toBe(en.businessSpecialHoursDatePlaceholder);
    expect(screen.getByTestId("business-special-open-0-0").getAttribute("placeholder")).toBe(
      en.businessOpenTimePlaceholder,
    );
    fireEvent.change(screen.getByTestId("business-special-label-0"), {
      target: { value: "Navidad" },
    });
    fireEvent.change(dateEn, { target: { value: "12/25/2026" } });
    fireEvent.change(screen.getByTestId("business-special-open-0-0"), {
      target: { value: "10:00 AM" },
    });
    fireEvent.change(screen.getByTestId("business-special-close-0-0"), {
      target: { value: "2:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmitEn).toHaveBeenCalledWith(
      expect.objectContaining({
        weeklyHours: [{ day: 1, open: "09:00", close: "18:00" }],
        specialHours: [
          {
            date: "2026-12-25",
            label: "Navidad",
            closed: false,
            ranges: [{ open: "10:00", close: "14:00" }],
          },
        ],
      }),
    );

    cleanup();

    const onSubmitEs = vi.fn();

    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmitEs} />, {
      locale: "es",
    });

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-day-2"));
    expect((screen.getByTestId("business-hours-2-open-0") as HTMLInputElement).value).toBe(
      "9:00 AM",
    );
    fireEvent.click(screen.getByTestId("business-special-hours-add"));

    const dateEs = screen.getByTestId("business-special-date-0");
    expect(dateEs.getAttribute("placeholder")).toBe(es.businessSpecialHoursDatePlaceholder);
    expect(screen.getByTestId("business-special-open-0-0").getAttribute("placeholder")).toBe(
      es.businessOpenTimePlaceholder,
    );
    fireEvent.change(screen.getByTestId("business-special-label-0"), {
      target: { value: "Navidad" },
    });
    fireEvent.change(dateEs, { target: { value: "25/12/2026" } });
    fireEvent.change(screen.getByTestId("business-special-open-0-0"), {
      target: { value: "4:00 PM" },
    });
    fireEvent.change(screen.getByTestId("business-special-close-0-0"), {
      target: { value: "8:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmitEs).toHaveBeenCalledWith(
      expect.objectContaining({
        weeklyHours: [{ day: 2, open: "09:00", close: "18:00" }],
        specialHours: [
          {
            date: "2026-12-25",
            label: "Navidad",
            closed: false,
            ranges: [{ open: "16:00", close: "20:00" }],
          },
        ],
      }),
    );
  });

  it("masks phone and WhatsApp inputs and strips non-digit characters", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const phone = screen.getByTestId("business-phone") as HTMLInputElement;
    const whatsapp = screen.getByTestId("business-whatsapp") as HTMLInputElement;

    fireEvent.change(phone, { target: { value: "abc4871078749xyz" } });
    expect(phone.value).toBe("(487) 107 8749");

    fireEvent.change(whatsapp, { target: { value: "48a7-10" } });
    expect(whatsapp.value).toBe("(487) 10");
  });

  it("sanitizes the business name so numbers and special characters cannot be entered", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const name = screen.getByTestId("business-name") as HTMLInputElement;

    fireEvent.change(name, { target: { value: "Casa Rosa 123!" } });

    expect(name.value).toBe("Casa Rosa ");
  });

  it("sizes the media inputs like the business detail screen on each variant", () => {
    expect(businessRegistrationMediaLayout("mobile")).toEqual({
      logoSize: 72,
      logoRounded: 20,
      coverHeight: 84,
    });
    expect(businessRegistrationMediaLayout("tablet")).toEqual({
      logoSize: 80,
      logoRounded: 20,
      coverHeight: 108,
    });
    expect(businessRegistrationMediaLayout("web")).toEqual({
      logoSize: 96,
      logoRounded: 24,
      coverHeight: 156,
    });
    expect(businessFlyerMediaLayout("mobile")).toEqual({
      width: "100%",
      height: 480,
      rounded: 24,
    });
    expect(businessFlyerMediaLayout("tablet")).toEqual({
      width: 260,
      height: 420,
      rounded: 24,
    });
    expect(businessFlyerMediaLayout("web")).toEqual({
      width: 347,
      height: 560,
      rounded: 24,
    });

    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    const mediaOverlay = screen.getByTestId("business-media-overlay");
    const logoOverlay = screen.getByTestId("business-logo-overlay");
    const logoInput = screen.getByTestId("business-logo-upload");
    const coverInput = screen.getByTestId("business-cover-upload");

    expect(getComputedStyle(mediaOverlay).position).toBe("relative");
    expect(getComputedStyle(mediaOverlay).width).toBe("100%");
    expect(getComputedStyle(logoOverlay).position).toBe("absolute");
    expect(logoOverlay.contains(logoInput)).toBe(true);
    expect(mediaOverlay.contains(coverInput)).toBe(true);
    expect(getComputedStyle(logoInput).width).toBe("72px");
    expect(getComputedStyle(logoInput).height).toBe("72px");
    expect(getComputedStyle(coverInput).width).toBe("100%");
    expect(getComputedStyle(coverInput).height).toBe("84px");
    cleanup();

    renderWithProviders(<BusinessDetailsScreen variant="web" />);
    expect(getComputedStyle(screen.getByTestId("business-logo-upload")).width).toBe("96px");
    expect(getComputedStyle(screen.getByTestId("business-logo-upload")).height).toBe("96px");
    expect(getComputedStyle(screen.getByTestId("business-cover-upload")).height).toBe("156px");
  });

  it("keeps the legal notice and its terms and privacy links visible below the checkbox", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const legal = screen.getByTestId("business-legal-text");

    expect(getComputedStyle(legal).flexGrow).toBe("0");
    expect(screen.getByText(en.termsAndConditions)).not.toBeNull();
    expect(screen.getByText(en.privacyNotice)).not.toBeNull();
  });

  it("fits every registration label to narrow screen widths", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 60 } as DOMRect);

    try {
      renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    } finally {
      rectSpy.mockRestore();
    }

    expect(
      getComputedStyle(screen.getByText(en.businessStepLabel(2, en.businessStepBusiness))).fontSize,
    ).toBe("9px");
    expect(getComputedStyle(screen.getByText(en.businessCoverUpload)).fontSize).toBe("9px");
    expect(getComputedStyle(screen.getByText(en.businessDeliveryQuestion)).fontSize).toBe("10px");
    expect(getComputedStyle(screen.getByText(en.businessOwnershipDeclaration)).fontSize).toBe(
      "10px",
    );
    expect(getComputedStyle(screen.getByText(en.businessNameLabel)).fontSize).toBe("10px");
  });

  it("centers the logo vertically over the cover on mobile while keeping it bottom-left on wider views", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);
    expect(getComputedStyle(screen.getByTestId("business-logo-overlay")).top).toBe("6px");
    expect(getComputedStyle(screen.getByTestId("business-logo-overlay")).left).toBe("8px");
    cleanup();

    renderWithProviders(<BusinessDetailsScreen variant="web" />);

    const webLogoOverlay = getComputedStyle(screen.getByTestId("business-logo-overlay"));

    expect(webLogoOverlay.bottom).toBe("8px");
    expect(webLogoOverlay.top).not.toBe("6px");
  });

  it("renders icon placeholders for the logo and cover inputs", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const logoInput = screen.getByTestId("business-logo-upload");
    const coverInput = screen.getByTestId("business-cover-upload");

    expect(logoInput.querySelector("svg")).not.toBeNull();
    expect(screen.queryByText(en.businessLogoUpload)).toBeNull();
    expect(coverInput.querySelector("svg")).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();
  });

  it("shows the selected logo and cover previews inside the media inputs", async () => {
    const onPickLogo = vi.fn(async () => ({
      uri: "data:image/webp;base64,LOGO",
      mimeType: "image/webp",
    }));

    const onPickCover = vi.fn(async () => ({
      uri: "data:image/webp;base64,COVER",
      mimeType: "image/webp",
    }));

    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" onPickLogo={onPickLogo} onPickCover={onPickCover} />,
    );

    expect(screen.getByTestId("business-logo-upload").querySelector("svg")).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    fireEvent.click(screen.getByTestId("business-cover-upload"));

    await waitFor(() => {
      const logoImage = screen.getByTestId("business-logo-upload").querySelector("img");

      expect(logoImage?.getAttribute("src")).toBe("data:image/webp;base64,LOGO");
      expect(logoImage?.getAttribute("alt")).toBe(en.businessLogoUpload);
    });

    await waitFor(() => {
      const coverImage = screen.getByTestId("business-cover-upload").querySelector("img");

      expect(coverImage?.getAttribute("src")).toBe("data:image/webp;base64,COVER");
      expect(coverImage?.getAttribute("alt")).toBe(en.businessCoverUpload);
    });
  });

  it("keeps the placeholder when the picker is cancelled and reports picker failures", async () => {
    const onPickLogo = vi.fn(async () => null);

    const onPickCover = vi.fn(async () => {
      throw new Error("picker failed");
    });

    renderWithProviders(
      <BusinessDetailsScreen variant="mobile" onPickLogo={onPickLogo} onPickCover={onPickCover} />,
    );

    fireEvent.click(screen.getByTestId("business-logo-upload"));
    await waitFor(() => expect(onPickLogo).toHaveBeenCalledOnce());
    expect(screen.getByTestId("business-logo-upload").querySelector("svg")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-cover-upload"));

    expect(await screen.findByText(en.businessMediaUploadError)).not.toBeNull();
    expect(screen.getByText(en.businessCoverUpload)).not.toBeNull();
  });

  it("lets the user define multiple working days and time ranges", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();

    fireEvent.click(screen.getByTestId("business-day-1"));
    expect((screen.getByTestId("business-hours-1-open-0") as HTMLInputElement).value).toBe(
      "9:00 AM",
    );
    expect((screen.getByTestId("business-hours-1-close-0") as HTMLInputElement).value).toBe(
      "6:00 PM",
    );

    fireEvent.change(screen.getByTestId("business-hours-1-open-0"), {
      target: { value: "8:00 AM" },
    });
    fireEvent.click(screen.getByTestId("business-hours-1-add"));
    expect((screen.getByTestId("business-hours-1-open-1") as HTMLInputElement).value).toBe(
      "6:00 PM",
    );
    expect((screen.getByTestId("business-hours-1-close-1") as HTMLInputElement).value).toBe(
      "4:00 AM",
    );
    fireEvent.change(screen.getByTestId("business-hours-1-close-1"), {
      target: { value: "8:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-day-2"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        weeklyHours: [
          { day: 1, open: "08:00", close: "18:00" },
          { day: 1, open: "18:00", close: "20:00" },
          { day: 2, open: "09:00", close: "18:00" },
        ],
      }),
    );
  });

  it("auto-completes time inputs while typing and on blur", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-day-1"));
    fireEvent.click(screen.getByTestId("business-day-2"));
    fireEvent.click(screen.getByTestId("business-day-3"));

    fireEvent.change(screen.getByTestId("business-hours-1-open-0"), {
      target: { value: "1830" },
    });
    expect((screen.getByTestId("business-hours-1-open-0") as HTMLInputElement).value).toBe(
      "6:30 PM",
    );
    fireEvent.change(screen.getByTestId("business-hours-1-close-0"), {
      target: { value: "930p" },
    });
    expect((screen.getByTestId("business-hours-1-close-0") as HTMLInputElement).value).toBe(
      "9:30 PM",
    );

    fireEvent.change(screen.getByTestId("business-hours-2-open-0"), {
      target: { value: "8" },
    });
    expect((screen.getByTestId("business-hours-2-open-0") as HTMLInputElement).value).toBe("8");
    fireEvent.blur(screen.getByTestId("business-hours-2-open-0"));
    expect((screen.getByTestId("business-hours-2-open-0") as HTMLInputElement).value).toBe(
      "8:00 AM",
    );

    fireEvent.change(screen.getByTestId("business-hours-3-open-0"), {
      target: { value: "10:30" },
    });
    expect((screen.getByTestId("business-hours-3-open-0") as HTMLInputElement).value).toBe(
      "10:30 AM",
    );
    fireEvent.change(screen.getByTestId("business-hours-3-close-0"), {
      target: { value: "8" },
    });
    fireEvent.blur(screen.getByTestId("business-hours-3-close-0"));
    expect((screen.getByTestId("business-hours-3-close-0") as HTMLInputElement).value).toBe(
      "8:00 PM",
    );
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        weeklyHours: [
          { day: 1, open: "18:30", close: "21:30" },
          { day: 2, open: "08:00", close: "18:00" },
          { day: 3, open: "10:30", close: "20:00" },
        ],
      }),
    );
  });

  it("adds and removes weekly ranges and shows a validation error for invalid times", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();

    fireEvent.click(screen.getByTestId("business-day-1"));
    fireEvent.click(screen.getByTestId("business-hours-1-add"));
    fireEvent.click(screen.getByTestId("business-hours-1-remove-1"));
    expect(screen.queryByTestId("business-hours-1-open-1")).toBeNull();

    fireEvent.change(screen.getByTestId("business-hours-1-open-0"), {
      target: { value: "25:00" },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessScheduleInvalid)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-hours-1-remove-0"));
    expect(screen.queryByTestId("business-hours-1-open-0")).toBeNull();
  });

  it("lets the user add special dates with custom hours or closed days", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-special-hours-add"));

    fireEvent.change(screen.getByTestId("business-special-label-0"), {
      target: { value: "Navidad" },
    });
    fireEvent.change(screen.getByTestId("business-special-date-0"), {
      target: { value: "12/25/2026" },
    });
    fireEvent.click(screen.getByTestId("business-special-closed-0"));
    expect(screen.queryByTestId("business-special-open-0-0")).toBeNull();

    fireEvent.click(screen.getByTestId("business-special-hours-add"));
    fireEvent.change(screen.getByTestId("business-special-label-1"), {
      target: { value: "Año nuevo" },
    });
    fireEvent.change(screen.getByTestId("business-special-date-1"), {
      target: { value: "01/01/2027" },
    });
    fireEvent.change(screen.getByTestId("business-special-open-1-0"), {
      target: { value: "10:00 AM" },
    });
    fireEvent.change(screen.getByTestId("business-special-close-1-0"), {
      target: { value: "2:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-special-remove-1-0"));
    expect(screen.queryByTestId("business-special-label-1")).toBeNull();
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        specialHours: [
          {
            date: "2026-12-25",
            label: "Navidad",
            closed: true,
            ranges: [{ open: "09:00", close: "18:00" }],
          },
        ],
      }),
    );
  });

  it("prefills the new range closing time from the previous range duration", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    fireEvent.click(screen.getByTestId("business-day-1"));
    fireEvent.change(screen.getByTestId("business-hours-1-close-0"), {
      target: { value: "10:00 AM" },
    });
    fireEvent.click(screen.getByTestId("business-hours-1-add"));

    expect((screen.getByTestId("business-hours-1-open-1") as HTMLInputElement).value).toBe(
      "10:00 AM",
    );
    expect((screen.getByTestId("business-hours-1-close-1") as HTMLInputElement).value).toBe(
      "11:00 AM",
    );
  });

  it("lets a special date hold several custom time ranges", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();

    fireEvent.click(screen.getByTestId("business-special-hours-add"));
    fireEvent.change(screen.getByTestId("business-special-label-0"), {
      target: { value: "Inventario" },
    });
    fireEvent.change(screen.getByTestId("business-special-date-0"), {
      target: { value: "11/02/2026" },
    });

    fireEvent.click(screen.getByTestId("business-special-add-hours-0"));
    expect((screen.getByTestId("business-special-open-0-1") as HTMLInputElement).value).toBe(
      "6:00 PM",
    );
    expect((screen.getByTestId("business-special-close-0-1") as HTMLInputElement).value).toBe(
      "3:00 AM",
    );
    fireEvent.change(screen.getByTestId("business-special-open-0-1"), {
      target: { value: "4:00 PM" },
    });
    fireEvent.change(screen.getByTestId("business-special-close-0-1"), {
      target: { value: "8:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-special-remove-0-0"));
    expect((screen.getByTestId("business-special-open-0-0") as HTMLInputElement).value).toBe(
      "4:00 PM",
    );
    expect((screen.getByTestId("business-special-close-0-0") as HTMLInputElement).value).toBe(
      "8:00 PM",
    );

    fireEvent.click(screen.getByTestId("business-special-add-hours-0"));
    expect((screen.getByTestId("business-special-open-0-1") as HTMLInputElement).value).toBe(
      "8:00 PM",
    );
    expect((screen.getByTestId("business-special-close-0-1") as HTMLInputElement).value).toBe(
      "12:00 AM",
    );
    fireEvent.change(screen.getByTestId("business-special-close-0-1"), {
      target: { value: "10:00 PM" },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        specialHours: [
          {
            date: "2026-11-02",
            label: "Inventario",
            closed: false,
            ranges: [
              { open: "16:00", close: "20:00" },
              { open: "20:00", close: "22:00" },
            ],
          },
        ],
      }),
    );
  });

  it("keeps the special-hours time range in normal flow inside the card", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    fireEvent.click(screen.getByTestId("business-special-hours-add"));

    for (const testID of [
      "business-special-label-0",
      "business-special-date-0",
      "business-special-open-0-0",
      "business-special-close-0-0",
    ]) {
      const input = screen.getByTestId(testID);
      const style = getComputedStyle(input);

      expect(style.minWidth).toBe("0px");
      expect(style.maxWidth).not.toBe("none");
    }

    expect(getComputedStyle(screen.getByTestId("business-special-label-0")).width).toBe("100%");
    expect(getComputedStyle(screen.getByTestId("business-special-date-0")).width).toBe("100%");
    expect(getComputedStyle(screen.getByTestId("business-special-closed-0")).minHeight).toBe(
      "28px",
    );
    expect(getComputedStyle(screen.getByTestId("business-special-closed-0")).alignItems).toBe(
      "center",
    );
    expect(getComputedStyle(screen.getByTestId("business-ownership")).alignItems).toBe(
      "flex-start",
    );

    const timeRange = screen.getByTestId("business-special-range-0-0");
    const timeRangeStyle = getComputedStyle(timeRange);
    expect(timeRangeStyle.width).toBe("100%");
    expect(timeRangeStyle.maxWidth).toBe("100%");
    expect(timeRangeStyle.minWidth).toBe("0px");
    expect(timeRangeStyle.flexGrow).not.toBe("1");
    expect(timeRangeStyle.flexBasis).not.toBe("0%");

    const rangeRow = screen.getByTestId("business-special-range-row-0-0");
    const rangeWrapper = timeRange.parentElement;
    expect(rangeWrapper).not.toBeNull();
    expect(getComputedStyle(rangeWrapper as Element).flexGrow).toBe("1");
    expect(getComputedStyle(rangeWrapper as Element).minWidth).toBe("0px");
    expect(rangeRow.contains(timeRange)).toBe(true);
    expect(rangeRow.contains(screen.getByTestId("business-special-remove-0-0"))).toBe(true);

    const rangesContainer = rangeRow.parentElement;
    expect(rangesContainer).not.toBeNull();
    expect(getComputedStyle(rangesContainer as Element).flexDirection).toBe("column");

    const card = rangesContainer?.parentElement;
    expect(card).not.toBeNull();
    expect(getComputedStyle(card as Element).flexDirection).toBe("column");

    fireEvent.click(screen.getByTestId("business-special-closed-0"));
    expect(screen.queryByTestId("business-special-range-row-0-0")).toBeNull();

    const closedRemove = screen.getByTestId("business-special-remove-0");
    fireEvent.click(closedRemove);
    expect(screen.queryByTestId("business-special-label-0")).toBeNull();
  });

  it("uses a tighter gap between the service switches", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" category="food" />);

    const section = screen.getByTestId("business-section-service");
    const content = section.lastElementChild;

    expect(content).not.toBeNull();
    expect(getComputedStyle(content as Element).gap).toBe("4px");
  });

  it("keeps the weekday buttons on a single line", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    const row = screen.getByTestId("business-day-row");
    const rowStyle = getComputedStyle(row);

    expect(rowStyle.flexWrap).toBe("nowrap");

    for (const day of [1, 2, 3, 4, 5, 6, 0]) {
      const buttonStyle = getComputedStyle(screen.getByTestId(`business-day-${day}`));

      expect(buttonStyle.flexGrow).toBe("1");
      expect(buttonStyle.minWidth).toBe("0px");
    }
  });

  it("keeps the time range flexible beside the remove button in the weekly schedule", () => {
    renderWithProviders(<BusinessDetailsScreen variant="mobile" />);

    fireEvent.click(screen.getByTestId("business-day-1"));

    const flexibleRow = screen.getByTestId("business-hours-1-range-row-0");
    const timeRange = screen.getByTestId("business-hours-1-range-0");

    expect(getComputedStyle(flexibleRow).flexGrow).toBe("1");
    expect(getComputedStyle(flexibleRow).minWidth).toBe("0px");
    expect(getComputedStyle(timeRange).flexGrow).not.toBe("1");
    expect(getComputedStyle(timeRange).width).toBe("100%");
  });

  it("validates special dates and shows an error for invalid entries", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-special-hours-add"));
    fireEvent.change(screen.getByTestId("business-special-label-0"), {
      target: { value: "Navidad" },
    });
    fireEvent.change(screen.getByTestId("business-special-date-0"), {
      target: { value: "02/30/2026" },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessSpecialHoursInvalid)).not.toBeNull();
  });

  it("shows delivery pricing options and conditions when home delivery is enabled", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    expect(screen.getByText(en.businessDeliveryQuestion)).not.toBeNull();
    expect(screen.queryByTestId("business-delivery-options")).toBeNull();

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-delivery"));

    expect(screen.getByTestId("business-delivery-options")).not.toBeNull();
    expect(screen.getByTestId("business-delivery-pricing-free").getAttribute("aria-checked")).toBe(
      "true",
    );

    fireEvent.click(screen.getByTestId("business-delivery-pricing-paid"));
    expect(screen.getByTestId("business-delivery-pricing-paid").getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.getByText(en.businessDeliveryConditionsLabel)).not.toBeNull();
    expect(
      getComputedStyle(screen.getByTestId("business-delivery-condition-distance")).minHeight,
    ).toBe("28px");

    fireEvent.click(screen.getByTestId("business-delivery-condition-distance"));
    fireEvent.click(screen.getByTestId("business-delivery-condition-other"));
    fireEvent.change(screen.getByTestId("business-delivery-condition-other-input"), {
      target: { value: "  Pedidos foráneos  " },
    });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        delivery: true,
        deliveryPricing: "paid",
        deliveryConditions: ["distance", "other"],
        deliveryConditionOther: "Pedidos foráneos",
      }),
    );
  });

  it("requires at least one condition when delivery has an extra cost", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="mobile" onSubmit={onSubmit} />);

    fillRequiredFields();
    fireEvent.click(screen.getByTestId("business-delivery"));
    fireEvent.click(screen.getByTestId("business-delivery-pricing-paid"));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessDeliveryConditionsRequired)).not.toBeNull();
  });

  it("validates required fields, phone format and ownership", () => {
    const onSubmit = vi.fn();
    renderWithProviders(<BusinessDetailsScreen variant="web" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText(en.requiredField).length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-phone"), { target: { value: "12" } });
    fireEvent.change(screen.getByTestId("business-whatsapp"), { target: { value: "12" } });
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(screen.getByText(en.businessPhoneInvalid)).not.toBeNull();
    expect(screen.getByText(en.businessWhatsappInvalid)).not.toBeNull();
  });

  it("submits trimmed valid details and invokes legal links", () => {
    const onSubmit = vi.fn();
    const onTerms = vi.fn();
    const onPrivacy = vi.fn();
    renderWithProviders(
      <BusinessDetailsScreen
        variant="tablet"
        onSubmit={onSubmit}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
      />,
    );

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "  Desayunos Casa Rosa  " },
    });
    fireEvent.change(screen.getByTestId("business-phone"), {
      target: { value: "487 107 8749" },
    });
    fireEvent.change(screen.getByTestId("business-whatsapp"), {
      target: { value: "487 107 8749" },
    });
    fireEvent.change(screen.getByTestId("business-address"), {
      target: { value: "  Calle Hidalgo 214, Centro  " },
    });
    fireEvent.click(screen.getByTestId("business-delivery"));
    fireEvent.click(screen.getByTestId("business-ownership"));
    fireEvent.click(screen.getByText(en.termsAndConditions));
    fireEvent.click(screen.getByText(en.privacyNotice));
    fireEvent.click(screen.getByTestId("business-continue"));

    expect(onTerms).toHaveBeenCalledOnce();
    expect(onPrivacy).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Desayunos Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "4871078749",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214, Centro",
      weeklyHours: [],
      specialHours: [],
      delivery: true,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    });
  });

  it("emits draft changes as fields and toggles change and hydrates initial values", () => {
    const onDraftChange = vi.fn();

    renderWithProviders(
      <BusinessDetailsScreen
        variant="mobile"
        initialValue={{
          name: "Casa Rosa",
          phone: "",
          whatsapp: "",
          address: "Calle Hidalgo 214",
          offersEmergency24h: false,
          offers24hService: false,
          ownsMedia: true,
        }}
        onDraftChange={onDraftChange}
      />,
    );

    expect((screen.getByTestId("business-name") as HTMLInputElement).value).toBe("Casa Rosa");
    expect((screen.getByTestId("business-address") as HTMLInputElement).value).toBe(
      "Calle Hidalgo 214",
    );

    fireEvent.change(screen.getByTestId("business-phone"), {
      target: { value: "487 107 8749" },
    });

    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    });

    fireEvent.click(screen.getByTestId("business-delivery"));

    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: true,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      offersEmergency24h: false,
      offers24hService: false,
      ownsMedia: true,
    });
  });
});

describe("BusinessFlyerScreen", () => {
  const flyer = {
    uri: "data:image/webp;base64,FLYER",
    mimeType: "image/webp",
  };
  const replacement = {
    uri: "data:image/webp;base64,REPLACEMENT",
    mimeType: "image/webp",
  };

  it("renders the flyer copy, placeholder, ownership declaration and legal links", () => {
    const onTerms = vi.fn();
    const onPrivacy = vi.fn();

    renderWithProviders(
      <BusinessFlyerScreen variant="mobile" onTerms={onTerms} onPrivacy={onPrivacy} />,
    );

    expect(screen.getByText(en.businessFlyerTitle)).not.toBeNull();
    expect(screen.getByText(en.businessFlyerIntro)).not.toBeNull();
    expect(screen.getByText(en.businessFlyerFormatHint)).not.toBeNull();
    expect(screen.getByText("Step 4 of 4 · Flyer")).not.toBeNull();
    expect(screen.getByTestId("business-flyer-upload").querySelector("svg")).not.toBeNull();
    expect(screen.getByTestId("business-flyer-change").textContent).toContain(
      en.businessFlyerUpload,
    );
    expect(screen.getByTestId("business-flyer-ownership").getAttribute("aria-checked")).toBe(
      "false",
    );
    expect(screen.getByTestId("business-flyer-legal-text").textContent).toContain(
      en.termsAndConditions,
    );
    expect(screen.getByTestId("business-flyer-submit").textContent).toContain(en.businessFlyerSave);

    fireEvent.click(screen.getByText(en.termsAndConditions));
    fireEvent.click(screen.getByText(en.privacyNotice));

    expect(onTerms).toHaveBeenCalledOnce();
    expect(onPrivacy).toHaveBeenCalledOnce();
  });

  it("picks a flyer, shows the preview and replaces it with another image", async () => {
    const onPickFlyer = vi.fn().mockResolvedValueOnce(flyer).mockResolvedValueOnce(replacement);

    renderWithProviders(<BusinessFlyerScreen variant="mobile" onPickFlyer={onPickFlyer} />);

    fireEvent.click(screen.getByTestId("business-flyer-upload"));

    await waitFor(() =>
      expect(
        screen.getByTestId("business-flyer-upload").querySelector("img")?.getAttribute("src"),
      ).toBe(flyer.uri),
    );
    expect(screen.getByTestId("business-flyer-change").textContent).toContain(
      en.businessFlyerChangeImage,
    );

    fireEvent.click(screen.getByTestId("business-flyer-change"));

    await waitFor(() =>
      expect(
        screen.getByTestId("business-flyer-upload").querySelector("img")?.getAttribute("src"),
      ).toBe(replacement.uri),
    );
    expect(onPickFlyer).toHaveBeenCalledTimes(2);
  });

  it("keeps the placeholder when the picker is cancelled and reports picker failures", async () => {
    const onPickFlyer = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error("picker failed"));

    renderWithProviders(<BusinessFlyerScreen variant="mobile" onPickFlyer={onPickFlyer} />);

    fireEvent.click(screen.getByTestId("business-flyer-upload"));

    await waitFor(() => expect(onPickFlyer).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("business-flyer-upload").querySelector("svg")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-flyer-change"));

    expect(await screen.findByText(en.businessMediaUploadError)).not.toBeNull();
    expect(screen.getByTestId("business-flyer-upload").querySelector("svg")).not.toBeNull();
  });

  it("requires the flyer image and ownership declaration before submitting", async () => {
    const onSubmit = vi.fn();
    const onDraftChange = vi.fn();
    const onPickFlyer = vi.fn(async () => flyer);

    renderWithProviders(
      <BusinessFlyerScreen
        variant="mobile"
        onPickFlyer={onPickFlyer}
        onDraftChange={onDraftChange}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByTestId("business-flyer-submit"));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessFlyerRequired)).not.toBeNull();
    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-flyer-upload"));

    await waitFor(() => expect(onPickFlyer).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.queryByText(en.businessFlyerRequired)).toBeNull());
    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-flyer-ownership"));

    expect(onDraftChange).toHaveBeenLastCalledWith({ ownsMedia: true });
    expect(screen.getByTestId("business-flyer-ownership").getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.queryByText(en.businessOwnershipRequired)).toBeNull();

    fireEvent.click(screen.getByTestId("business-flyer-submit"));

    expect(onSubmit).toHaveBeenCalledWith({ flyer, ownsMedia: true });
  });

  it("hydrates the ownership declaration and renders the filled flyer", () => {
    renderWithProviders(
      <BusinessFlyerScreen variant="tablet" initialFlyer={flyer} initialOwnsMedia />,
    );

    expect(screen.getByTestId("business-flyer-ownership").getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(
      screen.getByTestId("business-flyer-upload").querySelector("img")?.getAttribute("src"),
    ).toBe(flyer.uri);
    expect(screen.getByTestId("business-flyer-change").textContent).toContain(
      en.businessFlyerChangeImage,
    );
  });
});

describe("BusinessPlanScreen", () => {
  it("renders the three plan cards with the annual recommended plan and legal note", () => {
    renderWithProviders(<BusinessPlanScreen variant="mobile" category="trades" />);

    expect(screen.getByTestId("business-plan-screen")).not.toBeNull();
    expect(screen.getByText(en.businessPlanTitle)).not.toBeNull();
    expect(screen.getByTestId("business-plan-billing-annual").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByTestId("business-plan-billing-monthly").getAttribute("aria-pressed")).toBe(
      "false",
    );

    for (const planId of ["community", "trades", "commerce"]) {
      expect(screen.getByTestId(`business-plan-card-${planId}`)).not.toBeNull();
    }

    expect(screen.getByTestId("business-plan-recommended-trades")).not.toBeNull();
    expect(screen.queryByTestId("business-plan-recommended-community")).toBeNull();
    expect(screen.getByText("$990")).not.toBeNull();
    expect(screen.getByText("$1,490")).not.toBeNull();
    expect(screen.getAllByText("$99/month").length).toBeGreaterThan(0);
    expect(screen.getAllByText(en.businessPlanAnnualSavings)).toHaveLength(2);
    expect(screen.getByText(en.businessPlanLegalNotice)).not.toBeNull();
    expect(screen.getByTestId("business-plan-cta-community").textContent).toContain(
      en.businessPlanStartFree,
    );
    expect(screen.getByTestId("business-plan-cta-trades").textContent).toContain(
      en.businessPlanChoose("Trades & Services"),
    );
  });

  it("recommends the plan that matches the selected giro", () => {
    const { rerender } = renderWithProviders(
      <BusinessPlanScreen variant="mobile" category="food" />,
    );

    expect(screen.getByTestId("business-plan-recommended-commerce")).not.toBeNull();
    expect(screen.queryByTestId("business-plan-recommended-trades")).toBeNull();

    rerender(<BusinessPlanScreen variant="mobile" category="other" />);

    expect(screen.getByTestId("business-plan-recommended-community")).not.toBeNull();
  });

  it("switches to monthly prices and submits the chosen plan with the billing period", () => {
    const onBillingPeriodChange = vi.fn();
    const onSubmit = vi.fn();

    renderWithProviders(
      <BusinessPlanScreen
        variant="web"
        category="trades"
        initialBillingPeriod="annual"
        onBillingPeriodChange={onBillingPeriodChange}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByTestId("business-plan-billing-monthly"));

    expect(onBillingPeriodChange).toHaveBeenCalledWith("monthly");
    expect(screen.getByTestId("business-plan-billing-monthly").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByText("$99")).not.toBeNull();
    expect(screen.queryByText(en.businessPlanAnnualSavings)).toBeNull();

    fireEvent.click(screen.getByTestId("business-plan-cta-trades"));

    expect(onSubmit).toHaveBeenCalledWith({ planId: "trades", billingPeriod: "monthly" });
  });

  it("hydrates the saved billing period", () => {
    renderWithProviders(
      <BusinessPlanScreen variant="mobile" category="trades" initialBillingPeriod="monthly" />,
    );

    expect(screen.getByTestId("business-plan-billing-monthly").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByText("$149")).not.toBeNull();
  });

  it("keeps the plan card features in normal flow so they do not collapse over the CTA", () => {
    renderWithProviders(<BusinessPlanScreen variant="web" category="trades" />);

    const features = screen.getByTestId("business-plan-features-community");
    const cta = screen.getByTestId("business-plan-cta-community");

    expect(window.getComputedStyle(features).flexGrow).toBe("0");
    expect(
      window.getComputedStyle(screen.getByTestId("business-plan-name-community")).flexGrow,
    ).toBe("0");
    expect(
      window.getComputedStyle(screen.getByTestId("business-plan-audience-community")).flexGrow,
    ).toBe("0");
    expect(features.compareDocumentPosition(cta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("omits the free currency label and keeps the billing period next to paid prices", () => {
    renderWithProviders(<BusinessPlanScreen variant="web" category="trades" />);

    expect(screen.queryByText("MXN")).toBeNull();
    expect(screen.queryByTestId("business-plan-period-community")).toBeNull();

    const price = screen.getByTestId("business-plan-price-trades");
    const period = screen.getByTestId("business-plan-period-trades");

    expect(getComputedStyle(price).flexGrow).toBe("0");
    expect(getComputedStyle(period).flexGrow).toBe("0");
    expect(price.closest('[data-testid="business-plan-card-trades"]')?.contains(period)).toBe(true);
  });

  it("fits the plan selection texts to narrow screen widths", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 60 } as DOMRect);

    try {
      renderWithProviders(<BusinessPlanScreen variant="mobile" category="trades" />);

      expect(getComputedStyle(screen.getByText(en.businessPlanTitle)).fontSize).toBe("16px");
      expect(getComputedStyle(screen.getByTestId("business-plan-name-community")).fontSize).toBe(
        "14px",
      );
      expect(
        getComputedStyle(screen.getByTestId("business-plan-audience-community")).fontSize,
      ).toBe("10px");
      expect(
        Number.parseFloat(
          getComputedStyle(screen.getByTestId("business-plan-price-commerce")).fontSize,
        ),
      ).toBeLessThan(30);
      expect(getComputedStyle(screen.getByText(en.businessPlanLegalNotice)).fontSize).toBe("10px");
      expect(getComputedStyle(screen.getByText(en.businessPlanCompare)).fontSize).toBe("10px");
      expect(
        getComputedStyle(screen.getAllByText(en.businessPlanAnnualSavings)[0] as HTMLElement)
          .fontSize,
      ).toBe("10px");
    } finally {
      rectSpy.mockRestore();
    }
  });

  it("requests the compare route from every view variant", () => {
    for (const variant of ["mobile", "tablet", "web"] as const) {
      const onCompare = vi.fn();

      renderWithProviders(
        <BusinessPlanScreen variant={variant} category="trades" onCompare={onCompare} />,
      );

      fireEvent.click(screen.getByTestId("business-plan-compare-open"));

      expect(onCompare).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });
});

describe("BusinessComparePlansScreen", () => {
  it("renders the full comparison table on its own route for every view variant", () => {
    for (const variant of ["mobile", "tablet", "web"] as const) {
      renderWithProviders(<BusinessComparePlansScreen variant={variant} />);

      expect(screen.getByTestId("business-plan-compare-screen")).not.toBeNull();
      expect(screen.getByText(en.businessPlanCompareTitle)).not.toBeNull();
      expect(screen.getByText(en.businessPlanCompareUsage)).not.toBeNull();
      expect(screen.getByText(en.businessPlanCompareBilling)).not.toBeNull();
      expect(screen.getByTestId("business-plan-compare-businesses-community").textContent).toBe(
        "1",
      );
      expect(screen.getByTestId("business-plan-compare-businesses-trades").textContent).toBe("3");
      expect(screen.getByTestId("business-plan-compare-businesses-commerce").textContent).toBe(
        "10",
      );
      expect(screen.getByTestId("business-plan-compare-services-trades").textContent).toBe("30");
      expect(screen.getByTestId("business-plan-compare-services-community").textContent).toBe(
        en.businessPlanCompareNotIncluded,
      );
      expect(screen.getByTestId("business-plan-compare-products-commerce").textContent).toBe("50");
      expect(screen.getByTestId("business-plan-compare-workGallery-trades").textContent).toBe("90");
      expect(screen.getByTestId("business-plan-compare-carousel-commerce").textContent).toBe("3");
      expect(screen.getByTestId("business-plan-compare-support-trades").textContent).toBe(
        en.businessPlanCompareSupportTrades,
      );
      expect(screen.getByTestId("business-plan-compare-annualPrice-commerce").textContent).toBe(
        "$1,490",
      );
      cleanup();
    }
  });

  it("keeps single-word plan headers on one line in mobile comparison tables", () => {
    renderWithProviders(<BusinessComparePlansScreen variant="mobile" />);

    const header = screen.getByTestId("business-plan-compare-header-community");
    const labelHeader = screen.getByTestId("business-plan-compare-header-label");

    expect(getComputedStyle(header).whiteSpace).toBe("nowrap");
    expect(getComputedStyle(labelHeader).flexGrow).toBe("1.5");
  });

  it("fits the compare plans route texts to narrow screen widths", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 60 } as DOMRect);

    try {
      renderWithProviders(<BusinessComparePlansScreen variant="mobile" />);

      expect(getComputedStyle(screen.getByTestId("business-plan-compare-title")).fontSize).toBe(
        "16px",
      );
      expect(getComputedStyle(screen.getByText(en.businessPlanCompareReceipt)).fontSize).toBe(
        "9px",
      );
    } finally {
      rectSpy.mockRestore();
    }
  });
});

const emptyProduct = {
  id: "product-1",
  name: "",
  priceCents: 0,
  description: "",
  ingredients: [],
  allergens: [],
  partCode: "",
  brand: "",
  condition: null,
  warranty: "",
  compatibility: [],
  ownsMedia: false,
};

describe("BusinessProductsScreen", () => {
  it("renders products, quota, edit/add actions and the disabled publish action", () => {
    const onAdd = vi.fn();
    const onEdit = vi.fn();

    renderWithProviders(
      <BusinessProductsScreen
        variant="mobile"
        quota={50}
        products={[
          { ...emptyProduct, id: "p1", name: "Cuernito", priceCents: 4000 },
          { ...emptyProduct, id: "p2", name: "Sándwich", priceCents: 2500 },
          { ...emptyProduct, id: "p3", name: "Hot cakes (3 pz)", priceCents: 3000 },
        ]}
        onAdd={onAdd}
        onEdit={onEdit}
      />,
    );

    expect(screen.getAllByText(en.businessProductsTitle)).toHaveLength(1);
    expect(screen.getByTestId("business-products-quota").textContent).toBe("3 of 50");
    expect(screen.getByTestId("business-product-row-p1").textContent).toContain("$40.00");
    expect(screen.getByTestId("business-product-row-p2").textContent).toContain("Sándwich");
    expect(screen.getByTestId("business-products-screen")).not.toBeNull();
    expect(screen.getByTestId("business-products-publish").getAttribute("aria-disabled")).toBe(
      "true",
    );

    fireEvent.click(screen.getByTestId("business-product-edit-p2"));
    expect(onEdit).toHaveBeenCalledWith("p2");

    fireEvent.click(screen.getByTestId("business-products-add"));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("renders the empty state and disables adding at the quota", () => {
    renderWithProviders(
      <BusinessProductsScreen variant="web" quota={1} products={[]} onAdd={() => {}} />,
    );

    expect(screen.getByText(en.businessCatalogEmptyProducts)).not.toBeNull();
    expect(screen.getByTestId("business-products-add").getAttribute("aria-disabled")).not.toBe(
      "true",
    );
    cleanup();

    renderWithProviders(
      <BusinessProductsScreen
        variant="web"
        quota={1}
        products={[{ ...emptyProduct, name: "Cuernito", priceCents: 4000 }]}
        onAdd={() => {}}
        onPublish={() => {}}
      />,
    );

    expect(screen.getByText(en.businessCatalogQuotaReached(1))).not.toBeNull();
    expect(screen.getByTestId("business-products-add").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByTestId("business-products-publish").getAttribute("aria-disabled")).not.toBe(
      "true",
    );
  });
});

describe("BusinessProductFormScreen", () => {
  it("renders the food template, photos, custom fields and saves the form", async () => {
    const onSave = vi.fn();
    const onPickPhoto = vi
      .fn()
      .mockResolvedValueOnce({ uri: "data:image/webp;base64,PHOTO", mimeType: "image/webp" });

    renderWithProviders(
      <BusinessProductFormScreen
        variant="mobile"
        category="food"
        planId="commerce"
        onPickPhoto={onPickPhoto}
        onSave={onSave}
      />,
    );

    expect(screen.queryByTestId("business-product-template")).toBeNull();
    expect(screen.queryByText(/^Template:/)).toBeNull();
    expect(screen.getByTestId("business-product-price").getAttribute("placeholder")).toBe("$ 0.00");
    expect(screen.getByTestId("business-product-description").tagName).toBe("TEXTAREA");
    expect(window.getComputedStyle(screen.getByTestId("business-product-description")).resize).toBe(
      "none",
    );
    expect(screen.getByLabelText(en.businessProductDescription)).not.toBeNull();
    expect(screen.getByTestId("business-product-ingredient-options")).not.toBeNull();
    expect(
      screen
        .getByTestId("business-product-ingredient-options")
        .compareDocumentPosition(screen.getByTestId("business-product-ingredients-add")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getAllByTestId(/^business-product-ingredient-\d+$/).length,
    ).toBeGreaterThanOrEqual(20);

    fireEvent.click(screen.getByTestId("business-product-save"));
    expect(screen.getByText(en.businessProductNameRequired)).not.toBeNull();
    expect(screen.getByText(en.businessProductPriceRequired)).not.toBeNull();
    expect(screen.getByText(en.businessOwnershipRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-product-name"), {
      target: { value: "  Hot cakes (3 pz) " },
    });
    fireEvent.change(screen.getByTestId("business-product-price"), {
      target: { value: "$30.00" },
    });
    fireEvent.blur(screen.getByTestId("business-product-price"));
    fireEvent.change(screen.getByTestId("business-product-description"), {
      target: { value: "  Miel maple y almendras " },
    });

    fireEvent.click(screen.getByTestId("business-product-ingredients-add"));
    fireEvent.change(screen.getByTestId("business-product-ingredients-input"), {
      target: { value: "Harina de trigo" },
    });
    fireEvent.click(screen.getByTestId("business-product-ingredients-confirm"));
    expect(screen.getByTestId("business-product-ingredients-item-0").textContent).toContain(
      "Harina de trigo",
    );
    fireEvent.click(screen.getByTestId("business-product-ingredient-0"));
    fireEvent.click(screen.getByTestId("business-product-allergen-gluten"));

    fireEvent.click(screen.getByTestId("business-product-photos-add"));
    await vi.waitFor(() =>
      expect(
        screen
          .getByTestId("business-product-photos-preview-0")
          .querySelector("img")
          ?.getAttribute("src"),
      ).toBe("data:image/webp;base64,PHOTO"),
    );

    fireEvent.click(screen.getByTestId("business-product-ownership"));
    expect(screen.getByTestId("business-product-ownership").getAttribute("aria-checked")).toBe(
      "true",
    );

    fireEvent.click(screen.getByTestId("business-product-save"));

    expect(onSave).toHaveBeenCalledWith({
      id: expect.stringMatching(/^product-/),
      name: "Hot cakes (3 pz)",
      priceCents: 3000,
      description: "Miel maple y almendras",
      ingredients: ["Harina de trigo", en.businessProductIngredientOptions[0]],
      allergens: ["gluten"],
      partCode: "",
      brand: "",
      condition: null,
      warranty: "",
      compatibility: [],
      ownsMedia: true,
    });
  });

  it("removes photos and shows the picker error", async () => {
    const onPickPhoto = vi
      .fn()
      .mockResolvedValueOnce({ uri: "data:image/webp;base64,PHOTO", mimeType: "image/webp" })
      .mockRejectedValueOnce(new Error("picker failed"));

    renderWithProviders(
      <BusinessProductFormScreen variant="web" category="hardware" onPickPhoto={onPickPhoto} />,
    );

    fireEvent.click(screen.getByTestId("business-product-photos-add"));
    await vi.waitFor(() =>
      expect(screen.getByTestId("business-product-photos-preview-0")).not.toBeNull(),
    );

    fireEvent.click(screen.getByTestId("business-product-photos-remove-0"));
    expect(screen.queryByTestId("business-product-photos-preview-0")).toBeNull();

    fireEvent.click(screen.getByTestId("business-product-photos-add"));
    await vi.waitFor(() => expect(screen.getByText(en.businessMediaUploadError)).not.toBeNull());
  });

  it("renders auto-part fields and saves the auto-part template", () => {
    const onSave = vi.fn();

    renderWithProviders(
      <BusinessProductFormScreen
        variant="tablet"
        category="auto-parts"
        planId="commerce"
        onSave={onSave}
      />,
    );

    expect(screen.queryByTestId("business-product-template")).toBeNull();
    expect(screen.queryByText(en.businessProductIngredients)).toBeNull();

    fireEvent.change(screen.getByTestId("business-product-name"), {
      target: { value: "Balatas delanteras" },
    });
    fireEvent.change(screen.getByTestId("business-product-price"), {
      target: { value: "780" },
    });
    fireEvent.change(screen.getByTestId("business-product-description"), {
      target: { value: "Balatas cerámicas" },
    });
    fireEvent.change(screen.getByTestId("business-product-part-code"), {
      target: { value: "BD-1245" },
    });
    fireEvent.change(screen.getByTestId("business-product-brand"), {
      target: { value: "Frenotec" },
    });
    fireEvent.click(screen.getByTestId("business-product-condition-used"));
    fireEvent.change(screen.getByTestId("business-product-warranty"), {
      target: { value: "6 meses" },
    });

    fireEvent.click(screen.getByTestId("business-product-compatibility-add"));
    fireEvent.change(screen.getByTestId("business-product-compatibility-input"), {
      target: { value: "Nissan Versa 2012–2019" },
    });
    fireEvent.click(screen.getByTestId("business-product-compatibility-confirm"));
    fireEvent.click(screen.getByTestId("business-product-ownership"));
    fireEvent.click(screen.getByTestId("business-product-save"));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Balatas delanteras",
        priceCents: 78000,
        partCode: "BD-1245",
        brand: "Frenotec",
        condition: "used",
        warranty: "6 meses",
        compatibility: ["Nissan Versa 2012–2019"],
        ingredients: [],
        allergens: [],
        ownsMedia: true,
      }),
    );
  });

  it("hides template-specific fields for generic products", () => {
    renderWithProviders(
      <BusinessProductFormScreen variant="mobile" category="hardware" planId="commerce" />,
    );

    expect(screen.queryByTestId("business-product-template")).toBeNull();
    expect(screen.queryByText(en.businessProductIngredients)).toBeNull();
    expect(screen.queryByText(en.businessProductPartCode)).toBeNull();
    expect(screen.getByTestId("business-product-description")).not.toBeNull();
  });

  it("hydrates an edited product and confirms deletion", () => {
    const onDelete = vi.fn();

    renderWithProviders(
      <BusinessProductFormScreen
        variant="mobile"
        category="food"
        initialProduct={{
          ...emptyProduct,
          name: "Cuernito",
          priceCents: 4000,
          description: "Horneado",
          ownsMedia: true,
        }}
        onDelete={onDelete}
      />,
    );

    expect((screen.getByTestId("business-product-price") as HTMLInputElement).value).toBe("$40.00");
    expect(screen.getByTestId("business-product-ownership").getAttribute("aria-checked")).toBe(
      "true",
    );

    fireEvent.click(screen.getByTestId("business-product-delete"));
    expect(screen.getByTestId("business-product-delete-confirm").textContent).toContain(
      en.businessProductDeleteQuestion,
    );
    fireEvent.click(screen.getByTestId("business-product-delete-cancel"));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("business-product-delete"));
    fireEvent.click(screen.getByTestId("business-product-delete-confirm-button"));
    expect(onDelete).toHaveBeenCalledWith("product-1");
  });

  it("removes ingredients, cancels adders and enforces three photos", async () => {
    const onPickPhoto = vi.fn(async () => ({
      uri: "data:image/webp;base64,PHOTO",
      mimeType: "image/webp",
    }));

    renderWithProviders(
      <BusinessProductFormScreen
        variant="mobile"
        category="food"
        planId="commerce"
        onPickPhoto={onPickPhoto}
      />,
    );

    fireEvent.click(screen.getByTestId("business-product-ingredient-0"));
    expect(screen.getByTestId("business-product-ingredient-0").getAttribute("aria-pressed")).toBe(
      "true",
    );
    fireEvent.click(screen.getByTestId("business-product-ingredient-0"));
    expect(screen.getByTestId("business-product-ingredient-0").getAttribute("aria-pressed")).toBe(
      "false",
    );

    fireEvent.click(screen.getByTestId("business-product-ingredients-add"));
    fireEvent.change(screen.getByTestId("business-product-ingredients-input"), {
      target: { value: "Harina" },
    });
    fireEvent.click(screen.getByTestId("business-product-ingredients-confirm"));
    expect(screen.getByTestId("business-product-ingredients-item-0")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-product-ingredients-item-0-remove"));
    expect(screen.queryByTestId("business-product-ingredients-item-0")).toBeNull();

    fireEvent.click(screen.getByTestId("business-product-ingredients-add"));
    fireEvent.change(screen.getByTestId("business-product-ingredients-input"), {
      target: { value: "Harina" },
    });
    fireEvent.click(screen.getByTestId("business-product-ingredients-confirm"));
    fireEvent.click(screen.getByTestId("business-product-ingredients-item-0-remove"));
    fireEvent.click(screen.getByTestId("business-product-ingredients-add"));
    fireEvent.click(screen.getByTestId("business-product-ingredients-cancel"));
    expect(screen.queryByTestId("business-product-ingredients-input")).toBeNull();

    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByTestId("business-product-photos-add"));
      await vi.waitFor(() =>
        expect(screen.getByTestId(`business-product-photos-preview-${index}`)).not.toBeNull(),
      );
    }

    expect(screen.queryByTestId("business-product-photos-add")).toBeNull();
    fireEvent.click(screen.getByTestId("business-product-photos-remove-1"));
    expect(screen.getByTestId("business-product-photos-add")).not.toBeNull();
  });

  it("validates invalid prices", () => {
    renderWithProviders(
      <BusinessProductFormScreen variant="mobile" category="hardware" planId="commerce" />,
    );

    fireEvent.change(screen.getByTestId("business-product-name"), {
      target: { value: "Producto" },
    });
    fireEvent.change(screen.getByTestId("business-product-price"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("business-product-ownership"));
    fireEvent.click(screen.getByTestId("business-product-save"));

    expect(screen.getByText(en.businessProductPriceInvalid)).not.toBeNull();
  });
});

describe("BusinessProfessionalServicesScreen", () => {
  it("renders the quote notice and adds/removes services with modality", () => {
    const onChange = vi.fn();

    renderWithProviders(
      <BusinessProfessionalServicesScreen
        variant="mobile"
        services={[]}
        quota={30}
        onChange={onChange}
      />,
    );

    expect(screen.getByText(en.businessServiceQuoteTitle)).not.toBeNull();
    expect(screen.getByText(en.businessServiceQuoteBody)).not.toBeNull();
    expect(
      screen.getByTestId("business-service-modality-in-person").getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByTestId("business-professional-publish").getAttribute("aria-disabled")).toBe(
      "true",
    );

    fireEvent.click(screen.getByTestId("business-service-add"));
    expect(screen.getByText(en.businessServiceNameRequired)).not.toBeNull();
    expect(screen.getByText(en.businessServiceDescriptionRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-service-name"), {
      target: { value: " Elaboración de contratos " },
    });
    fireEvent.change(screen.getByTestId("business-service-description"), {
      target: { value: " Contratos civiles y mercantiles " },
    });
    fireEvent.click(screen.getByTestId("business-service-modality-online"));
    fireEvent.click(screen.getByTestId("business-service-add"));

    expect(onChange).toHaveBeenCalledWith([
      {
        id: expect.stringMatching(/^service-/),
        name: "Elaboración de contratos",
        description: "Contratos civiles y mercantiles",
        modality: "online",
        priceCents: null,
      },
    ]);
  });

  it("renders added service chips, removes them and enforces the quota", () => {
    const onChange = vi.fn();

    const services = [
      {
        id: "service-1",
        name: "Asesoría legal",
        description: "Contratos",
        modality: "in-person" as const,
        priceCents: null,
      },
      {
        id: "service-2",
        name: "Trámites notariales",
        description: "Escrituras",
        modality: "home" as const,
        priceCents: null,
      },
    ];

    renderWithProviders(
      <BusinessProfessionalServicesScreen
        variant="tablet"
        services={services}
        quota={2}
        onChange={onChange}
        onPublish={() => {}}
      />,
    );

    expect(screen.getByTestId("business-services-added-title").textContent).toContain("2");
    expect(screen.getByText(en.businessCatalogQuotaReached(2))).not.toBeNull();
    expect(screen.getByTestId("business-service-add").getAttribute("aria-disabled")).toBe("true");
    expect(
      screen.getByTestId("business-professional-publish").getAttribute("aria-disabled"),
    ).not.toBe("true");

    fireEvent.click(screen.getByTestId("business-service-added-0-remove"));
    expect(onChange).toHaveBeenCalledWith([services[1]]);
  });
});

describe("BusinessTradeCatalogScreen", () => {
  const tradeProps = {
    variant: "mobile" as const,
    services: [] as readonly {
      id: string;
      name: string;
      description: string;
      modality: null;
      priceCents: number | null;
    }[],
    servicesQuota: 30,
    works: [] as readonly {
      id: string;
      title: string;
      description: string;
      serviceId: string | null;
    }[],
    worksQuota: 90,
    workPhotosOwnsMedia: false,
    photosQuota: 3,
    servicePhotosQuota: 3,
    workServiceLinkQuota: 3,
  };

  it("renders the mobile services step with quota, optional price and list rows", () => {
    const onChangeServices = vi.fn();
    const onContinue = vi.fn();

    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        step={1}
        onChangeServices={onChangeServices}
        onChangeWorks={() => {}}
        onChangeWorkPhotosOwnsMedia={() => {}}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText("Step 4 of 4 · Services (1 of 2)")).not.toBeNull();
    expect(screen.getByText(en.businessTradeServicesIntro)).not.toBeNull();
    expect(screen.queryByText(/electricians, plumbers or dentists/)).toBeNull();
    expect(screen.getByTestId("business-trade-services-quota").textContent).toBe("0 of 30");
    expect(screen.getByTestId("business-trade-service-description").tagName).toBe("TEXTAREA");

    fireEvent.click(screen.getByTestId("business-trade-service-add"));
    expect(screen.getByText(en.businessServiceNameRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-trade-service-name"), {
      target: { value: " Instalación de contactos " },
    });
    fireEvent.change(screen.getByTestId("business-trade-service-price"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("business-trade-service-add"));
    expect(screen.getByText(en.businessServicePriceInvalid)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-trade-service-description"), {
      target: { value: " Instalación profesional " },
    });
    fireEvent.change(screen.getByTestId("business-trade-service-price"), {
      target: { value: "$250.00" },
    });
    fireEvent.click(screen.getByTestId("business-trade-service-add"));

    expect(onChangeServices).toHaveBeenCalledWith([
      {
        id: expect.stringMatching(/^service-/),
        name: "Instalación de contactos",
        description: "Instalación profesional",
        modality: null,
        priceCents: 25000,
      },
    ]);

    fireEvent.click(screen.getByTestId("business-trade-continue"));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("renders the mobile works step with title, description, photos and ownership", async () => {
    const onChangeWorks = vi.fn();
    const onChangeOwns = vi.fn();

    const onPickPhoto = vi.fn(async () => ({
      uri: "data:image/webp;base64:WORK",
      mimeType: "image/webp",
    }));

    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        step={2}
        onChangeServices={() => {}}
        onChangeWorks={onChangeWorks}
        onChangeWorkPhotosOwnsMedia={onChangeOwns}
        onPickPhoto={onPickPhoto}
        onComplete={() => {}}
      />,
    );

    expect(screen.getByText("Step 4 of 4 · Completed jobs (2 of 2)")).not.toBeNull();
    expect(screen.getByTestId("business-trade-works-quota").textContent).toBe("0 of 90");
    expect(screen.getByTestId("business-trade-work-description").tagName).toBe("TEXTAREA");
    expect(screen.getByText(en.businessWorkPrivacyWarning)).not.toBeNull();
    expect(screen.getByText(en.businessWorkRelatedServiceEmpty)).not.toBeNull();
    expect(screen.getByText(en.businessWorkPhotosHint)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-trade-work-add"));
    expect(screen.getByText(en.businessWorkTitleRequired)).not.toBeNull();
    expect(screen.getByText(en.businessWorkDescriptionRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-trade-work-title"), {
      target: { value: " Cableado completo " },
    });
    fireEvent.change(screen.getByTestId("business-trade-work-description"), {
      target: { value: " Instalación en casa " },
    });
    fireEvent.click(screen.getByTestId("business-trade-work-photos-add"));
    await vi.waitFor(() =>
      expect(screen.getByTestId("business-trade-work-photos-preview-0")).not.toBeNull(),
    );

    fireEvent.click(screen.getByTestId("business-trade-work-add"));

    expect(onChangeWorks).toHaveBeenCalledWith([
      {
        id: expect.stringMatching(/^work-/),
        title: "Cableado completo",
        description: "Instalación en casa",
        serviceId: null,
      },
    ]);

    const addedWork = onChangeWorks.mock.calls[0]?.[0]?.[0];

    fireEvent.click(screen.getByTestId("business-trade-photos-ownership"));
    expect(onChangeOwns).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("business-trade-photos-legal-text")).not.toBeNull();
    expect(screen.getByTestId("business-trade-complete")).not.toBeNull();
    expect(addedWork).toMatchObject({ title: "Cableado completo" });
  });

  it("shows attached work photos in the work list", async () => {
    const onPickPhoto = vi.fn(async () => ({
      uri: "data:image/webp;base64:WORK",
      mimeType: "image/webp",
    }));

    const onChangeWorks = vi.fn();

    const services = [
      {
        id: "s1",
        name: "Instalación de lámparas LED",
        description: "",
        modality: null,
        priceCents: null,
      },
    ];
    const { rerender } = renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={services}
        onChangeServices={() => {}}
        onChangeWorks={onChangeWorks}
        onChangeWorkPhotosOwnsMedia={() => {}}
        onPickPhoto={onPickPhoto}
      />,
    );

    fireEvent.click(screen.getByTestId("business-trade-work-service-0"));
    fireEvent.change(screen.getByTestId("business-trade-work-title"), {
      target: { value: "Cableado completo" },
    });
    fireEvent.change(screen.getByTestId("business-trade-work-description"), {
      target: { value: "Instalación en casa" },
    });
    fireEvent.click(screen.getByTestId("business-trade-work-photos-add"));
    await vi.waitFor(() =>
      expect(screen.getByTestId("business-trade-work-photos-preview-0")).not.toBeNull(),
    );
    fireEvent.click(screen.getByTestId("business-trade-work-add"));

    const added = onChangeWorks.mock.calls[0]?.[0]?.[0];

    expect(added).toMatchObject({ title: "Cableado completo", serviceId: "s1" });
    rerender(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={services}
        works={[added]}
        onChangeServices={() => {}}
        onChangeWorks={onChangeWorks}
        onChangeWorkPhotosOwnsMedia={() => {}}
        onPickPhoto={onPickPhoto}
      />,
    );
    expect(screen.getByTestId("business-trade-work-0-photo-0")).not.toBeNull();
    expect(screen.getByTestId("business-trade-work-0-service").textContent).toContain(
      "Instalación de lámparas LED",
    );
  });

  it("removes added services and work entries", () => {
    const onChangeServices = vi.fn();
    const onChangeWorks = vi.fn();

    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={[
          {
            id: "s1",
            name: "Cableado residencial",
            description: "",
            modality: null,
            priceCents: 25000,
          },
        ]}
        works={[
          {
            id: "w1",
            title: "Cableado completo",
            description: "Instalación en casa",
            serviceId: "s1",
          },
        ]}
        onChangeServices={onChangeServices}
        onChangeWorks={onChangeWorks}
        onChangeWorkPhotosOwnsMedia={() => {}}
      />,
    );

    fireEvent.click(screen.getByTestId("business-trade-service-0-remove"));
    expect(onChangeWorks).toHaveBeenCalledWith([
      {
        id: "w1",
        title: "Cableado completo",
        description: "Instalación en casa",
        serviceId: null,
      },
    ]);
    fireEvent.click(screen.getByTestId("business-trade-work-remove-0"));

    expect(onChangeServices).toHaveBeenCalledWith([]);
    expect(onChangeWorks).toHaveBeenCalledWith([]);
  });

  it("edits registered services, updates their description and keeps up to three local photos", async () => {
    const onChangeServices = vi.fn();

    const onPickPhoto = vi.fn(async () => ({
      uri: "data:image/webp;base64:SERVICE",
      mimeType: "image/webp",
    }));

    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={[
          {
            id: "s1",
            name: "Instalación de lámparas LED",
            description: "Trabajo domiciliario",
            modality: null,
            priceCents: 25000,
          },
        ]}
        onChangeServices={onChangeServices}
        onChangeWorks={() => {}}
        onChangeWorkPhotosOwnsMedia={() => {}}
        onPickPhoto={onPickPhoto}
      />,
    );

    expect(screen.getByTestId("business-trade-service-0").textContent).toContain(
      "Trabajo domiciliario",
    );
    expect(screen.getByTestId("business-trade-service-0-price").textContent).toContain("$250.00");

    fireEvent.click(screen.getByTestId("business-trade-service-0-edit"));
    expect((screen.getByTestId("business-trade-service-name") as HTMLInputElement).value).toBe(
      "Instalación de lámparas LED",
    );
    expect(
      (screen.getByTestId("business-trade-service-description") as HTMLInputElement).value,
    ).toBe("Trabajo domiciliario");
    expect((screen.getByTestId("business-trade-service-price") as HTMLInputElement).value).toBe(
      "$250.00",
    );

    fireEvent.click(screen.getByTestId("business-trade-service-photos-add"));
    await vi.waitFor(() =>
      expect(screen.getByTestId("business-trade-service-photos-preview-0")).not.toBeNull(),
    );
    fireEvent.change(screen.getByTestId("business-trade-service-name"), {
      target: { value: " Instalación de lámparas LED y contactos " },
    });
    fireEvent.change(screen.getByTestId("business-trade-service-description"), {
      target: { value: " Trabajo completo " },
    });
    fireEvent.change(screen.getByTestId("business-trade-service-price"), {
      target: { value: "$300.00" },
    });
    fireEvent.click(screen.getByTestId("business-trade-service-add"));

    expect(onChangeServices).toHaveBeenCalledWith([
      {
        id: "s1",
        name: "Instalación de lámparas LED y contactos",
        description: "Trabajo completo",
        modality: null,
        priceCents: 30000,
      },
    ]);
    expect(screen.getByTestId("business-trade-service-0-photo-0")).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-trade-service-0-edit"));
    fireEvent.click(screen.getByTestId("business-trade-service-cancel-edit"));
    expect((screen.getByTestId("business-trade-service-name") as HTMLInputElement).value).toBe("");
    expect(screen.queryByTestId("business-trade-service-cancel-edit")).toBeNull();
  });

  it("limits each service to three linked work entries", () => {
    const onChangeWorks = vi.fn();

    const services = [
      {
        id: "s1",
        name: "Instalación de lámparas LED",
        description: "",
        modality: null,
        priceCents: null,
      },
      {
        id: "s2",
        name: "Instalación eléctrica",
        description: "",
        modality: null,
        priceCents: null,
      },
    ];

    const works = [1, 2, 3].map((index) => ({
      id: `w${index}`,
      title: `Trabajo ${index}`,
      description: "Lámparas LED",
      serviceId: "s1",
    }));

    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={services}
        works={works}
        onChangeServices={() => {}}
        onChangeWorks={onChangeWorks}
        onChangeWorkPhotosOwnsMedia={() => {}}
      />,
    );

    expect(screen.getByText(en.businessWorkRelatedServiceLimit(3))).not.toBeNull();
    const fullChip = screen.getByTestId("business-trade-work-service-0");
    const openChip = screen.getByTestId("business-trade-work-service-1");

    expect(fullChip.getAttribute("aria-disabled")).toBe("true");
    expect(openChip.getAttribute("aria-disabled")).not.toBe("true");
    fireEvent.click(fullChip);
    expect(fullChip.getAttribute("aria-pressed")).toBe("false");

    fireEvent.change(screen.getByTestId("business-trade-work-title"), {
      target: { value: "Trabajo 4" },
    });
    fireEvent.change(screen.getByTestId("business-trade-work-description"), {
      target: { value: "Otra instalación" },
    });
    fireEvent.click(openChip);
    fireEvent.click(screen.getByTestId("business-trade-work-add"));

    expect(onChangeWorks).toHaveBeenCalledWith([
      ...works,
      expect.objectContaining({ title: "Trabajo 4", serviceId: "s2" }),
    ]);
  });

  it("renders the combined tablet/web screen with services, works, photos and ownership", () => {
    renderWithProviders(
      <BusinessTradeCatalogScreen
        {...tradeProps}
        variant="web"
        step="combined"
        services={[
          {
            id: "s1",
            name: "Cableado residencial",
            description: "",
            modality: null,
            priceCents: 25000,
          },
        ]}
        works={[
          {
            id: "w1",
            title: "Cableado completo",
            description: "Instalación en casa",
            serviceId: "s1",
          },
        ]}
        onChangeServices={() => {}}
        onChangeWorks={() => {}}
        onChangeWorkPhotosOwnsMedia={() => {}}
        onComplete={() => {}}
      />,
    );

    expect(screen.getByText(en.businessTradeCatalogTitle)).not.toBeNull();
    expect(screen.getByText(en.businessTradeCatalogIntro)).not.toBeNull();
    expect(screen.getByText(en.businessTradeServicesTitle)).not.toBeNull();
    expect(screen.getByText(en.businessWorksTitle)).not.toBeNull();
    expect(screen.getByText(en.businessWorkPhotosLabel)).not.toBeNull();
    expect(screen.getByTestId("business-trade-section-services")).not.toBeNull();
    expect(screen.getByTestId("business-trade-section-works")).not.toBeNull();
    expect(screen.getByTestId("business-trade-section-permissions")).not.toBeNull();
    expect(screen.getByText(en.businessSectionPermissions)).not.toBeNull();
    expect(screen.getByTestId("business-trade-photos-ownership")).not.toBeNull();
    expect(screen.getByTestId("business-trade-service-0").textContent).toContain(
      "Cableado residencial",
    );
    expect(screen.getByTestId("business-trade-service-0-price").textContent).toContain("$250.00");
    expect(screen.getByTestId("business-trade-work-0").textContent).toContain("Cableado completo");
    expect(screen.getByTestId("business-trade-work-0").textContent).toContain(
      "Instalación en casa",
    );
    expect(screen.getByTestId("business-trade-work-0-service").textContent).toContain(
      "Cableado residencial",
    );
    expect(screen.getByTestId("business-trade-work-photos-add")).not.toBeNull();
    expect(screen.getByTestId("business-trade-complete").getAttribute("aria-disabled")).not.toBe(
      "true",
    );
  });
});

describe("BusinessPublishScreen", () => {
  it("renders the legal declarations and picks the CTA label by plan", () => {
    const community = renderWithProviders(
      <BusinessPublishScreen variant="mobile" planId="community" />,
    );

    expect(screen.getByText(en.businessPublishTitle)).not.toBeNull();
    expect(screen.getByText(en.businessPublishTermsTitle)).not.toBeNull();
    expect(screen.getByText(en.businessPublishTermsBody)).not.toBeNull();
    expect(screen.getByText(en.businessPublishAgeDeclaration)).not.toBeNull();
    expect(screen.getByText(en.businessPublishTermsDeclaration)).not.toBeNull();
    expect(screen.getByTestId("business-publish-submit").textContent).toContain(
      en.businessPublishAcceptAndPublish,
    );
    community.unmount();

    renderWithProviders(<BusinessPublishScreen variant="mobile" planId="trades" />);
    expect(screen.getByTestId("business-publish-submit").textContent).toContain(
      en.businessPublishContinueToPayment,
    );
  });

  it("requires both declarations before submitting and exposes the privacy summary link", () => {
    const onSubmit = vi.fn();
    const onPrivacy = vi.fn();

    renderWithProviders(
      <BusinessPublishScreen
        variant="mobile"
        planId="community"
        onSubmit={onSubmit}
        onPrivacy={onPrivacy}
      />,
    );

    fireEvent.click(screen.getByTestId("business-publish-submit"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessPublishAgeRequired)).not.toBeNull();
    expect(screen.getByText(en.businessPublishTermsRequired)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-publish-age"));
    fireEvent.click(screen.getByTestId("business-publish-submit"));
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("business-publish-terms"));
    fireEvent.click(screen.getByTestId("business-publish-submit"));
    expect(onSubmit).toHaveBeenCalledWith({ ageConfirmed: true, termsAccepted: true });

    fireEvent.click(screen.getByTestId("business-publish-privacy-link"));
    expect(onPrivacy).toHaveBeenCalledTimes(1);
  });
});

describe("BusinessPaymentScreen", () => {
  it("shows the plan summary, methods and method-specific actions", () => {
    renderWithProviders(
      <BusinessPaymentScreen variant="web" planId="commerce" billingPeriod="annual" />,
    );

    expect(screen.getByText(en.businessPaymentTitle)).not.toBeNull();
    expect(screen.getByText(en.businessPlanName("commerce"))).not.toBeNull();
    expect(screen.getByText(`$1,490 MXN / ${en.businessPaymentPeriodYear}`)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentCardSecureNote)).not.toBeNull();
    expect(screen.getByTestId("business-payment-submit").textContent).toContain(
      en.businessPaymentPayAmount("$1,490"),
    );

    fireEvent.click(screen.getByTestId("business-payment-method-cash"));
    expect(screen.getByText(en.businessPaymentCashNote)).not.toBeNull();
    expect(screen.getByTestId("business-payment-submit").textContent).toContain(
      en.businessPaymentGenerateCash,
    );

    fireEvent.click(screen.getByTestId("business-payment-method-spei"));
    expect(screen.getByText(en.businessPaymentSpeiNote)).not.toBeNull();
    expect(screen.getByTestId("business-payment-submit").textContent).toContain(
      en.businessPaymentGenerateSpei,
    );
  });

  it("validates card fields and submits card and non-card methods", () => {
    const onSubmit = vi.fn();

    renderWithProviders(
      <BusinessPaymentScreen
        variant="mobile"
        planId="trades"
        billingPeriod="monthly"
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByTestId("business-payment-submit"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(en.businessPaymentCardNumberRequired)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentCardNameRequired)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentCardExpiryRequired)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentCardCvvRequired)).not.toBeNull();

    fireEvent.change(screen.getByTestId("business-payment-card-number"), {
      target: { value: "4242424242424242" },
    });
    fireEvent.change(screen.getByTestId("business-payment-card-name"), {
      target: { value: "Ana Pérez" },
    });
    fireEvent.change(screen.getByTestId("business-payment-card-expiry"), {
      target: { value: "1228" },
    });
    fireEvent.change(screen.getByTestId("business-payment-card-cvv"), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByTestId("business-payment-submit"));

    expect(onSubmit).toHaveBeenCalledWith({
      method: "card",
      card: { number: "4242 4242 4242 4242", name: "Ana Pérez", expiry: "12/28", cvv: "123" },
    });

    onSubmit.mockClear();
    fireEvent.click(screen.getByTestId("business-payment-method-cash"));
    fireEvent.click(screen.getByTestId("business-payment-submit"));
    expect(onSubmit).toHaveBeenCalledWith({ method: "cash" });

    onSubmit.mockClear();
    fireEvent.click(screen.getByTestId("business-payment-method-spei"));
    fireEvent.click(screen.getByTestId("business-payment-submit"));
    expect(onSubmit).toHaveBeenCalledWith({ method: "spei" });
  });

  it("shows the submit error alert and disables the action while submitting", () => {
    renderWithProviders(
      <BusinessPaymentScreen
        variant="web"
        planId="trades"
        billingPeriod="annual"
        error
        submitting
      />,
    );

    expect(screen.getByText(en.businessPaymentSubmitError)).not.toBeNull();
    expect(screen.getByTestId("business-payment-submit").getAttribute("aria-disabled")).toBe(
      "true",
    );
  });
});

describe("BusinessPaymentResultScreen", () => {
  const PAYMENT = {
    id: "pay-1",
    status: "pending" as const,
    method: "cash" as const,
    billingInterval: "annual" as const,
    amount: 149000,
    currency: "MXN",
    reference: "1234 5678 9012 34",
    nextActionUrl: null,
    expiresAt: "2026-12-24T12:00:00.000Z",
    failureReason: null,
    periodStart: "2026-12-17T12:00:00.000Z",
    periodEnd: "2027-12-17T12:00:00.000Z",
    paidAt: null,
    createdAt: "2026-12-17T12:00:00.000Z",
  };

  it("renders the cash reference, copies it and acknowledges the pending payment", () => {
    const onRefresh = vi.fn();
    const onCopy = vi.fn();
    const onChooseMethod = vi.fn();

    renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={PAYMENT}
        planId="commerce"
        onRefresh={onRefresh}
        onCopy={onCopy}
        onChooseMethod={onChooseMethod}
      />,
    );

    expect(screen.getByText(en.businessPaymentCashTitle)).not.toBeNull();
    expect(screen.getByText("1234 5678 9012 34")).not.toBeNull();
    expect(screen.getAllByText("$1,490 MXN").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByTestId("business-payment-copy"));
    expect(onCopy).toHaveBeenCalledWith("1234 5678 9012 34");
    expect(screen.getByText(en.businessPaymentCopied)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-payment-primary"));
    expect(screen.getByText(en.businessPaymentPendingHeading)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-payment-primary"));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("business-payment-view-reference"));
    expect(screen.getByText(en.businessPaymentCashTitle)).not.toBeNull();

    fireEvent.click(screen.getByTestId("business-payment-secondary"));
    expect(onChooseMethod).toHaveBeenCalledWith();
  });

  it("renders the SPEI reference and pending card verification", () => {
    const onRefresh = vi.fn();
    const onOpenNextAction = vi.fn();

    const spei = renderWithProviders(
      <BusinessPaymentResultScreen
        variant="mobile"
        payment={{ ...PAYMENT, method: "spei", reference: "012180001234567890" }}
        planId="trades"
        onRefresh={onRefresh}
      />,
    );

    expect(screen.getByText(en.businessPaymentSpeiTitle)).not.toBeNull();
    expect(screen.getByText("012180001234567890")).not.toBeNull();
    spei.unmount();

    renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{
          ...PAYMENT,
          method: "card",
          reference: null,
          nextActionUrl: "https://3ds.conekta.com/session/1",
        }}
        planId="trades"
        onRefresh={onRefresh}
        onOpenNextAction={onOpenNextAction}
      />,
    );
    expect(screen.getByText(en.businessPaymentRedirectHeading)).not.toBeNull();
    fireEvent.click(screen.getByTestId("business-payment-primary"));
    expect(onOpenNextAction).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("business-payment-secondary"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("renders expired, declined, refunded and success payment states", () => {
    const onRetry = vi.fn();
    const onChooseMethod = vi.fn();
    const onViewBusiness = vi.fn();

    const expired = renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{ ...PAYMENT, status: "expired" }}
        planId="commerce"
        onRetry={onRetry}
        onChooseMethod={onChooseMethod}
      />,
    );
    expect(screen.getByText(en.businessPaymentExpiredHeading)).not.toBeNull();
    fireEvent.click(screen.getByTestId("business-payment-primary"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("business-payment-secondary"));
    expect(onChooseMethod).toHaveBeenCalledWith("card");
    expired.unmount();

    const declined = renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{ ...PAYMENT, method: "card", status: "failed" }}
        planId="commerce"
        onRetry={onRetry}
        onChooseMethod={onChooseMethod}
      />,
    );
    expect(screen.getByText(en.businessPaymentDeclinedHeading)).not.toBeNull();
    fireEvent.click(screen.getByTestId("business-payment-secondary"));
    expect(onChooseMethod).toHaveBeenCalledWith("cash");
    declined.unmount();

    const refunded = renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{ ...PAYMENT, method: "card", status: "refunded" }}
        planId="commerce"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText(en.businessPaymentRefundedHeading)).not.toBeNull();
    refunded.unmount();

    renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{ ...PAYMENT, method: "card", status: "completed", reference: null }}
        planId="commerce"
        email="owner@example.com"
        onViewBusiness={onViewBusiness}
      />,
    );
    expect(screen.getByText(en.businessPaymentSuccessHeading)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentReceiptEmail("owner@example.com"))).not.toBeNull();
    fireEvent.click(screen.getByTestId("business-payment-primary"));
    expect(onViewBusiness).toHaveBeenCalledTimes(1);
  });

  it("shows refresh errors and pending states without a reference", () => {
    renderWithProviders(
      <BusinessPaymentResultScreen
        variant="web"
        payment={{ ...PAYMENT, method: "card", reference: null }}
        planId="trades"
        refreshError
        refreshing
      />,
    );

    expect(screen.getByText(en.businessPaymentPendingHeading)).not.toBeNull();
    expect(screen.getByText(en.businessPaymentRefreshError)).not.toBeNull();
    expect(screen.queryByTestId("business-payment-view-reference")).toBeNull();
  });
});

describe("BusinessPublishedScreen", () => {
  it("renders the published confirmation and navigates to the business", () => {
    const onViewBusiness = vi.fn();
    renderWithProviders(
      <BusinessPublishedScreen variant="mobile" onViewBusiness={onViewBusiness} />,
    );

    expect(screen.getByText(en.businessPublishedHeading)).not.toBeNull();
    expect(screen.getByText(en.businessPublishedBody)).not.toBeNull();
    fireEvent.click(screen.getByTestId("business-published-view"));
    expect(onViewBusiness).toHaveBeenCalledTimes(1);
  });
});
