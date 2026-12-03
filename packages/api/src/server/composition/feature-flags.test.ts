import { createFeatureFlags } from "@aqui-suena/api/server/composition/feature-flags";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { describe, expect, it } from "vitest";

describe("createFeatureFlags", () => {
  it("uses the environment adapter when no Flagship binding exists", async () => {
    const flags = createFeatureFlags({
      MEDIA_CONTEXT_ENABLED: "true",
    } as unknown as WorkerEnv);

    expect(await flags.isEnabled("mediaContext")).toBe(true);
  });

  it("prefers the Flagship binding when it is configured", async () => {
    const flags = createFeatureFlags({
      MEDIA_CONTEXT_ENABLED: "true",
      FLAGS: {
        async getBooleanValue() {
          return false;
        },
      },
    } as unknown as WorkerEnv);

    expect(await flags.isEnabled("mediaContext")).toBe(false);
  });

  it("falls back to the environment when Flagship throws", async () => {
    const flags = createFeatureFlags({
      MEDIA_CONTEXT_ENABLED: "true",
      FLAGS: {
        async getBooleanValue() {
          throw new Error("flagship unavailable");
        },
      },
    } as unknown as WorkerEnv);

    expect(await flags.isEnabled("mediaContext")).toBe(true);
  });
});
