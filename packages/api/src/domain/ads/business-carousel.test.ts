import {
  type BusinessCarouselDeps,
  getBusinessCarousel,
} from "@aqui-suena/api/domain/ads/business-carousel";
import type { Subscription } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Flyer } from "@aqui-suena/api/domain/directory/model/flyer";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { Photo } from "@aqui-suena/api/domain/directory/model/photo";
import type { Media } from "@aqui-suena/api/domain/media/media";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryFlyerRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-flyer-repository";
import { InMemoryHourRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-hour-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { describe, expect, it, vi } from "vitest";

function makeBusiness(overrides: Partial<Business> = {}): Business {
  return {
    id: "b-1",
    accountId: "acc-1",
    name: "Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "America/Mexico_City",
    delivery: true,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: new Date(),
    updatedAt: new Date("2026-11-06T10:00:00-06:00"),
    ...overrides,
  };
}

function makeFlyer(businessId: string): Flyer {
  return {
    id: `f-${businessId}`,
    businessId,
    mediaId: `med-${businessId}`,
    url: null,
    replacedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function makeHour(businessId: string, day = 5): Hour {
  return {
    id: `h-${businessId}`,
    businessId,
    day,
    openMinute: 480,
    closeMinute: 1080,
  };
}

function makeSubscription(accountId: string, planId: Subscription["planId"]): Subscription {
  return {
    id: `s-${accountId}`,
    accountId,
    planId,
    billingInterval: "monthly",
    status: "active",
    startedAt: new Date("2026-01-01T00:00:00Z"),
    endsAt: new Date("2027-01-01T00:00:00Z"),
    graceEnd: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function makeDeps(
  businesses: Business[],
  flyers: Flyer[] = [],
  hours: Hour[] = [],
  subs: Subscription[] = [],
  photos: Photo[] = [],
  logoMedia: Media[] = [],
): BusinessCarouselDeps {
  return {
    businessRepository: new InMemoryBusinessRepository(businesses),
    flyerRepository: new InMemoryFlyerRepository(flyers),
    hourRepository: new InMemoryHourRepository(hours),
    photoRepository: new InMemoryPhotoRepository(photos),
    subscriptionRepository: new InMemorySubscriptionRepository(subs),
    mediaRepository: new InMemoryMediaRepository([
      ...flyers.map((flyer) => ({
        id: `med-${flyer.businessId}`,
        ownerId: "acc-1",
        businessId: flyer.businessId,
        kind: "flyer" as const,
        r2Key: `media/${flyer.id}.jpg`,
        mime: "image/jpeg",
        size: 1,
        createdAt: new Date(),
      })),
      ...logoMedia,
    ]),
    storage: new InMemoryObjectStorage(),
  };
}

const now = new Date("2026-11-06T12:00:00-06:00");

describe("getBusinessCarousel", () => {
  it("returns an empty array when there are no businesses", async () => {
    const deps = makeDeps([]);

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result).toEqual([]);
  });

  it("includes the business logo URL when a logo photo exists", async () => {
    const business = makeBusiness({ id: "b-1" });
    const logoMedia: Media = {
      id: "med-logo",
      ownerId: "acc-1",
      businessId: "b-1",
      kind: "product-photo",
      r2Key: "media/v1/acc/businesses/b-1/logo.jpg",
      mime: "image/jpeg",
      size: 1,
      createdAt: new Date(),
    };
    const logoPhoto: Photo = {
      id: "p-logo",
      businessId: "b-1",
      workEntryId: null,
      productId: null,
      kind: "logo",
      mediaId: "med-logo",
      url: null,
      createdAt: new Date(),
    };
    const deps = makeDeps(
      [business],
      [makeFlyer("b-1")],
      [makeHour("b-1")],
      [],
      [logoPhoto],
      [logoMedia],
    );

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result).toHaveLength(1);
    expect(result[0]?.logoUrl).toBe(
      "https://fake.r2/media/v1/acc/businesses/b-1/logo.jpg?signed=1",
    );
  });

  it("excludes hidden businesses even when they have a flyer", async () => {
    const hidden = makeBusiness({ id: "b-1", hiddenAt: new Date("2026-11-01T00:00:00-06:00") });
    const deps = makeDeps([hidden], [makeFlyer("b-1")], [makeHour("b-1")], []);

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result).toEqual([]);
  });

  it("excludes businesses without a flyer", async () => {
    const b = makeBusiness({ id: "b-1" });
    const deps = makeDeps([b], [], [makeHour("b-1")], []);

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result).toEqual([]);
  });

  it("gives commerce 3 appearances and community 1, interleaved", async () => {
    const community = makeBusiness({ id: "c-1", accountId: "acc-c", name: "Comunidad Biz" });
    const commerce = makeBusiness({ id: "m-1", accountId: "acc-m", name: "Comercio Biz" });
    const deps = makeDeps(
      [community, commerce],
      [makeFlyer("c-1"), makeFlyer("m-1")],
      [makeHour("c-1"), makeHour("m-1")],
      [makeSubscription("acc-m", "commerce")],
    );

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    const names = result.map((i) => i.name);

    expect(names.filter((n) => n === "Comercio Biz")).toHaveLength(3);
    expect(names.filter((n) => n === "Comunidad Biz")).toHaveLength(1);
    expect(result.find((item) => item.id === "m-1")?.plan).toBe("commerce");
    expect(result.find((item) => item.id === "c-1")?.plan).toBe("community");

    let consecutivePairs = 0;

    for (let i = 1; i < names.length; i++) {
      if (names[i] === names[i - 1]) consecutivePairs++;
    }
    expect(consecutivePairs).toBeLessThanOrEqual(1);
  });

  it("loads every business with one batch call per repository", async () => {
    const first = makeBusiness({ id: "b-1", accountId: "acc-1" });
    const second = makeBusiness({ id: "b-2", accountId: "acc-2" });
    const deps = makeDeps(
      [first, second],
      [makeFlyer("b-1"), makeFlyer("b-2")],
      [makeHour("b-1"), makeHour("b-2")],
    );

    const flyerBatch = vi.spyOn(deps.flyerRepository, "listByBusinesses");
    const flyerSingle = vi.spyOn(deps.flyerRepository, "listByBusiness");
    const hourBatch = vi.spyOn(deps.hourRepository, "listByBusinesses");
    const photoBatch = vi.spyOn(deps.photoRepository, "listAllByBusinesses");
    const subscriptionBatch = vi.spyOn(deps.subscriptionRepository, "getActiveByAccounts");

    await getBusinessCarousel(deps, now, "https://api.test");

    expect(flyerBatch).toHaveBeenCalledTimes(1);
    expect(flyerBatch).toHaveBeenCalledWith(["b-1", "b-2"]);
    expect(flyerSingle).not.toHaveBeenCalled();
    expect(hourBatch).toHaveBeenCalledTimes(1);
    expect(photoBatch).toHaveBeenCalledTimes(1);
    expect(subscriptionBatch).toHaveBeenCalledTimes(1);
    expect(subscriptionBatch.mock.calls[0]?.[0]).toEqual(["acc-1", "acc-2"]);
  });

  it("uses recency as tie-breaker within the same plan", async () => {
    const older = makeBusiness({
      id: "o-1",
      accountId: "acc-o",
      name: "Older",
      updatedAt: new Date("2026-11-05T10:00:00-06:00"),
    });

    const newer = makeBusiness({
      id: "n-1",
      accountId: "acc-n",
      name: "Newer",
      updatedAt: new Date("2026-11-06T09:00:00-06:00"),
    });

    const deps = makeDeps(
      [older, newer],
      [makeFlyer("o-1"), makeFlyer("n-1")],
      [makeHour("o-1"), makeHour("n-1")],
      [],
    );

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result.map((i) => i.name)).toEqual(["Newer", "Older"]);
  });

  it("derives isOpen from hours + timezone + now", async () => {
    const b = makeBusiness({ id: "b-1" });
    const deps = makeDeps([b], [makeFlyer("b-1")], [makeHour("b-1", 5)], []);

    const result = await getBusinessCarousel(deps, now, "https://api.test");

    expect(result[0]?.isOpen).toBe(true);
  });
});
