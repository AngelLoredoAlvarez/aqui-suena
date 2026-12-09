import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaInsightReingestSource } from "@aqui-suena/api/domain/support/media/media-insight-reingest-source";
import type { IngestMediaInsightResult } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import { ReingestMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/reingest-media-insights";
import { describe, expect, it } from "vitest";

class FakeSource implements MediaInsightReingestSource {
  readonly limits: number[] = [];

  constructor(
    private readonly mediaIds: string[],
    private readonly total: number,
  ) {}

  async listPublic(limit: number): Promise<string[]> {
    this.limits.push(limit);

    return this.mediaIds.slice(0, limit);
  }

  async countPublic(): Promise<number> {
    return this.total;
  }
}

class FakeIngest {
  readonly mediaIds: string[] = [];

  constructor(
    private readonly results: Array<IngestMediaInsightResult | Error>,
    private readonly fallback: IngestMediaInsightResult = {
      status: "ready",
      mediaId: "fallback",
      insightId: "insight-fallback",
    },
  ) {}

  async execute(input: { mediaId: string }): Promise<IngestMediaInsightResult> {
    this.mediaIds.push(input.mediaId);

    const result = this.results.shift() ?? this.fallback;

    if (result instanceof Error) throw result;

    return result;
  }
}

function flags(enabled: boolean) {
  return {
    async isEnabled() {
      return enabled;
    },
  };
}

describe("ReingestMediaInsights", () => {
  it("processes a bounded batch and reports every outcome", async () => {
    const source = new FakeSource(["med-1", "med-2", "med-3", "med-4"], 6);

    const ingest = new FakeIngest([
      { status: "ready", mediaId: "med-1", insightId: "insight-1" },
      { status: "unchanged", mediaId: "med-2", insightId: "insight-2" },
      { status: "skipped", mediaId: "med-3", reason: "attachment_missing" },
      { status: "failed", mediaId: "med-4", insightId: "insight-4", error: "embedding failed" },
    ]);

    const errors: string[] = [];

    const useCase = new ReingestMediaInsights({
      source,
      ingest,
      flags: flags(true),
      onError: (message) => errors.push(message),
    });

    const result = await useCase.execute({ limit: 4 });

    expect(source.limits).toEqual([4]);
    expect(ingest.mediaIds).toEqual(["med-1", "med-2", "med-3", "med-4"]);
    expect(result).toEqual({
      attempted: 4,
      ready: 1,
      unchanged: 1,
      failed: 1,
      skipped: 1,
      remaining: 2,
      budgetExhausted: false,
      disabled: false,
    });
    expect(errors).toEqual([]);
  });

  it("stops when the ingest reports budget exhaustion", async () => {
    const source = new FakeSource(["med-1", "med-2", "med-3"], 5);

    const ingest = new FakeIngest([
      { status: "ready", mediaId: "med-1", insightId: "insight-1" },
      { status: "skipped", mediaId: "med-2", reason: "budget_exhausted" },
    ]);

    const useCase = new ReingestMediaInsights({ source, ingest, flags: flags(true) });

    const result = await useCase.execute({ limit: 3 });

    expect(ingest.mediaIds).toEqual(["med-1", "med-2"]);
    expect(result).toEqual({
      attempted: 2,
      ready: 1,
      unchanged: 0,
      failed: 0,
      skipped: 1,
      remaining: 3,
      budgetExhausted: true,
      disabled: false,
    });
  });

  it("stops when the ingest throws an AI budget error", async () => {
    const source = new FakeSource(["med-1", "med-2"], 2);
    const ingest = new FakeIngest([new AiBudgetExceededError("vision")]);
    const useCase = new ReingestMediaInsights({ source, ingest, flags: flags(true) });

    const result = await useCase.execute({ limit: 2 });

    expect(ingest.mediaIds).toEqual(["med-1"]);
    expect(result).toEqual({
      attempted: 1,
      ready: 0,
      unchanged: 0,
      failed: 0,
      skipped: 0,
      remaining: 1,
      budgetExhausted: true,
      disabled: false,
    });
  });

  it("continues after a per-media failure and records the error", async () => {
    const source = new FakeSource(["med-1", "med-2"], 0);

    const ingest = new FakeIngest([
      new Error("r2 unavailable"),
      { status: "unchanged", mediaId: "med-2", insightId: "insight-2" },
    ]);

    const errors: string[] = [];

    const useCase = new ReingestMediaInsights({
      source,
      ingest,
      flags: flags(true),
      onError: (message) => errors.push(message),
    });

    const result = await useCase.execute({ limit: 2 });

    expect(ingest.mediaIds).toEqual(["med-1", "med-2"]);
    expect(result).toMatchObject({ attempted: 2, unchanged: 1, failed: 1 });
    expect(errors).toContain("media-reingest: ingest failed for med-1");
  });

  it("returns disabled and does not list insights when the flag is off", async () => {
    const source = new FakeSource(["med-1"], 4);
    const ingest = new FakeIngest([]);
    const useCase = new ReingestMediaInsights({ source, ingest, flags: flags(false) });

    const result = await useCase.execute({ limit: 3 });

    expect(source.limits).toEqual([]);
    expect(ingest.mediaIds).toEqual([]);
    expect(result).toEqual({
      attempted: 0,
      ready: 0,
      unchanged: 0,
      failed: 0,
      skipped: 0,
      remaining: 4,
      budgetExhausted: false,
      disabled: true,
    });
  });

  it("treats a failing flag check as disabled", async () => {
    const source = new FakeSource(["med-1"], 1);
    const ingest = new FakeIngest([]);

    const useCase = new ReingestMediaInsights({
      source,
      ingest,
      flags: {
        async isEnabled() {
          throw new Error("flagship down");
        },
      },
      onError: () => {},
    });

    const result = await useCase.execute({ limit: 1 });

    expect(result.disabled).toBe(true);
    expect(ingest.mediaIds).toEqual([]);
  });

  it("clamps the requested limit between 1 and 20", async () => {
    const source = new FakeSource([], 0);
    const ingest = new FakeIngest([]);
    const useCase = new ReingestMediaInsights({ source, ingest, flags: flags(true) });

    await useCase.execute({ limit: 100 });
    await useCase.execute({ limit: 0 });

    expect(source.limits).toEqual([20, 1]);
  });

  it("uses the default limit of 10", async () => {
    const source = new FakeSource([], 0);
    const ingest = new FakeIngest([]);
    const useCase = new ReingestMediaInsights({ source, ingest, flags: flags(true) });

    await useCase.execute();

    expect(source.limits).toEqual([10]);
  });
});
