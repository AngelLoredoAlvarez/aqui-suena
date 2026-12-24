import type { Subscription } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryHourRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-hour-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { createSearchRouter } from "@aqui-suena/api/server/routers/directory/search";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-01T18:00:00Z");

function business(
  overrides: Partial<Business> & Pick<Business, "id" | "name" | "category">,
): Business {
  return {
    accountId: `acc-${overrides.id}`,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "America/Mexico_City",
    delivery: false,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function hour(businessId: string): Hour {
  return { id: `${businessId}-h`, businessId, day: 2, openMinute: 0, closeMinute: 1440 };
}

function product(id: string, businessId: string, name: string, price: number): Product {
  return { id, businessId, name, description: null, price, createdAt: NOW };
}

function subscription(accountId: string, planId: Subscription["planId"]): Subscription {
  return {
    id: `sub-${accountId}`,
    accountId,
    planId,
    billingInterval: "monthly",
    status: "active",
    startedAt: new Date("2026-01-01T00:00:00Z"),
    endsAt: null,
    graceEnd: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeRouter(input: {
  businesses: Business[];
  products?: Product[];
  hours?: Hour[];
  subscriptions?: Subscription[];
}) {
  return createSearchRouter({
    business: new InMemoryBusinessRepository(input.businesses),
    product: new InMemoryProductRepository(input.products ?? []),
    hour: new InMemoryHourRepository(input.hours ?? []),
    photo: new InMemoryPhotoRepository([]),
    media: new InMemoryMediaRepository([]),
    storage: new InMemoryObjectStorage(),
    subscription: new InMemorySubscriptionRepository(input.subscriptions ?? []),
  });
}

describe("search.businesses", () => {
  it("returns the matching businesses with their match source", async () => {
    const caller = makeRouter({
      businesses: [
        business({ id: "casa", name: "Casa Rosa", category: "food" }),
        business({ id: "ferreteria", name: "Ferretería El Tornillo", category: "hardware" }),
      ],
    }).createCaller({ user: null });

    await expect(caller.businesses({ q: "casa" })).resolves.toMatchObject([
      { id: "casa", match: "name", product: null },
    ]);
  });

  it("returns a product match with its price", async () => {
    const caller = makeRouter({
      businesses: [business({ id: "casa", name: "Desayunos Casa Rosa", category: "food" })],
      products: [product("p-1", "casa", "Licuado de fresa", 4500)],
    }).createCaller({ user: null });

    await expect(caller.businesses({ q: "licuado" })).resolves.toMatchObject([
      { id: "casa", match: "product", product: { name: "Licuado de fresa", price: 4500 } },
    ]);
  });

  it("passes the category and subcategory filters", async () => {
    const caller = makeRouter({
      businesses: [
        business({
          id: "laundry",
          name: "Lavandería León",
          category: "trades",
          subcategory: "laundry",
        }),
        business({
          id: "electrician",
          name: "Electricidad Rangel",
          category: "trades",
          subcategory: "electrician",
        }),
      ],
    }).createCaller({ user: null });

    await expect(
      caller.businesses({ q: "la", category: "trades", subcategory: "laundry" }),
    ).resolves.toMatchObject([{ id: "laundry" }]);
  });

  it("ranks paid plans first", async () => {
    const caller = makeRouter({
      businesses: [
        business({ id: "community", name: "Casa Comunidad", category: "food", accountId: "acc-c" }),
        business({ id: "commerce", name: "Casa Comercio", category: "food", accountId: "acc-m" }),
      ],
      hours: [hour("community"), hour("commerce")],
      subscriptions: [subscription("acc-m", "commerce")],
    }).createCaller({ user: null });

    const result = await caller.businesses({ q: "casa" });

    expect(result.map((item) => item.id)).toEqual(["commerce", "community"]);
  });

  it("browses a category without a term", async () => {
    const caller = makeRouter({
      businesses: [
        business({ id: "hardware", name: "Ferretería El Tornillo", category: "hardware" }),
        business({ id: "food", name: "Casa Rosa", category: "food" }),
      ],
    }).createCaller({ user: null });

    await expect(caller.businesses({ category: "hardware" })).resolves.toMatchObject([
      { id: "hardware", match: "category", product: null },
    ]);
  });

  it("rejects an empty term and a subcategory from another giro", async () => {
    const caller = makeRouter({ businesses: [] }).createCaller({ user: null });

    await expect(caller.businesses({ q: "" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      caller.businesses({ q: "x", category: "trades", subcategory: "lawyer" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
