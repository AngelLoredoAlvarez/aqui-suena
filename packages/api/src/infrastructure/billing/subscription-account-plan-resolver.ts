import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { AccountPlanResolver } from "@aqui-suena/api/domain/plans/account-plan";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";

export class SubscriptionAccountPlanResolver implements AccountPlanResolver {
  constructor(private readonly subscriptions: Pick<SubscriptionRepository, "getActive">) {}

  async resolve(accountId: string): Promise<PlanId> {
    return resolvePlan(await this.subscriptions.getActive(accountId));
  }
}
