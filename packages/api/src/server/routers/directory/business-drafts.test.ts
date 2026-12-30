import { InMemoryBusinessDraftRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-draft-repository";
import { createBusinessDraftsRouter } from "@aqui-suena/api/server/routers/directory/business-drafts";
import { describe, expect, it } from "vitest";

const INPUT = {
  classification: {
    category: "other" as const,
    subcategory: null,
    categoryOther: "Librería",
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
  },
  plan: {
    planId: "trades" as const,
    billingPeriod: "annual" as const,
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
    });

    expect(saved.classification).toEqual({
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    });
    expect(saved.plan).toEqual(INPUT.plan);
    expect(saved.updatedAt).toEqual(expect.any(String));
    expect(await caller.get()).toEqual(saved);

    const otherAccount = callerFor("acc-2").caller;

    expect(await otherAccount.get()).toBeNull();
    expect(await repository.getByAccount("acc-1")).not.toBeNull();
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
});
