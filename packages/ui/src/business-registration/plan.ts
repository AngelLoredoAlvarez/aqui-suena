import type { BusinessCategory } from "@aqui-suena/api/categories";
import { PLAN_OFFERS, type PlanId, planOffer } from "@aqui-suena/api/client/plans";

export type { PlanId };

export const BUSINESS_BILLING_PERIODS = ["monthly", "annual"] as const;

export type BusinessBillingPeriod = (typeof BUSINESS_BILLING_PERIODS)[number];

export const DEFAULT_BUSINESS_BILLING_PERIOD: BusinessBillingPeriod = "annual";

export const BUSINESS_PLAN_ORDER: readonly PlanId[] = PLAN_OFFERS.map((offer) => offer.id);

const PRODUCT_CATEGORIES: ReadonlySet<BusinessCategory> = new Set([
  "food",
  "auto-parts",
  "hardware",
  "computing",
  "clothing",
]);

const SERVICE_CATEGORIES: ReadonlySet<BusinessCategory> = new Set([
  "trades",
  "professional",
  "health",
  "beauty",
]);

export function isBusinessBillingPeriod(value: unknown): value is BusinessBillingPeriod {
  return value === "monthly" || value === "annual";
}

export function recommendedBusinessPlan(category: BusinessCategory | null | undefined): PlanId {
  if (category !== null && category !== undefined) {
    if (PRODUCT_CATEGORIES.has(category)) {
      return "commerce";
    }

    if (SERVICE_CATEGORIES.has(category)) {
      return "trades";
    }
  }

  return "community";
}

export function businessPlanPriceCents(plan: PlanId, period: BusinessBillingPeriod): number {
  const offer = planOffer(plan);

  return period === "annual" ? offer.priceAnnual : offer.priceMonthly;
}

export function formatBusinessPlanPrice(cents: number): string {
  const pesos = Math.round(cents / 100);
  const grouped = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return `$${grouped}`;
}
