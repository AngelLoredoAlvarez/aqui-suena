import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/answer/support-assistant-availability";
import { describe, expect, it } from "vitest";

function flags(value: boolean | Error): Pick<FeatureFlags, "isEnabled"> {
  return {
    async isEnabled() {
      if (value instanceof Error) {
        throw value;
      }

      return value;
    },
  };
}

describe("SupportAssistantAvailability", () => {
  it("stays enabled when no flag system is configured", async () => {
    expect(await new SupportAssistantAvailability().isEnabled()).toBe(true);
  });

  it("reads the global assistant flag", async () => {
    expect(await new SupportAssistantAvailability(flags(true)).isEnabled()).toBe(true);
    expect(await new SupportAssistantAvailability(flags(false)).isEnabled()).toBe(false);
  });

  it("stays enabled when the flag lookup fails", async () => {
    expect(
      await new SupportAssistantAvailability(flags(new Error("flags unavailable"))).isEnabled(),
    ).toBe(true);
  });
});
