import {
  businessRegistrationPaymentRouteGuard,
  businessRegistrationPublishedRouteGuard,
  businessRegistrationPublishRouteGuard,
} from "@aqui-suena/ui/business-registration/publish-navigation";
import { businessRegistrationBackPath } from "@aqui-suena/ui/business-registration/routes";
import { businessRegistrationStepTabs } from "@aqui-suena/ui/business-registration/step-navigation";
import { describe, expect, it } from "vitest";

const DETAILS = {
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
  ownsMedia: true,
  offersEmergency24h: false,
  offers24hService: false,
};

const EMPTY_CATALOG = {
  products: [],
  services: [],
  workEntries: [],
  workPhotos: { ownsMedia: false },
};

const CATALOG = {
  ...EMPTY_CATALOG,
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

const FOOD = {
  category: "food" as const,
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
};

describe("businessRegistrationPublishRouteGuard", () => {
  it("guards community plans until the flyer is completed", () => {
    expect(
      businessRegistrationPublishRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "community", billingPeriod: "annual" },
        flyer: undefined,
        catalog: undefined,
      }),
    ).toBe("/owner/register/flyer");
    expect(
      businessRegistrationPublishRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "community", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: undefined,
      }),
    ).toBeNull();
  });

  it("guards paid plans until the catalog is completed", () => {
    expect(
      businessRegistrationPublishRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: EMPTY_CATALOG,
      }),
    ).toBe("/owner/register/products");
    expect(
      businessRegistrationPublishRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: CATALOG,
      }),
    ).toBeNull();
  });

  it("redirects incomplete drafts to the first incomplete step", () => {
    expect(
      businessRegistrationPublishRouteGuard({
        classification: FOOD,
        details: undefined,
        plan: undefined,
        flyer: undefined,
        catalog: undefined,
      }),
    ).toBe("/owner/register/details?category=food");
  });
});

describe("businessRegistrationPaymentRouteGuard", () => {
  it("allows paid plans after publish prerequisites and sends community to publish", () => {
    expect(
      businessRegistrationPaymentRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: CATALOG,
      }),
    ).toBeNull();
    expect(
      businessRegistrationPaymentRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "community", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: undefined,
      }),
    ).toBe("/owner/register/publish");
    expect(
      businessRegistrationPaymentRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: EMPTY_CATALOG,
      }),
    ).toBe("/owner/register/products");
  });
});

describe("businessRegistrationPublishedRouteGuard", () => {
  it("allows community after publish prerequisites and sends paid plans to payment", () => {
    expect(
      businessRegistrationPublishedRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "community", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: undefined,
      }),
    ).toBeNull();
    expect(
      businessRegistrationPublishedRouteGuard({
        classification: FOOD,
        details: DETAILS,
        plan: { planId: "commerce", billingPeriod: "annual" },
        flyer: { ownsMedia: true },
        catalog: CATALOG,
      }),
    ).toBe("/owner/register/payment");
  });
});

describe("publish step navigation", () => {
  it("enables Publish after the last required step for community and paid plans", () => {
    const community = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: { planId: "community", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: undefined,
      activeStep: "publish",
    });

    expect(community.find((tab) => tab.id === "publish")).toEqual({
      id: "publish",
      target: "/owner/register/publish",
      enabled: true,
      current: true,
      completed: false,
    });

    const paid = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: CATALOG,
      spotEnabled: true,
      activeStep: "publish",
    });

    expect(paid.find((tab) => tab.id === "publish")).toEqual({
      id: "publish",
      target: "/owner/register/publish",
      enabled: true,
      current: true,
      completed: false,
    });

    const incomplete = businessRegistrationStepTabs({
      classification: FOOD,
      details: DETAILS,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer: { ownsMedia: true },
      catalog: EMPTY_CATALOG,
      activeStep: "catalog",
    });

    expect(incomplete.find((tab) => tab.id === "publish")).toMatchObject({
      enabled: false,
      target: "",
    });
  });

  it("maps publish and payment back paths", () => {
    expect(
      businessRegistrationBackPath({ pathname: "/owner/register/publish", classification: FOOD }),
    ).toBe("/owner/register/products");
    expect(
      businessRegistrationBackPath({ pathname: "/owner/register/payment", classification: FOOD }),
    ).toBe("/owner/register/publish");
  });
});
