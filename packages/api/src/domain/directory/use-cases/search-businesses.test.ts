import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { Subscription } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type {
  BusinessSearchFilters,
  BusinessSearchItem,
} from "@aqui-suena/api/domain/directory/contracts/search";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { Photo } from "@aqui-suena/api/domain/directory/model/photo";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import {
  type SearchBusinessesDeps,
  type SearchBusinessesInput,
  searchBusinesses,
} from "@aqui-suena/api/domain/directory/use-cases/search-businesses";
import type { Media } from "@aqui-suena/api/domain/media/media";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryHourRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-hour-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { describe, expect, it, vi } from "vitest";

// 2026-12-01T18:00:00Z is 12:00 in America/Mexico_City, a Tuesday.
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

function subscription(accountId: string, planId: PlanId): Subscription {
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

function openHours(businessId: string): Hour[] {
  return Array.from({ length: 7 }, (_, day) => ({
    id: `${businessId}-h${day}`,
    businessId,
    day,
    openMinute: 8 * 60,
    closeMinute: 20 * 60,
  }));
}

function product(id: string, businessId: string, name: string, price: number): Product {
  return { id, businessId, name, description: null, price, createdAt: NOW };
}

function deps(options: {
  businesses: Business[];
  products?: Product[];
  hours?: Hour[];
  subscriptions?: Subscription[];
  photos?: Photo[];
  media?: Media[];
}): SearchBusinessesDeps {
  const subscription = new InMemorySubscriptionRepository(options.subscriptions ?? []);

  return {
    business: new InMemoryBusinessRepository(options.businesses),
    product: new InMemoryProductRepository(options.products ?? []),
    hour: new InMemoryHourRepository(options.hours ?? []),
    photo: new InMemoryPhotoRepository(options.photos ?? []),
    media: new InMemoryMediaRepository(options.media ?? []),
    storage: new InMemoryObjectStorage(),
    resolvePlans: async (accountIds, now) => {
      const active = await subscription.getActiveByAccounts(accountIds, now);

      return new Map(active.map((row) => [row.accountId, resolvePlan(row, now)]));
    },
  };
}

function query(q: string, overrides: Partial<BusinessSearchFilters> = {}): SearchBusinessesInput {
  return {
    q,
    category: null,
    subcategory: null,
    openNow: false,
    delivery: false,
    limit: 20,
    ...overrides,
  };
}

describe("searchBusinesses", () => {
  it("loads candidates with one batch call per repository", async () => {
    const first = business({ id: "casa", name: "Casa Rosa", category: "food" });
    const second = business({ id: "taller", name: "Taller Sur", category: "food" });
    const searchDeps = deps({
      businesses: [first, second],
      products: [product("p-1", "casa", "Licuado", 4500)],
      hours: [...openHours("casa"), ...openHours("taller")],
      photos: [
        {
          id: "ph-1",
          businessId: "casa",
          workEntryId: null,
          productId: null,
          kind: "logo",
          mediaId: "med-logo",
          url: null,
          createdAt: NOW,
        },
      ],
      media: [
        {
          id: "med-logo",
          ownerId: "acc-casa",
          businessId: "casa",
          kind: "product-photo",
          r2Key: "media/v1/acc-casa/businesses/casa/logo.jpg",
          mime: "image/jpeg",
          size: 1,
          createdAt: NOW,
        },
      ],
    });

    const productBatch = vi.spyOn(searchDeps.product, "listAllByBusinesses");
    const hourBatch = vi.spyOn(searchDeps.hour, "listByBusinesses");
    const photoBatch = vi.spyOn(searchDeps.photo, "listAllByBusinesses");
    const mediaBatch = vi.spyOn(searchDeps.media, "getByIds");
    const plans = vi.spyOn(searchDeps, "resolvePlans");

    await searchBusinesses(searchDeps, query("", { category: "food" }), NOW);

    expect(productBatch).toHaveBeenCalledTimes(1);
    expect(hourBatch).toHaveBeenCalledTimes(1);
    expect(photoBatch).toHaveBeenCalledTimes(1);
    expect(mediaBatch).toHaveBeenCalledTimes(1);
    expect(plans).toHaveBeenCalledTimes(1);
    expect(plans.mock.calls[0]?.[0]).toEqual(["acc-casa", "acc-taller"]);
  });

  it("matches the name without accents or case", async () => {
    const ferreteria = business({
      id: "ferreteria",
      name: "Ferretería El Tornillo",
      category: "hardware",
    });

    const result = await searchBusinesses(
      deps({ businesses: [ferreteria] }),
      query("ferreteria"),
      NOW,
    );

    expect(result).toMatchObject([{ id: "ferreteria", match: "name", product: null }]);
  });

  it("matches a product and returns its name and price", async () => {
    const casa = business({ id: "casa", name: "Desayunos Casa Rosa", category: "food" });
    const licuado = product("p-licuado", "casa", "Licuado de fresa", 4500);

    const result = await searchBusinesses(
      deps({ businesses: [casa], products: [licuado] }),
      query("licuado"),
      NOW,
    );

    expect(result[0]).toMatchObject({
      id: "casa",
      match: "product",
      product: { name: "Licuado de fresa", price: 4500 },
    });
  });

  it("matches the free-text category", async () => {
    const abarrotes = business({
      id: "abarrotes",
      name: "Doña Mari",
      category: "other",
      categoryOther: "Abarrotes",
    });

    const result = await searchBusinesses(
      deps({ businesses: [abarrotes] }),
      query("abarrotes"),
      NOW,
    );

    expect(result).toMatchObject([{ id: "abarrotes", match: "category", product: null }]);
  });

  it("prefers the name over a product match", async () => {
    const casa = business({ id: "casa", name: "Casa Rosa", category: "food" });
    const productHit = product("p-casa", "casa", "Casa de fresa", 4500);

    const result = await searchBusinesses(
      deps({ businesses: [casa], products: [productHit] }),
      query("casa"),
      NOW,
    );

    expect(result[0]).toMatchObject({ match: "name", product: null });
  });

  it("ranks paid plans first and keeps the name order inside a plan", async () => {
    const businesses = [
      business({ id: "c-community", name: "Casa Tres", category: "food" }),
      business({ id: "c-trades", name: "Casa Dos", category: "food" }),
      business({ id: "c-commerce", name: "Casa Uno", category: "food" }),
      business({ id: "c-commerce-b", name: "Casa Cero", category: "food" }),
    ];
    const subscriptions = [
      subscription("acc-c-commerce", "commerce"),
      subscription("acc-c-commerce-b", "commerce"),
      subscription("acc-c-trades", "trades"),
    ];

    const result = await searchBusinesses(deps({ businesses, subscriptions }), query("casa"), NOW);

    expect(result.map((item: BusinessSearchItem) => item.id)).toEqual([
      "c-commerce-b",
      "c-commerce",
      "c-trades",
      "c-community",
    ]);
  });

  it("filters by category and subcategory", async () => {
    const laundry = business({
      id: "laundry",
      name: "Servicios Lavandería",
      category: "trades",
      subcategory: "laundry",
    });
    const electrician = business({
      id: "electrician",
      name: "Servicios Eléctricos",
      category: "trades",
      subcategory: "electrician",
    });
    const food = business({ id: "food", name: "Servicios Comida", category: "food" });
    const repositories = deps({ businesses: [laundry, electrician, food] });

    expect(
      (await searchBusinesses(repositories, query("servicios", { category: "trades" }), NOW)).map(
        (item) => item.id,
      ),
    ).toEqual(["electrician", "laundry"]);
    expect(
      await searchBusinesses(
        repositories,
        query("servicios", { category: "trades", subcategory: "laundry" }),
        NOW,
      ),
    ).toMatchObject([{ id: "laundry" }]);
  });

  it("browses a category when the term is empty", async () => {
    const hardware = business({
      id: "hardware",
      name: "Ferretería El Tornillo",
      category: "hardware",
    });

    const food = business({ id: "food", name: "Casa Rosa", category: "food" });

    const result = await searchBusinesses(
      deps({ businesses: [hardware, food] }),
      query("", { category: "hardware" }),
      NOW,
    );

    expect(result).toMatchObject([{ id: "hardware", match: "category", product: null }]);
  });

  it("filters open now and delivery", async () => {
    const open = business({
      id: "open",
      name: "Servicios Abiertos",
      category: "trades",
      subcategory: "cleaning",
      delivery: true,
    });
    const closed = business({
      id: "closed",
      name: "Servicios Cerrados",
      category: "trades",
      subcategory: "cleaning",
    });
    const repositories = deps({ businesses: [open, closed], hours: openHours("open") });

    expect(
      (await searchBusinesses(repositories, query("servicios", { openNow: true }), NOW)).map(
        (item) => item.id,
      ),
    ).toEqual(["open"]);
    expect(
      (await searchBusinesses(repositories, query("servicios", { delivery: true }), NOW)).map(
        (item) => item.id,
      ),
    ).toEqual(["open"]);
  });

  it("excludes hidden businesses", async () => {
    const hidden = business({
      id: "hidden",
      name: "Casa Oculta",
      category: "food",
      hiddenAt: NOW,
    });

    expect(await searchBusinesses(deps({ businesses: [hidden] }), query("casa"), NOW)).toEqual([]);
  });

  it("returns no results for an unmatched or empty term", async () => {
    const casa = business({ id: "casa", name: "Casa Rosa", category: "food" });
    const repositories = deps({ businesses: [casa] });

    expect(await searchBusinesses(repositories, query("zzz"), NOW)).toEqual([]);
    expect(await searchBusinesses(repositories, query(""), NOW)).toEqual([]);
  });

  it("respects the limit", async () => {
    const businesses = [
      business({ id: "a", name: "Casa A", category: "food" }),
      business({ id: "b", name: "Casa B", category: "food" }),
    ];

    const result = await searchBusinesses(deps({ businesses }), query("casa", { limit: 1 }), NOW);

    expect(result).toHaveLength(1);
  });

  it("resolves the logo URL from the business logo photo", async () => {
    const casa = business({ id: "casa", name: "Casa Rosa", category: "food" });

    const photo = (id: string, kind: Photo["kind"], mediaId: string): Photo => ({
      id,
      businessId: "casa",
      workEntryId: null,
      productId: null,
      kind,
      mediaId,
      url: null,
      createdAt: NOW,
    });

    const result = await searchBusinesses(
      deps({
        businesses: [casa],
        photos: [photo("p-work", "work", "med-work"), photo("p-logo", "logo", "med-logo")],
        media: [
          {
            id: "med-logo",
            ownerId: "acc-casa",
            businessId: "casa",
            kind: "product-photo",
            r2Key: "media/v1/acc-casa/businesses/casa/logo.jpg",
            mime: "image/jpeg",
            size: 1,
            createdAt: NOW,
          },
        ],
      }),
      query("casa"),
      NOW,
    );

    expect(result[0]?.logoUrl).toBe(
      "https://fake.r2/media/v1/acc-casa/businesses/casa/logo.jpg?signed=1",
    );
  });

  it("returns a null logo URL when the business has no logo photo", async () => {
    const casa = business({ id: "casa", name: "Casa Rosa", category: "food" });
    const result = await searchBusinesses(deps({ businesses: [casa] }), query("casa"), NOW);

    expect(result[0]?.logoUrl).toBeNull();
  });
});
