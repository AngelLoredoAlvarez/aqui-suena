import { DEFAULT_PLAN_CATALOG } from "@aqui-suena/api/domain/plans/catalog";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";

export type { PlanId };

export type PlanOffer = {
  readonly id: PlanId;
  readonly priceMonthly: number;
  readonly priceAnnual: number;
  readonly currency: string;
  readonly maxBusinesses: number;
  readonly services: number;
  readonly products: number;
  readonly workEntries: number;
  readonly workEntriesPerService: number;
  readonly workPhotosPerEntry: number;
  readonly photosPerService: number;
  readonly photosPerProduct: number;
  readonly carouselAppearances: number;
  readonly flyerCooldownDays: number;
};

export const PLAN_OFFERS: readonly PlanOffer[] = DEFAULT_PLAN_CATALOG.map((plan) => ({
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
}));

export function planOffer(id: PlanId): PlanOffer {
  const offer = PLAN_OFFERS.find((candidate) => candidate.id === id);

  if (offer === undefined) {
    throw new Error(`Unknown plan offer: ${id}`);
  }

  return offer;
}
