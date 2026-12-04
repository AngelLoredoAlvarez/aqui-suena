import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";

/**
 * Resolves the plan that currently governs an account. The active subscription
 * is the source of truth; `accounts.plan_id` is a denormalized copy that may lag
 * behind billing changes.
 */
export interface AccountPlanResolver {
  resolve(accountId: string): Promise<PlanId>;
}
