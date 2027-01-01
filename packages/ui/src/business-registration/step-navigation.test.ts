import {
  businessRegistrationCategoryComplete,
  businessRegistrationClassificationComplete,
  businessRegistrationDetailsComplete,
  businessRegistrationPlanComplete,
  businessRegistrationResumePath,
  businessRegistrationStepTabs,
} from "@aqui-suena/ui/business-registration/step-navigation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessDraftCatalog,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";
import { describe, expect, it } from "vitest";

const FOOD: BusinessClassificationDraft = {
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
};

const TRADES: BusinessClassificationDraft = {
  category: "trades",
  subcategory: "electrician",
  categoryOther: null,
  subcategoryOther: null,
};

const DETAILS: BusinessDetailsDraft = {
  name: "Casa Rosa",
  phone: "4871078749",
  phoneCountry: "MX",
  whatsapp: "",
  whatsappCountry: "MX",
  address: "Calle Hidalgo 214",
  weeklyHours: [{ day: 1, open: "09:00", close: "18:00" }],
  specialHours: [],
  delivery: false,
  deliveryPricing: "free",
  deliveryConditions: [],
  deliveryConditionOther: "",
  ownsMedia: true,
  offersEmergency24h: false,
  offers24hService: false,
};

const PLAN: BusinessPlanDraft = { planId: "commerce", billingPeriod: "annual" };

const FLYER: BusinessFlyerDraft = { ownsMedia: true };

const CATALOG: BusinessDraftCatalog = {
  products: [
    {
      id: "product-1",
      name: "Cuernito",
      description: "",
      priceCents: 4000,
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
  services: [],
  workEntries: [],
  workPhotos: { ownsMedia: false },
};

describe("businessRegistrationResumePath", () => {
  it("starts at the category step without a complete classification", () => {
    expect(
      businessRegistrationResumePath({
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toBe("/owner/register");
  });

  it("stops at the subcategory step for trades without a subcategory", () => {
    expect(
      businessRegistrationResumePath({
        ...TRADES,
        subcategory: null,
      }),
    ).toBe("/owner/register/subcategory?category=trades");
  });

  it("walks forward through details, plan and flyer", () => {
    expect(businessRegistrationResumePath(FOOD)).toBe("/owner/register/details?category=food");
    expect(businessRegistrationResumePath(FOOD, DETAILS)).toBe("/owner/register/plan");
    expect(businessRegistrationResumePath(FOOD, DETAILS, PLAN)).toBe("/owner/register/flyer");
  });
});

describe("completeness helpers", () => {
  it("requires the category and, for services, the subcategory", () => {
    expect(
      businessRegistrationCategoryComplete({
        ...FOOD,
        category: null,
      }),
    ).toBe(false);
    expect(businessRegistrationCategoryComplete(FOOD)).toBe(true);
    expect(businessRegistrationClassificationComplete(TRADES)).toBe(true);
    expect(businessRegistrationClassificationComplete({ ...TRADES, subcategory: "lawyer" })).toBe(
      false,
    );
  });

  it("reports whether details and plan are complete", () => {
    expect(businessRegistrationDetailsComplete(undefined)).toBe(false);
    expect(businessRegistrationDetailsComplete(DETAILS)).toBe(true);
    expect(businessRegistrationDetailsComplete({ ...DETAILS, phone: "" })).toBe(false);
    expect(businessRegistrationPlanComplete(undefined)).toBe(false);
    expect(businessRegistrationPlanComplete({ planId: null, billingPeriod: "annual" })).toBe(false);
    expect(businessRegistrationPlanComplete(PLAN)).toBe(true);
  });
});

describe("businessRegistrationStepTabs", () => {
  it("gates every step behind the previous one", () => {
    const tabs = businessRegistrationStepTabs({
      classification: FOOD,
      details: undefined,
      plan: undefined,
      flyer: undefined,
      catalog: undefined,
      activeStep: "category",
    });

    expect(tabs.map((tab) => [tab.id, tab.enabled, tab.completed])).toEqual([
      ["category", true, true],
      ["details", true, false],
      ["plan", false, false],
      ["flyer", false, false],
      ["publish", false, false],
    ]);
  });

  it("unlocks the catalog and publish steps once the flyer is saved", () => {
    const tabs = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: PLAN,
      flyer: FLYER,
      catalog: CATALOG,
      activeStep: "publish",
    });

    expect(tabs.map((tab) => [tab.id, tab.enabled, tab.completed])).toEqual([
      ["category", true, true],
      ["details", true, true],
      ["plan", true, true],
      ["flyer", true, true],
      ["catalog", true, true],
      ["publish", true, false],
    ]);
  });

  it("adds the subcategory tab for trades and omits the catalog without a plan kind", () => {
    const trades = businessRegistrationStepTabs({
      classification: TRADES,
      details: DETAILS,
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: FLYER,
      catalog: CATALOG,
      activeStep: "publish",
    });

    expect(trades.map((tab) => tab.id)).toEqual([
      "category",
      "subcategory",
      "details",
      "plan",
      "flyer",
      "publish",
    ]);

    const community = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: FLYER,
      catalog: CATALOG,
      activeStep: "publish",
    });

    expect(community.find((tab) => tab.id === "publish")?.enabled).toBe(true);
    expect(community.find((tab) => tab.id === "catalog")).toBeUndefined();
  });

  it("adds the spot tab only when spots are enabled", () => {
    const tabs = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: PLAN,
      flyer: FLYER,
      catalog: CATALOG,
      spotEnabled: true,
      activeStep: "spot",
    });

    expect(tabs.find((tab) => tab.id === "spot")).toMatchObject({ enabled: true, current: true });
  });
});
