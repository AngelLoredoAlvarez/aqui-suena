import type { AiBudgetConfig } from "@aqui-suena/api/domain/support/budget/ai-budget";
import {
  AiBudgetExceededError,
  ConfiguredBudgetPolicy,
} from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  AiUsageLedger,
  AiUsageReservation,
  AiUsageReserveInput,
} from "@aqui-suena/api/domain/support/budget/ai-usage";
import { describe, expect, it } from "vitest";

class FakeLedger implements AiUsageLedger {
  readonly reserves: AiUsageReserveInput[] = [];
  readonly settles: { reservation: AiUsageReservation; actual: number }[] = [];
  blocked = false;
  reserveError: Error | null = null;
  settleError: Error | null = null;

  async reserve(input: AiUsageReserveInput): Promise<AiUsageReservation | null> {
    this.reserves.push(input);

    if (this.reserveError !== null) {
      throw this.reserveError;
    }

    if (this.blocked) {
      return null;
    }

    return { day: input.day, scope: input.scope, kind: input.kind, neurons: input.neurons };
  }

  async reserveCount(): Promise<boolean> {
    return true;
  }

  async settle(reservation: AiUsageReservation, actual: number): Promise<void> {
    this.settles.push({ reservation, actual });

    if (this.settleError !== null) {
      throw this.settleError;
    }
  }
}

function config(overrides: Partial<AiBudgetConfig> = {}): AiBudgetConfig {
  return {
    enabled: true,
    dailyNeurons: 10_000,
    monthlyNeurons: 310_000,
    overage: "block",
    ...overrides,
  };
}

function fixture(options: { config?: AiBudgetConfig } = {}) {
  const ledger = new FakeLedger();
  const errors: string[] = [];

  const policy = new ConfiguredBudgetPolicy({
    ledger,
    config: options.config ?? config(),
    now: () => new Date("2026-12-03T23:45:00Z"),
    onError: (message) => {
      errors.push(message);
    },
  });

  return { policy, ledger, errors };
}

describe("ConfiguredBudgetPolicy", () => {
  it("blocks every call while the budget is disabled without touching the ledger", async () => {
    const { policy, ledger } = fixture({ config: config({ enabled: false }) });

    await expect(policy.reserve("chat", 30)).resolves.toBeNull();
    expect(ledger.reserves).toEqual([]);
  });

  it("reserves the per-kind estimate for the current UTC day and scope", async () => {
    const { policy, ledger } = fixture();

    const reservation = await policy.reserve("chat", 30);

    expect(reservation).toEqual({
      day: "2026-12-03",
      scope: "global",
      kind: "chat",
      neurons: 30,
    });
    expect(ledger.reserves).toEqual([
      {
        day: "2026-12-03",
        scope: "global",
        kind: "chat",
        neurons: 30,
        limits: { dailyNeurons: 10_000, monthlyNeurons: 310_000 },
      },
    ]);
  });

  it("keeps the monthly limit but drops the daily one when overage is allowed", async () => {
    const { policy, ledger } = fixture({ config: config({ overage: "allow" }) });

    await policy.reserve("embedding", 1);

    expect(ledger.reserves[0]?.limits).toEqual({
      dailyNeurons: null,
      monthlyNeurons: 310_000,
    });
  });

  it("rounds a fractional estimate up to at least one neuron", async () => {
    const { policy, ledger } = fixture();

    await policy.reserve("embedding", 0.04);
    await policy.reserve("chat", 12.2);

    expect(ledger.reserves.map((input) => input.neurons)).toEqual([1, 13]);
  });

  it("returns null when the ledger refuses the reservation", async () => {
    const { policy, ledger } = fixture();
    ledger.blocked = true;

    await expect(policy.reserve("ocr", 70)).resolves.toBeNull();
  });

  it("fails closed and reports when the ledger fails", async () => {
    const { policy, ledger, errors } = fixture();
    ledger.reserveError = new Error("d1 unavailable");

    await expect(policy.reserve("chat", 30)).resolves.toBeNull();
    expect(errors).toEqual(["ai-budget: reservation failed, blocking the AI call"]);
  });

  it("settles with the reported actual usage", async () => {
    const { policy, ledger } = fixture();
    const reservation = await policy.reserve("chat", 30);

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    await policy.settle(reservation, 12.2);

    expect(ledger.settles).toEqual([{ reservation, actual: 13 }]);
  });

  it("keeps the estimate when the actual usage is absent or invalid", async () => {
    const { policy, ledger } = fixture();
    const reservation = await policy.reserve("chat", 30);

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    await policy.settle(reservation);
    await policy.settle(reservation, Number.NaN);
    await policy.settle(reservation, -3);

    expect(ledger.settles).toEqual([]);
  });

  it("skips the settlement when the actual matches the estimate", async () => {
    const { policy, ledger } = fixture();
    const reservation = await policy.reserve("chat", 30);

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    await policy.settle(reservation, 30);

    expect(ledger.settles).toEqual([]);
  });

  it("reports but does not throw when the settlement fails", async () => {
    const { policy, ledger, errors } = fixture();
    const reservation = await policy.reserve("chat", 30);

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    ledger.settleError = new Error("d1 unavailable");

    await expect(policy.settle(reservation, 12)).resolves.toBeUndefined();
    expect(errors).toEqual(["ai-budget: settlement failed"]);
  });
});

describe("AiBudgetExceededError", () => {
  it("names the blocked usage kind", () => {
    const error = new AiBudgetExceededError("ocr");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AiBudgetExceededError");
    expect(error.kind).toBe("ocr");
  });
});
