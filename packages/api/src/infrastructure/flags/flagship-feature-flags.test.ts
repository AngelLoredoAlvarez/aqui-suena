import type { FeatureFlagContext } from "@aqui-suena/api/domain/flags/feature-flags";
import { EnvFeatureFlags } from "@aqui-suena/api/infrastructure/flags/env-feature-flags";
import { FlagshipFeatureFlags } from "@aqui-suena/api/infrastructure/flags/flagship-feature-flags";
import { describe, expect, it } from "vitest";

type Call = {
  key: string;
  defaultValue: boolean;
  context?: FeatureFlagContext;
};

function binding(result: boolean | Error) {
  const calls: Call[] = [];

  const flagship = {
    async getBooleanValue(key: string, defaultValue: boolean, context?: FeatureFlagContext) {
      calls.push({ key, defaultValue, context });

      if (result instanceof Error) {
        throw result;
      }

      return result;
    },
  };

  return { flagship, calls };
}

describe("FlagshipFeatureFlags", () => {
  it("evaluates the flag in Flagship with the fail-closed default and context", async () => {
    const { flagship, calls } = binding(true);

    const flags = new FlagshipFeatureFlags(
      flagship,
      new EnvFeatureFlags({ MEDIA_CONTEXT_ENABLED: "false" }),
    );

    const enabled = await flags.isEnabled("mediaContext", {
      accountId: "acc-1",
      businessId: "biz-1",
    });

    expect(enabled).toBe(true);
    expect(calls[0]).toEqual({
      key: "mediaContext",
      defaultValue: false,
      context: { accountId: "acc-1", businessId: "biz-1" },
    });
  });

  it("uses the environment fallback as the Flagship default when the flag is unset", async () => {
    const calls: Call[] = [];

    const flags = new FlagshipFeatureFlags(
      {
        async getBooleanValue(key: string, defaultValue: boolean, context?: FeatureFlagContext) {
          calls.push({ key, defaultValue, context });

          return defaultValue;
        },
      },
      new EnvFeatureFlags({ SPOTS_UPLOAD_ENABLED: "true" }),
    );

    expect(await flags.isEnabled("spotsUpload")).toBe(true);
    expect(calls[0]).toEqual({
      key: "spotsUpload",
      defaultValue: true,
      context: undefined,
    });
  });

  it("falls back to the environment when Flagship fails", async () => {
    const { flagship } = binding(new Error("flagship unavailable"));

    const flags = new FlagshipFeatureFlags(
      flagship,
      new EnvFeatureFlags({ MEDIA_CONTEXT_ENABLED: "true" }),
    );

    expect(await flags.isEnabled("mediaContext")).toBe(true);
  });

  it("uses the fail-closed default when Flagship fails and the fallback is unset", async () => {
    const { flagship } = binding(new Error("flagship unavailable"));
    const flags = new FlagshipFeatureFlags(flagship, new EnvFeatureFlags({}));

    expect(await flags.isEnabled("mediaContext")).toBe(false);
  });

  it("uses the on default for the global assistant flag", async () => {
    const { flagship, calls } = binding(true);
    const flags = new FlagshipFeatureFlags(flagship, new EnvFeatureFlags({}));

    expect(await flags.isEnabled("supportAssistant")).toBe(true);
    expect(calls[0]).toEqual({
      key: "supportAssistant",
      defaultValue: true,
      context: undefined,
    });
  });
});
