import type { FeatureFlagContext, FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { IngestMediaInsightResult } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";
import { scheduleMediaIngest } from "@aqui-suena/api/server/routers/directory/media-ingest-trigger";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
});

class FakeFlags implements FeatureFlags {
  readonly contexts: (FeatureFlagContext | undefined)[] = [];

  constructor(private readonly enabled: boolean) {}

  async isEnabled(_key: string, context?: FeatureFlagContext): Promise<boolean> {
    this.contexts.push(context);
    return this.enabled;
  }
}

class FakeIngest {
  readonly mediaIds: string[] = [];

  async execute(input: { mediaId: string }): Promise<IngestMediaInsightResult> {
    this.mediaIds.push(input.mediaId);
    return { status: "unchanged", mediaId: input.mediaId, insightId: "ins-1" };
  }
}

class FakeBackground implements BackgroundTasks {
  readonly tasks: Promise<unknown>[] = [];

  run(task: Promise<unknown>): void {
    this.tasks.push(task);
  }
}

describe("scheduleMediaIngest", () => {
  it("schedules the ingest when the flag is enabled", async () => {
    const flags = new FakeFlags(true);
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    scheduleMediaIngest(
      { flags, ingest, background },
      { mediaId: "med-1", businessId: "biz-1", accountId: "acc-1" },
    );

    await Promise.all(background.tasks);

    expect(ingest.mediaIds).toEqual(["med-1"]);
    expect(flags.contexts).toEqual([{ businessId: "biz-1", accountId: "acc-1" }]);
  });

  it("does not schedule model work when the flag is disabled", async () => {
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    scheduleMediaIngest(
      { flags: new FakeFlags(false), ingest, background },
      { mediaId: "med-1", businessId: "biz-1", accountId: "acc-1" },
    );

    await Promise.all(background.tasks);

    expect(ingest.mediaIds).toEqual([]);
  });

  it("does not schedule anything without media, ingest or background", () => {
    const background = new FakeBackground();

    scheduleMediaIngest(
      { flags: new FakeFlags(true), ingest: new FakeIngest(), background },
      { mediaId: null, businessId: "biz-1", accountId: "acc-1" },
    );
    scheduleMediaIngest(
      { flags: new FakeFlags(true), background },
      { mediaId: "med-1", businessId: "biz-1", accountId: "acc-1" },
    );

    expect(background.tasks).toEqual([]);
  });

  it("swallows and logs an unexpected ingest rejection", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const background = new FakeBackground();

    const ingest = {
      async execute(): Promise<IngestMediaInsightResult> {
        throw new Error("database unavailable");
      },
    };

    scheduleMediaIngest(
      { flags: new FakeFlags(true), ingest, background },
      { mediaId: "med-1", businessId: "biz-1", accountId: "acc-1" },
    );

    await expect(Promise.all(background.tasks)).resolves.toBeDefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("database unavailable"));
  });
});
