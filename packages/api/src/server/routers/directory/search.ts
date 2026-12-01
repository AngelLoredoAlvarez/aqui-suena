import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import {
  businessSearchInput,
  businessSearchOutput,
} from "@aqui-suena/api/domain/directory/contracts/search";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import { searchBusinesses } from "@aqui-suena/api/domain/directory/use-cases/search-businesses";
import { publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";

export type SearchRouterDeps = {
  readonly business: BusinessRepository;
  readonly product: ProductRepository;
  readonly hour: HourRepository;
  readonly subscription: SubscriptionRepository;
};

export function createSearchRouter(deps: SearchRouterDeps) {
  const resolveBusinessPlan = async (accountId: string, now: Date) =>
    resolvePlan(await deps.subscription.getActive(accountId, now), now);

  return router({
    businesses: publicProcedure
      .input(businessSearchInput)
      .output(businessSearchOutput)
      .query(async ({ input }) =>
        searchBusinesses(
          {
            business: deps.business,
            product: deps.product,
            hour: deps.hour,
            resolvePlan: resolveBusinessPlan,
          },
          {
            q: input.q,
            category: input.category ?? null,
            subcategory: input.subcategory ?? null,
            openNow: input.openNow,
            delivery: input.delivery,
            limit: input.limit,
          },
        ),
      ),
  });
}
