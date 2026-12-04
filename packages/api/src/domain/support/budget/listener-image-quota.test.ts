import type { AiUsageCountReserveInput } from "@aqui-suena/api/domain/support/budget/ai-usage";
import {
  LISTENER_IMAGE_DAILY_LIMIT,
  ListenerImageQuota,
} from "@aqui-suena/api/domain/support/budget/listener-image-quota";
import { describe, expect, it } from "vitest";

class FakeLedger {
  readonly calls: AiUsageCountReserveInput[] = [];
  allowed = true;
  error: Error | null = null;

  async reserveCount(input: AiUsageCountReserveInput): Promise<boolean> {
    this.calls.push(input);

    if (this.error !== null) {
      throw this.error;
    }

    return this.allowed;
  }
}

function fixture() {
  const ledger = new FakeLedger();
  const errors: string[] = [];
  const quota = new ListenerImageQuota({
    ledger,
    now: () => new Date("2026-12-03T23:30:00Z"),
    onError: (message) => {
      errors.push(message);
    },
  });

  return { quota, ledger, errors };
}

describe("ListenerImageQuota", () => {
  it("counts one image query per hashed IP and UTC day", async () => {
    const { quota, ledger } = fixture();

    expect(await quota.reserve("abc123")).toBe(true);
    expect(ledger.calls).toEqual([
      {
        day: "2026-12-03",
        scope: "ip:abc123",
        kind: "vision",
        limit: LISTENER_IMAGE_DAILY_LIMIT,
      },
    ]);
  });

  it("returns false when the daily cap is reached", async () => {
    const { quota, ledger } = fixture();
    ledger.allowed = false;

    expect(await quota.reserve("abc123")).toBe(false);
  });

  it("fails closed and reports when the counter store fails", async () => {
    const { quota, ledger, errors } = fixture();
    ledger.error = new Error("d1 unavailable");

    expect(await quota.reserve("abc123")).toBe(false);
    expect(errors).toEqual(["listener-image-quota: reservation failed"]);
  });
});
