import {
  AI_ESTIMATED_NEURONS,
  chatNeuronsFor,
} from "@aqui-suena/api/domain/support/budget/ai-cost-estimates";
import { describe, expect, it } from "vitest";

describe("AI_ESTIMATED_NEURONS", () => {
  it("reserves a positive ceiling for every usage kind", () => {
    expect(Object.values(AI_ESTIMATED_NEURONS).every((neurons) => neurons > 0)).toBe(true);
    expect(AI_ESTIMATED_NEURONS.chat).toBeGreaterThanOrEqual(25);
    expect(AI_ESTIMATED_NEURONS.ocr).toBeGreaterThanOrEqual(70);
  });
});

describe("chatNeuronsFor", () => {
  it("converts reported tokens with the published fast-model rates", () => {
    expect(chatNeuronsFor({ inputTokens: 1_000, outputTokens: 200 })).toBe(12);
  });

  it("rounds fractional costs up and accepts empty usage", () => {
    expect(chatNeuronsFor({ inputTokens: 1, outputTokens: 1 })).toBe(1);
    expect(chatNeuronsFor({ inputTokens: 0, outputTokens: 0 })).toBe(0);
  });
});
