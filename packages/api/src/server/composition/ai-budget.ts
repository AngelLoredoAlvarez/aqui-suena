import {
  type AiBudgetConfig,
  type AiBudgetPolicy,
  ConfiguredBudgetPolicy,
} from "@aqui-suena/api/domain/support/budget/ai-budget";
import { D1AiUsageLedger } from "@aqui-suena/api/infrastructure/support/d1/d1-ai-usage-ledger";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export const DISABLED_AI_BUDGET: AiBudgetConfig = {
  enabled: false,
  dailyNeurons: 0,
  monthlyNeurons: 0,
  overage: "block",
};

export type AiBudgetEnv = {
  readonly AI_ENABLED?: string;
  readonly AI_DAILY_NEURON_BUDGET?: string;
  readonly AI_MONTHLY_NEURON_BUDGET?: string;
  readonly AI_OVERAGE_MODE?: string;
};

export type AiBudgetConfigResult =
  | { readonly valid: true; readonly config: AiBudgetConfig }
  | { readonly valid: false; readonly reason: string };

function positiveInteger(value: string | undefined): number | null {
  const trimmed = value?.trim() ?? "";

  if (!/^[0-9]+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Opt-in switch with mandatory limits: a missing or malformed value disables
 * AI instead of leaving it unlimited.
 */
export function parseAiBudgetConfig(env: AiBudgetEnv): AiBudgetConfigResult {
  if (env.AI_ENABLED?.trim() !== "true") {
    return { valid: true, config: DISABLED_AI_BUDGET };
  }

  const dailyNeurons = positiveInteger(env.AI_DAILY_NEURON_BUDGET);

  if (dailyNeurons === null) {
    return { valid: false, reason: "AI_DAILY_NEURON_BUDGET must be a positive integer" };
  }

  const monthlyNeurons = positiveInteger(env.AI_MONTHLY_NEURON_BUDGET);

  if (monthlyNeurons === null) {
    return { valid: false, reason: "AI_MONTHLY_NEURON_BUDGET must be a positive integer" };
  }

  return {
    valid: true,
    config: {
      enabled: true,
      dailyNeurons,
      monthlyNeurons,
      overage: env.AI_OVERAGE_MODE?.trim() === "allow" ? "allow" : "block",
    },
  };
}

export function createAiBudget(env: WorkerEnv): AiBudgetPolicy | undefined {
  const parsed = parseAiBudgetConfig(env);

  if (!parsed.valid) {
    console.error(`worker: AI disabled (fail-closed budget configuration): ${parsed.reason}`);

    return undefined;
  }

  if (!parsed.config.enabled) {
    return undefined;
  }

  return new ConfiguredBudgetPolicy({
    ledger: new D1AiUsageLedger(env.aqui_suena_db),
    config: parsed.config,
  });
}
