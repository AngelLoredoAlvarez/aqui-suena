import { InMemoryBusinessDraftRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-draft-repository";
import { createBusinessDraftsRouter } from "@aqui-suena/api/server/routers/directory/business-drafts";
import { describe, expect, it } from "vitest";

const INPUT = {
  classification: {
    category: "food" as const,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  details: {
    name: "Librería Norte",
    phone: "4871078749",
    phoneCountry: "MX",
    whatsapp: "",
    whatsappCountry: "MX",
    address: "Calle Hidalgo 214",
    weeklyHours: [{ day: 1, open: "08:00", close: "14:00" }],
    specialHours: [
      {
        date: "2026-12-25",
        label: "Navidad",
        closed: true,
        ranges: [{ open: "09:00", close: "18:00" }],
      },
    ],
    delivery: true,
    deliveryPricing: "paid" as const,
    deliveryConditions: ["distance" as const],
    deliveryConditionOther: "",
    ownsMedia: true,
    offersEmergency24h: false,
    offers24hService: false,
  },
  plan: {
    planId: "trades" as const,
    billingPeriod: "annual" as const,
  },
  flyer: {
    ownsMedia: true,
  },
  catalog: {
    products: [],
    services: [],
    workEntries: [],
    workPhotos: { ownsMedia: false },
  },
};

function callerFor(accountId = "acc-1") {
  const repository = new InMemoryBusinessDraftRepository();
  const router = createBusinessDraftsRouter({ draft: repository });

  return {
    repository,
    caller: router.createCaller({ user: { id: "user-1", accountId } }),
  };
}

describe("businessDrafts router", () => {
  it("requires authentication", async () => {
    const router = createBusinessDraftsRouter({ draft: new InMemoryBusinessDraftRepository() });
    const caller = router.createCaller({ user: null });

    await expect(caller.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.save(INPUT)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns null before a draft exists", async () => {
    const { caller } = callerFor();

    expect(await caller.get()).toBeNull();
  });

  it("saves, normalizes and reads the draft scoped to the session account", async () => {
    const { caller, repository } = callerFor("acc-1");

    const saved = await caller.save({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: "stale",
        subcategoryOther: "stale",
      },
      details: INPUT.details,
      plan: INPUT.plan,
      flyer: INPUT.flyer,
      catalog: INPUT.catalog,
    });

    expect(saved.classification).toEqual({
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    });
    expect(saved.plan).toEqual(INPUT.plan);
    expect(saved.flyer).toEqual(INPUT.flyer);
    expect(saved.catalog).toEqual(INPUT.catalog);
    expect(saved.updatedAt).toEqual(expect.any(String));
    expect(await caller.get()).toEqual(saved);

    const otherAccount = callerFor("acc-2").caller;

    expect(await otherAccount.get()).toBeNull();
    expect(await repository.getByAccount("acc-1")).not.toBeNull();
  });

  it("normalizes the 24-hour service flags for the matching category kind", async () => {
    const { caller } = callerFor();

    const service = await caller.save({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...INPUT.details,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan: INPUT.plan,
      flyer: INPUT.flyer,
      catalog: INPUT.catalog,
    });

    expect(service.details.offersEmergency24h).toBe(true);
    expect(service.details.offers24hService).toBe(false);

    const commerce = await caller.save({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...INPUT.details,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan: INPUT.plan,
      flyer: INPUT.flyer,
      catalog: INPUT.catalog,
    });

    expect(commerce.details.offersEmergency24h).toBe(false);
    expect(commerce.details.offers24hService).toBe(true);
  });

  it("drops legacy custom categories and subcategories", async () => {
    const { caller } = callerFor();

    const saved = await caller.save({
      ...INPUT,
      classification: {
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      },
    });

    expect(saved.classification).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    const trade = await caller.save({
      ...INPUT,
      classification: {
        category: "trades",
        subcategory: "other-trade",
        categoryOther: null,
        subcategoryOther: "Herrería",
      },
    });

    expect(trade.classification).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });

  it("rejects an invalid plan selection", async () => {
    const { caller } = callerFor();

    await expect(
      caller.save({
        ...INPUT,
        plan: { planId: "enterprise", billingPeriod: "annual" } as never,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(
      caller.save({
        ...INPUT,
        plan: { planId: null, billingPeriod: "weekly" } as never,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects an invalid flyer payload", async () => {
    const { caller } = callerFor();

    await expect(
      caller.save({
        ...INPUT,
        flyer: { ownsMedia: "yes" } as never,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("persists and normalizes catalog content for the selected plan", async () => {
    const { caller } = callerFor();

    const product = {
      id: "product-1",
      name: "  Cuernito ",
      priceCents: 4000,
      description: "  Horneado ",
      ingredients: [" Harina ", "Harina"],
      allergens: ["gluten"] as Array<"gluten">,
      partCode: "",
      brand: "",
      condition: null,
      warranty: "",
      compatibility: [],
      ownsMedia: true,
    };

    const saved = await caller.save({
      ...INPUT,
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      plan: { planId: "commerce", billingPeriod: "annual" },
      catalog: {
        products: [product],
        services: [
          { id: "service-1", name: "Servicio", description: "", modality: null, priceCents: null },
        ],
        workEntries: [],
        workPhotos: { ownsMedia: true },
      },
    });

    expect(saved.catalog.products[0]).toMatchObject({
      name: "Cuernito",
      description: "Horneado",
      ingredients: ["Harina"],
    });
    expect(saved.catalog.services).toEqual([]);
    expect(saved.catalog.workPhotos).toEqual({ ownsMedia: false });
  });

  it("rejects invalid catalog payloads", async () => {
    const { caller } = callerFor();

    await expect(
      caller.save({
        ...INPUT,
        catalog: {
          ...INPUT.catalog,
          products: [
            {
              id: "product-1",
              name: "Cuernito",
              priceCents: 0,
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
        } as never,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
