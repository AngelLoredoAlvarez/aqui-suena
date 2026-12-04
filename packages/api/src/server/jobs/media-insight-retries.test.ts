import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import {
  MEDIA_INSIGHT_PURGE_LIMIT,
  MEDIA_INSIGHT_RETRY_LIMIT,
  purgeMediaInsights,
  retryMediaInsights,
} from "@aqui-suena/api/server/jobs/media-insight-retries";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
});

class FakeFlags implements FeatureFlags {
  constructor(private readonly enabled: boolean) {}

  async isEnabled(): Promise<boolean> {
    return this.enabled;
  }
}

class FakeIngest {
  readonly limits: number[] = [];
  readonly purgeLimits: number[] = [];

  async retryFailed(limit: number): Promise<{
    attempted: number;
    ready: number;
    failed: number;
    skipped: number;
  }> {
    this.limits.push(limit);
    return { attempted: 0, ready: 0, failed: 0, skipped: 0 };
  }

  async purgeExhausted(limit: number): Promise<number> {
    this.purgeLimits.push(limit);

    return 0;
  }
}

describe("retryMediaInsights", () => {
  it("retries a bounded batch when the flag is enabled", async () => {
    const ingest = new FakeIngest();

    await retryMediaInsights({ flags: new FakeFlags(true), ingest });

    expect(ingest.limits).toEqual([MEDIA_INSIGHT_RETRY_LIMIT]);
  });

  it("does nothing when the flag is disabled", async () => {
    const ingest = new FakeIngest();

    await retryMediaInsights({ flags: new FakeFlags(false), ingest });

    expect(ingest.limits).toEqual([]);
  });

  it("does nothing when the ingest graph is unconfigured", async () => {
    await expect(
      retryMediaInsights({ flags: new FakeFlags(true), ingest: undefined }),
    ).resolves.toBeUndefined();
  });

  it("logs and swallows a retry failure", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const ingest: Pick<IngestMediaInsight, "retryFailed"> = {
      async retryFailed(): Promise<never> {
        throw new Error("database unavailable");
      },
    };

    await expect(
      retryMediaInsights({ flags: new FakeFlags(true), ingest }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("database unavailable"));
  });
});

describe("purgeMediaInsights", () => {
  it("purges a bounded batch on the daily cron when the flag is enabled", async () => {
    const ingest = new FakeIngest();

    await purgeMediaInsights({ flags: new FakeFlags(true), ingest });

    expect(ingest.purgeLimits).toEqual([MEDIA_INSIGHT_PURGE_LIMIT]);
  });

  it("does nothing when the flag is disabled", async () => {
    const ingest = new FakeIngest();

    await purgeMediaInsights({ flags: new FakeFlags(false), ingest });

    expect(ingest.purgeLimits).toEqual([]);
  });

  it("does nothing when the ingest graph is unconfigured", async () => {
    await expect(
      purgeMediaInsights({ flags: new FakeFlags(true), ingest: undefined }),
    ).resolves.toBeUndefined();
  });

  it("logs and swallows a purge failure", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    const ingest = {
      async purgeExhausted(): Promise<never> {
        throw new Error("database unavailable");
      },
    };

    await expect(
      purgeMediaInsights({ flags: new FakeFlags(true), ingest }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("database unavailable"));
  });
});
