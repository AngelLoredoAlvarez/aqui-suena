import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/use-cases/ingest-media-insight";
import {
  MEDIA_INSIGHT_RETRY_LIMIT,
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

  async retryFailed(limit: number): Promise<{
    attempted: number;
    ready: number;
    failed: number;
    skipped: number;
  }> {
    this.limits.push(limit);
    return { attempted: 0, ready: 0, failed: 0, skipped: 0 };
  }
}

function deps(
  enabled = true,
  ingest: Pick<IngestMediaInsight, "retryFailed"> | undefined = new FakeIngest(),
) {
  return { flags: new FakeFlags(enabled), ingest };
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
    await expect(retryMediaInsights(deps(true, undefined))).resolves.toBeUndefined();
  });

  it("logs and swallows a retry failure", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    const ingest = {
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
