import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaInsightBackfillCandidate } from "@aqui-suena/api/domain/support/media/media-insight-backlog";
import { BackfillMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/backfill-media-insights";
import type { IngestMediaInsightResult } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import { describe, expect, it } from "vitest";

function candidate(mediaId: string): MediaInsightBackfillCandidate {
  return { mediaId, businessId: `biz-${mediaId}`, accountId: `acc-${mediaId}` };
}

class FakeBacklog {
  readonly limits: number[] = [];

  constructor(
    private readonly candidates: MediaInsightBackfillCandidate[],
    private readonly total: number,
  ) {}

  async listMissing(limit: number): Promise<MediaInsightBackfillCandidate[]> {
    this.limits.push(limit);

    return this.candidates.slice(0, limit);
  }

  async countMissing(): Promise<number> {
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

describe("BackfillMediaInsights", () => {
  it("processes a bounded batch and reports every outcome", async () => {
    const backlog = new FakeBacklog(
      [candidate("med-1"), candidate("med-2"), candidate("med-3")],
      5,
    );

    const ingest = new FakeIngest([
      { status: "ready", mediaId: "med-1", insightId: "insight-1" },
      { status: "skipped", mediaId: "med-2", reason: "attachment_missing" },
      { status: "failed", mediaId: "med-3", insightId: "insight-3", error: "vision failed" },
    ]);

    const errors: string[] = [];

    const useCase = new BackfillMediaInsights({
      backlog,
      ingest,
      flags: flags(true),
      onError: (message) => errors.push(message),
    });

    const result = await useCase.execute({ limit: 3 });

    expect(backlog.limits).toEqual([3]);
    expect(ingest.mediaIds).toEqual(["med-1", "med-2", "med-3"]);
    expect(result).toEqual({
      attempted: 3,
      ready: 1,
      failed: 1,
      skipped: 1,
      remaining: 5,
      budgetExhausted: false,
      disabled: false,
    });
    expect(errors).toEqual([]);
  });

  it("stops when the ingest reports budget exhaustion", async () => {
    const backlog = new FakeBacklog(
      [candidate("med-1"), candidate("med-2"), candidate("med-3")],
      2,
    );

    const ingest = new FakeIngest([
      { status: "ready", mediaId: "med-1", insightId: "insight-1" },
      { status: "skipped", mediaId: "med-2", reason: "budget_exhausted" },
    ]);

    const useCase = new BackfillMediaInsights({ backlog, ingest, flags: flags(true) });

    const result = await useCase.execute({ limit: 3 });

    expect(ingest.mediaIds).toEqual(["med-1", "med-2"]);
    expect(result).toEqual({
      attempted: 2,
      ready: 1,
      failed: 0,
      skipped: 1,
      remaining: 2,
      budgetExhausted: true,
      disabled: false,
    });
  });

  it("stops when the ingest throws an AI budget error", async () => {
    const backlog = new FakeBacklog([candidate("med-1"), candidate("med-2")], 2);
    const ingest = new FakeIngest([new AiBudgetExceededError("vision")]);
    const useCase = new BackfillMediaInsights({ backlog, ingest, flags: flags(true) });

    const result = await useCase.execute({ limit: 2 });

    expect(ingest.mediaIds).toEqual(["med-1"]);
    expect(result).toEqual({
      attempted: 1,
      ready: 0,
      failed: 0,
      skipped: 0,
      remaining: 2,
      budgetExhausted: true,
      disabled: false,
    });
  });

  it("continues after a per-media failure and records the error", async () => {
    const backlog = new FakeBacklog([candidate("med-1"), candidate("med-2")], 0);

    const ingest = new FakeIngest([
      new Error("r2 unavailable"),
      { status: "ready", mediaId: "med-2", insightId: "insight-2" },
    ]);

    const errors: string[] = [];

    const useCase = new BackfillMediaInsights({
      backlog,
      ingest,
      flags: flags(true),
      onError: (message) => errors.push(message),
    });

    const result = await useCase.execute({ limit: 2 });

    expect(ingest.mediaIds).toEqual(["med-1", "med-2"]);
    expect(result).toMatchObject({ attempted: 2, ready: 1, failed: 1 });
    expect(errors).toContain("media-backfill: ingest failed for med-1");
  });

  it("returns disabled and does not list media when the flag is off", async () => {
    const backlog = new FakeBacklog([candidate("med-1")], 4);
    const ingest = new FakeIngest([]);
    const useCase = new BackfillMediaInsights({ backlog, ingest, flags: flags(false) });

    const result = await useCase.execute({ limit: 3 });

    expect(backlog.limits).toEqual([]);
    expect(ingest.mediaIds).toEqual([]);
    expect(result).toEqual({
      attempted: 0,
      ready: 0,
      failed: 0,
      skipped: 0,
      remaining: 4,
      budgetExhausted: false,
      disabled: true,
    });
  });

  it("treats a failing flag check as disabled", async () => {
    const backlog = new FakeBacklog([candidate("med-1")], 1);
    const ingest = new FakeIngest([]);

    const useCase = new BackfillMediaInsights({
      backlog,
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
    const backlog = new FakeBacklog([], 0);
    const ingest = new FakeIngest([]);
    const useCase = new BackfillMediaInsights({ backlog, ingest, flags: flags(true) });

    await useCase.execute({ limit: 100 });
    await useCase.execute({ limit: 0 });

    expect(backlog.limits).toEqual([20, 1]);
  });

  it("uses the default limit and counts unchanged as ready", async () => {
    const backlog = new FakeBacklog([candidate("med-1")], 0);

    const ingest = new FakeIngest([
      { status: "unchanged", mediaId: "med-1", insightId: "insight-1" },
    ]);

    const useCase = new BackfillMediaInsights({ backlog, ingest, flags: flags(true) });

    const result = await useCase.execute();

    expect(backlog.limits).toEqual([5]);
    expect(result.ready).toBe(1);
  });
});
