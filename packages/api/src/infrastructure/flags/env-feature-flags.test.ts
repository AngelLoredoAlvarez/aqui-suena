import { EnvFeatureFlags } from "@aqui-suena/api/infrastructure/flags/env-feature-flags";
import { describe, expect, it } from "vitest";

describe("EnvFeatureFlags", () => {
  it("reads an enabled flag from the environment", async () => {
    const flags = new EnvFeatureFlags({ MEDIA_CONTEXT_ENABLED: "true" });

    expect(await flags.isEnabled("mediaContext")).toBe(true);
  });

  it("reads a disabled flag from the environment", async () => {
    const flags = new EnvFeatureFlags({ MEDIA_CONTEXT_ENABLED: "false" });

    expect(await flags.isEnabled("mediaContext")).toBe(false);
  });

  it("fails closed for missing, empty or malformed values", async () => {
    for (const value of [undefined, "", "TRUE", "1", "yes"]) {
      const flags = new EnvFeatureFlags({ MEDIA_CONTEXT_ENABLED: value });

      expect(await flags.isEnabled("mediaContext")).toBe(false);
    }
  });

  it("defaults the global assistant flag on", async () => {
    for (const value of [undefined, "", "TRUE", "1", "yes"]) {
      const flags = new EnvFeatureFlags({ SUPPORT_ASSISTANT_ENABLED: value });

      expect(await flags.isEnabled("supportAssistant")).toBe(true);
    }
  });

  it("reads an explicit global assistant off", async () => {
    const flags = new EnvFeatureFlags({ SUPPORT_ASSISTANT_ENABLED: "false" });

    expect(await flags.isEnabled("supportAssistant")).toBe(false);
  });

  it("keeps the learned-variant lexicon off by default", async () => {
    for (const value of [undefined, "", "TRUE", "1", "yes", "false"]) {
      const flags = new EnvFeatureFlags({ SUPPORT_LEARNED_VARIANTS_ENABLED: value });

      expect(await flags.isEnabled("supportLearnedVariants")).toBe(false);
    }

    expect(
      await new EnvFeatureFlags({ SUPPORT_LEARNED_VARIANTS_ENABLED: "true" }).isEnabled(
        "supportLearnedVariants",
      ),
    ).toBe(true);
  });

  it("keeps spots upload off by default and reads an explicit enable", async () => {
    for (const value of [undefined, "", "TRUE", "1", "yes", "false"]) {
      expect(
        await new EnvFeatureFlags({ SPOTS_UPLOAD_ENABLED: value }).isEnabled("spotsUpload"),
      ).toBe(false);
    }

    expect(
      await new EnvFeatureFlags({ SPOTS_UPLOAD_ENABLED: "true" }).isEnabled("spotsUpload"),
    ).toBe(true);
  });
});
