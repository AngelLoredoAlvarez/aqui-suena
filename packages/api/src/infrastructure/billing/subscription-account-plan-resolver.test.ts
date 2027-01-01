import type {
  Subscription,
  SubscriptionRepository,
} from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import { SubscriptionAccountPlanResolver } from "@aqui-suena/api/infrastructure/billing/subscription-account-plan-resolver";
import { describe, expect, it } from "vitest";

function subscription(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: "sub-1",
    accountId: "acc-1",
    planId: "commerce",
    billingInterval: "monthly",
    status: "active",
    startedAt: new Date("2020-01-01T00:00:00Z"),
    endsAt: new Date("2099-01-01T00:00:00Z"),
    graceEnd: null,
    createdAt: new Date("2020-01-01T00:00:00Z"),
    updatedAt: new Date("2020-01-01T00:00:00Z"),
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
      subscription({ status: "cancelled", endsAt: new Date("2099-01-01T00:00:00Z") }),
    );

    expect(await resolve.resolve("acc-3")).toBe("commerce");
  });
});
