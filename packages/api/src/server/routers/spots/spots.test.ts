import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { createSpotsRouter } from "@aqui-suena/api/server/routers/spots/spots";
import { describe, expect, it } from "vitest";

type FlagName = Parameters<FeatureFlags["isEnabled"]>[0];

function flags(enabled: boolean | "throw"): Pick<FeatureFlags, "isEnabled"> {
  return {
    async isEnabled(key: FlagName) {
      if (enabled === "throw") {
        throw new Error("flag store unavailable");
      }

      return key === "spotsUpload" ? enabled : false;
    },
  };
}

async function subscriptionFor(
  plan: "trades" | "commerce",
): Promise<InMemorySubscriptionRepository> {
  const repository = new InMemorySubscriptionRepository([]);

  await repository.create(
    "acc-1",
    plan,
    new Date("2024-01-01T00:00:00Z"),
    new Date("2999-01-01T00:00:00Z"),
  );

  return repository;
}

async function callerFor(options: {
  spotsUpload?: boolean | "throw";
  plan?: "trades" | "commerce";
}) {
  const subscription =
    options.plan === undefined
      ? new InMemorySubscriptionRepository([])
      : await subscriptionFor(options.plan);

  const router = createSpotsRouter({
    flags: options.spotsUpload === undefined ? undefined : flags(options.spotsUpload),
    subscription,
  });

  return router.createCaller({ user: { id: "u1", accountId: "acc-1" } });
}

describe("spots router", () => {
  it("requires authentication", async () => {
    const router = createSpotsRouter({
      flags: flags(true),
      subscription: new InMemorySubscriptionRepository([]),
    });

    const caller = router.createCaller({ user: null });

    await expect(caller.status()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("reports the feature flag and plan eligibility", async () => {
    expect(await (await callerFor({ spotsUpload: true })).status()).toEqual({
      enabled: true,
      eligible: false,
    });
    expect(await (await callerFor({ spotsUpload: true, plan: "trades" })).status()).toEqual({
      enabled: true,
      eligible: false,
    });
    expect(await (await callerFor({ spotsUpload: true, plan: "commerce" })).status()).toEqual({
      enabled: true,
      eligible: true,
    });
  });

  it("reports disabled when the flag is off, missing or failing", async () => {
    expect(await (await callerFor({ spotsUpload: false, plan: "commerce" })).status()).toEqual({
      enabled: false,
      eligible: true,
    });
    expect(await (await callerFor({ plan: "commerce" })).status()).toEqual({
      enabled: false,
      eligible: true,
    });
    expect(await (await callerFor({ spotsUpload: "throw", plan: "commerce" })).status()).toEqual({
      enabled: false,
      eligible: true,
    });
  });
});
