import { IndexedMediaInsightsRepository } from "@aqui-suena/api/domain/support/media/indexed-media-insights-repository";
import type {
  MediaInsight,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import { InMemoryMediaInsightsRepository } from "@aqui-suena/api/infrastructure/memory/support/in-memory-media-insights-repository";
import { describe, expect, it } from "vitest";

class RecordingKeywordIndex {
  readonly synced: string[] = [];
  readonly removed: string[] = [];

  async sync(mediaId: string): Promise<void> {
    this.synced.push(mediaId);
  }

  async remove(mediaId: string): Promise<void> {
    this.removed.push(mediaId);
  }
}

function input(overrides: Partial<SaveMediaInsightInput> = {}): SaveMediaInsightInput {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: null,
    flyerId: "fly-1",
    kind: "flyer",
    visibility: "public",
    ocrText: "2x1 en tacos",
    caption: null,
    document: "Taquería Casa Rosa | flyer | tacos al pastor",
    embedding: null,
    embeddingModel: null,
    contentHash: "hash-1",
    status: "ready",
    error: null,
    attempts: 0,
    ...overrides,
  };
}

function fixture(stored: MediaInsight[] = []) {
  const insights = new InMemoryMediaInsightsRepository(stored);
  const index = new RecordingKeywordIndex();
  const repository = new IndexedMediaInsightsRepository(insights, index);

  return { insights, index, repository };
}

describe("IndexedMediaInsightsRepository", () => {
  it("indexes a ready insight after persisting it", async () => {
    const { index, repository } = fixture();

    const saved = await repository.save(input());

    expect(saved.status).toBe("ready");
    expect(index.synced).toEqual(["med-1"]);
    expect(index.removed).toEqual([]);
  });

  it("reindexes an updated ready insight in place", async () => {
    const { index, repository } = fixture();

    await repository.save(input());
    await repository.save(input({ document: "Taquería Casa Rosa | flyer | pizza napolitana" }));

    expect(index.synced).toEqual(["med-1", "med-1"]);
  });

  it("reindexes the keyword row after an on-demand caption", async () => {
    const { index, repository } = fixture();

    await repository.save(input());
    const updated = await repository.updateCaption("med-1", "Un puesto de tacos al pastor");

    expect(updated?.caption).toBe("Un puesto de tacos al pastor");
    expect(index.synced).toEqual(["med-1", "med-1"]);
  });

  it("does not touch the index when the caption target is missing", async () => {
    const { index, repository } = fixture();

    expect(await repository.updateCaption("med-missing", "caption")).toBeNull();
    expect(index.synced).toEqual([]);
    expect(index.removed).toEqual([]);
  });

  it("clears the keyword row while an insight is pending or failed", async () => {
    const { index, repository } = fixture();

    await repository.save(input({ status: "pending", embedding: null }));
    await repository.save(input({ status: "failed", error: "embedding failed" }));

    expect(index.synced).toEqual([]);
    expect(index.removed).toEqual(["med-1", "med-1"]);
  });

  it("keeps private insights out of the shared keyword index", async () => {
    const { index, repository } = fixture();

    await repository.save(input({ visibility: "private" }));

    expect(index.synced).toEqual([]);
    expect(index.removed).toEqual(["med-1"]);
  });

  it("clears the keyword row when the insight is deleted", async () => {
    const { index, repository } = fixture();

    await repository.save(input());

    expect(await repository.deleteByMediaId("med-1")).toBe(true);
    expect(index.removed).toEqual(["med-1"]);
    expect(await repository.findByMediaId("med-1")).toBeNull();
  });

  it("clears a stale keyword row even when no insight row remains", async () => {
    const { index, repository } = fixture();

    expect(await repository.deleteByMediaId("med-missing")).toBe(false);
    expect(index.removed).toEqual(["med-missing"]);
  });

  it("delegates reads and the retry sweep to the wrapped repository", async () => {
    const stored = await new InMemoryMediaInsightsRepository().save(
      input({ status: "failed", attempts: 1 }),
    );

    const { repository } = fixture([stored]);

    expect((await repository.findByMediaId("med-1"))?.id).toBe(stored.id);
    expect(await repository.listRetryable(5)).toHaveLength(1);
    expect(await repository.deleteExhausted(5)).toBe(0);
  });
});
