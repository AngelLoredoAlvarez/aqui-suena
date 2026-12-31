import { PLAN_OFFERS, planOffer } from "@aqui-suena/api/client/plans";
import { DEFAULT_PLAN_CATALOG } from "@aqui-suena/api/domain/plans/catalog";
import { describe, expect, it } from "vitest";

describe("client plan offers", () => {
  it("projects the three plans from the default catalog in order", () => {
    expect(PLAN_OFFERS.map((offer) => offer.id)).toEqual(["community", "trades", "commerce"]);
  });

  it("keeps prices and limits aligned with the shared plan catalog", () => {
    for (const plan of DEFAULT_PLAN_CATALOG) {
      expect(planOffer(plan.id)).toEqual({
        id: plan.id,
        priceMonthly: plan.priceMonthly,
        priceAnnual: plan.priceAnnual,
        currency: plan.currency,
        maxBusinesses: plan.entitlements.maxBusinesses,
        services: plan.entitlements.services,
        products: plan.entitlements.products,
        workEntries: plan.entitlements.workEntries,
        workEntriesPerService: plan.entitlements.workEntriesPerService,
        workPhotosPerEntry: plan.entitlements.workPhotosPerEntry,
        photosPerService: plan.entitlements.photosPerService,
        photosPerProduct: plan.entitlements.photosPerProduct,
        carouselAppearances: plan.entitlements.carouselAppearances,
        flyerCooldownDays: plan.entitlements.flyerCooldownDays,
      });
    }
  });
});
