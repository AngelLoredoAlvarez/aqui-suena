import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { getEntitlements } from "@aqui-suena/api/domain/plans/entitlements";
import { protectedProcedure, router } from "@aqui-suena/api/server/trpc/trpc";

export type SpotsRouterDeps = {
  readonly flags?: Pick<FeatureFlags, "isEnabled">;
  readonly subscription: SubscriptionRepository;
};

async function spotsUploadEnabled(
  flags: Pick<FeatureFlags, "isEnabled"> | undefined,
): Promise<boolean> {
  if (flags === undefined) {
    return false;
  }

  try {
    return await flags.isEnabled("spotsUpload");
  } catch {
    return false;
  }
}

export function createSpotsRouter(deps: SpotsRouterDeps) {
  return router({
    status: protectedProcedure.query(async ({ ctx }) => {
      const enabled = await spotsUploadEnabled(deps.flags);
      const plan = resolvePlan(await deps.subscription.getActive(ctx.user.accountId));

      return {
        enabled,
        eligible: getEntitlements(plan).spotEligible,
      };
    }),
  });
}
