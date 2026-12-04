import type {
  AiUsageKind,
  AiUsageLedger,
  AiUsageReservation,
} from "@aqui-suena/api/domain/support/budget/ai-usage";

export type AiBudgetOverage = "block" | "allow";

export type AiBudgetConfig = {
  readonly enabled: boolean;
  readonly dailyNeurons: number;
  readonly monthlyNeurons: number;
  readonly overage: AiBudgetOverage;
};

export interface AiBudgetPolicy {
  reserve(kind: AiUsageKind, estimatedNeurons: number): Promise<AiUsageReservation | null>;
  settle(reservation: AiUsageReservation, actualNeurons?: number): Promise<void>;
}

export class AiBudgetExceededError extends Error {
  constructor(readonly kind: AiUsageKind) {
    super(`AI budget exhausted for ${kind}`);
    this.name = "AiBudgetExceededError";
  }
}

export type ConfiguredBudgetPolicyOptions = {
  readonly ledger: AiUsageLedger;
  readonly config: AiBudgetConfig;
  readonly scope?: string;
  readonly now?: () => Date;
  readonly onError?: (message: string, error: unknown) => void;
};

export class ConfiguredBudgetPolicy implements AiBudgetPolicy {
  private readonly scope: string;
  private readonly now: () => Date;

  constructor(private readonly options: ConfiguredBudgetPolicyOptions) {
    this.scope = options.scope ?? "global";
    this.now = options.now ?? (() => new Date());
  }

  async reserve(kind: AiUsageKind, estimatedNeurons: number): Promise<AiUsageReservation | null> {
    if (!this.options.config.enabled) {
      return null;
    }

    try {
      return await this.options.ledger.reserve({
        day: this.now().toISOString().slice(0, 10),
        scope: this.scope,
        kind,
        neurons: Math.max(1, Math.ceil(estimatedNeurons)),
        limits: {
          dailyNeurons:
            this.options.config.overage === "block" ? this.options.config.dailyNeurons : null,
          monthlyNeurons: this.options.config.monthlyNeurons,
        },
      });
    } catch (error) {
      this.report("ai-budget: reservation failed, blocking the AI call", error);

      return null;
    }
  }

  async settle(reservation: AiUsageReservation, actualNeurons?: number): Promise<void> {
    if (actualNeurons === undefined || !Number.isFinite(actualNeurons) || actualNeurons < 0) {
      return;
    }

    const actual = Math.ceil(actualNeurons);

    if (actual === reservation.neurons) {
      return;
    }

    try {
      await this.options.ledger.settle(reservation, actual);
    } catch (error) {
      this.report("ai-budget: settlement failed", error);
    }
  }

  private report(message: string, error: unknown): void {
    if (this.options.onError !== undefined) {
      this.options.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
