import { parseAiBudgetConfig } from "@aqui-suena/api/server/composition/ai-budget";
import { describe, expect, it } from "vitest";

const VALID = {
  AI_ENABLED: "true",
  AI_DAILY_NEURON_BUDGET: "10000",
  AI_MONTHLY_NEURON_BUDGET: "310000",
  AI_OVERAGE_MODE: "block",
} as const;

describe("parseAiBudgetConfig", () => {
  it("parses a complete budget configuration", () => {
    expect(parseAiBudgetConfig(VALID)).toEqual({
      valid: true,
      config: {
        enabled: true,
        dailyNeurons: 10_000,
        monthlyNeurons: 310_000,
        overage: "block",
      },
    });
  });

  it("accepts the allow overage mode", () => {
    const result = parseAiBudgetConfig({ ...VALID, AI_OVERAGE_MODE: "allow" });

    expect(result.valid && result.config.overage).toBe("allow");
  });

  it("treats a missing or malformed switch as disabled", () => {
    for (const AI_ENABLED of [undefined, "", "false", "TRUE", "1", "yes"]) {
      expect(parseAiBudgetConfig({ ...VALID, AI_ENABLED })).toEqual({
        valid: true,
        config: { enabled: false, dailyNeurons: 0, monthlyNeurons: 0, overage: "block" },
      });
    }
  });

  it("fails closed when the daily budget is missing or invalid", () => {
    for (const AI_DAILY_NEURON_BUDGET of [undefined, "", " ", "0", "-1", "ten", "1.5", "1e4"]) {
      const result = parseAiBudgetConfig({ ...VALID, AI_DAILY_NEURON_BUDGET });

      expect(result.valid).toBe(false);
    }
  });

  it("fails closed when the monthly budget is missing or invalid", () => {
    for (const AI_MONTHLY_NEURON_BUDGET of [undefined, "", "0", "many"]) {
      const result = parseAiBudgetConfig({ ...VALID, AI_MONTHLY_NEURON_BUDGET });

      expect(result.valid).toBe(false);
    }
  });

  it("trims surrounding whitespace before validating numbers", () => {
    expect(
      parseAiBudgetConfig({
        ...VALID,
        AI_DAILY_NEURON_BUDGET: " 10000 ",
        AI_MONTHLY_NEURON_BUDGET: " 310000 ",
      }),
    ).toEqual({
      valid: true,
      config: {
        enabled: true,
        dailyNeurons: 10_000,
        monthlyNeurons: 310_000,
        overage: "block",
      },
    });
  });

  it("falls back to block for an unknown overage mode", () => {
    for (const AI_OVERAGE_MODE of [undefined, "", "unlimited", "ALLOW"]) {
      const result = parseAiBudgetConfig({ ...VALID, AI_OVERAGE_MODE });

      expect(result.valid && result.config.overage).toBe("block");
    }
  });
});
