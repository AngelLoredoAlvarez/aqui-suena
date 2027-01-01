import { EGRESS_TIMEOUT_MS, egressSignal } from "@aqui-suena/api/shared/egress";
import { describe, expect, it } from "vitest";

describe("egressSignal", () => {
  it("aborts after the requested timeout", async () => {
    const signal = egressSignal(1);

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(signal.aborted).toBe(true);
  });

  it("stays live while the default budget has not elapsed", () => {
    expect(EGRESS_TIMEOUT_MS).toBe(10_000);
    expect(egressSignal().aborted).toBe(false);
  });
});
