import type {
  Subscription,
  SubscriptionRepository,
} from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import { SubscriptionAccountPlanResolver } from "@aqui-suena/api/infrastructure/billing/subscription-account-plan-resolver";
import { describe, expect, it } from "vitest";

const DAY = 24 * 60 * 60 * 1000;

function subscription(overrides: Partial<Subscription> = {}): Subscription {
  const now = Date.now();

  return {
    id: "sub-1",
    accountId: "acc-1",
    planId: "commerce",
    billingInterval: "monthly",
    status: "active",
    startedAt: new Date(now - DAY),
    endsAt: new Date(now + 30 * DAY),
    graceEnd: null,
    createdAt: new Date(now - DAY),
    updatedAt: new Date(now - DAY),
    ...overrides,
  };
}

function resolver(active: Subscription | null) {
  const calls: string[] = [];
  const subscriptions = {
    async getActive(accountId: string) {
      calls.push(accountId);

      return active;
    },
  } as Pick<SubscriptionRepository, "getActive">;

  return { resolver: new SubscriptionAccountPlanResolver(subscriptions), calls };
}

describe("SubscriptionAccountPlanResolver", () => {
  it("resolves the plan of the active subscription", async () => {
    const { resolver: resolve, calls } = resolver(subscription());

    expect(await resolve.resolve("acc-1")).toBe("commerce");
    expect(calls).toEqual(["acc-1"]);
  });

  it("falls back to community without an active subscription", async () => {
    const { resolver: resolve } = resolver(null);

    expect(await resolve.resolve("acc-2")).toBe("community");
  });

  it("keeps a cancelled plan until its period ends", async () => {
    const { resolver: resolve } = resolver(
      subscription({ status: "cancelled", endsAt: new Date(Date.now() + DAY) }),
    );

    expect(await resolve.resolve("acc-3")).toBe("commerce");
  });
});
