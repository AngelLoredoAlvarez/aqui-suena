import { getEntitlements, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { FlyerCooldownError } from "@aqui-suena/api/shared/domain-error";

const DAY_MS = 24 * 60 * 60 * 1000;

export function flyerCooldownEndsAt(plan: PlanId, replacedAt: Date): Date | null {
  const days = getEntitlements(plan).flyerCooldownDays;

  if (days <= 0) {
    return null;
  }

  return new Date(replacedAt.getTime() + days * DAY_MS);
}

export function assertFlyerReplacementAllowed(plan: PlanId, replacedAt: Date, now: Date): void {
  const nextAllowedAt = flyerCooldownEndsAt(plan, replacedAt);

  if (nextAllowedAt !== null && now.getTime() < nextAllowedAt.getTime()) {
    throw new FlyerCooldownError(nextAllowedAt);
  }
}
