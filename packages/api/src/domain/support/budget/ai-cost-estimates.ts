import type { AiUsageKind } from "@aqui-suena/api/domain/support/budget/ai-usage";

/**
 * Reservation ceiling per call, from the SPEC cost table; a reservation is
 * settled to the reported usage when the model exposes it.
 */
export const AI_ESTIMATED_NEURONS: Record<AiUsageKind, number> = {
  chat: 30,
  ocr: 70,
  caption: 30,
  vision: 30,
  embedding: 1,
};

// Published rates for the 8B fast family (the `-fp8-fast` variant); the
// current `-fast` alias has no rate of its own, so this is the conservative
// basis.
const CHAT_NEURONS_PER_MILLION_INPUT_TOKENS = 4_119;
const CHAT_NEURONS_PER_MILLION_OUTPUT_TOKENS = 34_868;

export type AiTokenUsage = {
  readonly inputTokens: number;
  readonly outputTokens: number;
};

export function chatNeuronsFor(usage: AiTokenUsage): number {
  const neurons =
    (usage.inputTokens * CHAT_NEURONS_PER_MILLION_INPUT_TOKENS +
      usage.outputTokens * CHAT_NEURONS_PER_MILLION_OUTPUT_TOKENS) /
    1_000_000;

  return Math.ceil(neurons);
}
