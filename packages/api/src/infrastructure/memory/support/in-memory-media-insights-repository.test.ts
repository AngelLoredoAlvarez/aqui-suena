import type {
  MediaInsight,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import { InMemoryMediaInsightsRepository } from "@aqui-suena/api/infrastructure/memory/support/in-memory-media-insights-repository";
import { describe, expect, it } from "vitest";

function insight(overrides: Partial<MediaInsight> = {}): MediaInsight {
  return {
    id: "ins-1",
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: "pho-1",
    flyerId: null,
    kind: "work",
    visibility: "public",
    ocrText: null,
    caption: null,
    document: "Casa Rosa | plomería",
    embedding: null,
    embeddingModel: null,
    contentHash: "hash-1",
    status: "pending",
    error: null,
    attempts: 0,
    createdAt: new Date("2026-12-02T10:00:00Z"),
    updatedAt: new Date("2026-12-02T10:00:00Z"),
    ...overrides,
  };
}

function input(overrides: Partial<SaveMediaInsightInput> = {}): SaveMediaInsightInput {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: "pho-1",
    flyerId: null,
    kind: "work",
    visibility: "public",
    ocrText: null,
    caption: null,
    document: "Casa Rosa | plomería",
    embedding: null,
    embeddingModel: null,
    contentHash: "hash-1",
    status: "pending",
    error: null,
    attempts: 0,
    ...overrides,
  };
}

describe("InMemoryMediaInsightsRepository", () => {
  it("creates an insight with a generated id and timestamps", async () => {
    const repository = new InMemoryMediaInsightsRepository();

    const saved = await repository.save(input());

    expect(saved.id).toBeTruthy();
    expect(saved.createdAt).toBeInstanceOf(Date);
    expect(saved.updatedAt).toBeInstanceOf(Date);
    expect((await repository.findByMediaId("med-1"))?.mediaId).toBe("med-1");
  });

  it("updates the existing row for the same media instead of duplicating it", async () => {
    const repository = new InMemoryMediaInsightsRepository([insight()]);

    const saved = await repository.save(
      input({ status: "ready", caption: "Listo", contentHash: "hash-2" }),
    );

    expect(saved.id).toBe("ins-1");
    expect(saved.createdAt.getTime()).toBe(new Date("2026-12-02T10:00:00Z").getTime());
    expect(saved.updatedAt.getTime()).toBeGreaterThan(saved.createdAt.getTime());
    expect(saved.status).toBe("ready");
    expect(saved.caption).toBe("Listo");
    expect((await repository.findByMediaId("med-1"))?.contentHash).toBe("hash-2");
  });

  it("deletes by media and reports whether a row was removed", async () => {
    const repository = new InMemoryMediaInsightsRepository([insight()]);

    expect(await repository.deleteByMediaId("med-1")).toBe(true);
    expect(await repository.findByMediaId("med-1")).toBeNull();
    expect(await repository.deleteByMediaId("med-1")).toBe(false);
  });

  it("lists only failed insights below the retry limit", async () => {
    const repository = new InMemoryMediaInsightsRepository([
      insight({ id: "retry-1", mediaId: "med-1", status: "failed", attempts: 1 }),
      insight({ id: "exhausted", mediaId: "med-2", status: "failed", attempts: 4 }),
      insight({ id: "ready", mediaId: "med-3", status: "ready", attempts: 1 }),
    ]);

    const rows = await repository.listRetryable(10);

    expect(rows.map((row) => row.mediaId)).toEqual(["med-1"]);
  });

  it("deletes exhausted failed rows in bounded batches", async () => {
    const repository = new InMemoryMediaInsightsRepository([
      insight({ id: "retry", mediaId: "med-1", status: "failed", attempts: 1 }),
      insight({ id: "exhausted-1", mediaId: "med-2", status: "failed", attempts: 4 }),
      insight({ id: "exhausted-2", mediaId: "med-3", status: "failed", attempts: 5 }),
      insight({ id: "ready", mediaId: "med-4", status: "ready", attempts: 1 }),
    ]);

    expect(await repository.deleteExhausted(1)).toBe(1);
    expect(await repository.findByMediaId("med-2")).toBeNull();
    expect(await repository.findByMediaId("med-1")).not.toBeNull();
    expect(await repository.findByMediaId("med-3")).not.toBeNull();
  });
});
