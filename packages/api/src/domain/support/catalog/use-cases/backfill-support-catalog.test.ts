import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  SupportCatalogBusinessInput,
  SupportCatalogCandidate,
  SupportCatalogCandidateQuery,
  SupportCatalogEmbeddingIndex,
  SupportCatalogEntryChanges,
  SupportCatalogSource,
  SupportCatalogSourcePage,
  SupportCatalogSourceQuery,
  SupportCatalogStoredEntry,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import {
  BackfillSupportCatalog,
  SUPPORT_CATALOG_BACKFILL_DEFAULT_LIMIT,
  SUPPORT_CATALOG_BACKFILL_MAX_LIMIT,
} from "@aqui-suena/api/domain/support/catalog/use-cases/backfill-support-catalog";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import { describe, expect, it } from "vitest";

const MODEL = "@cf/google/embeddinggemma-2";
const VECTOR = Array.from({ length: 768 }, () => 0.5);

function business(
  id: string,
  overrides: Partial<SupportCatalogBusinessInput> = {},
): SupportCatalogBusinessInput {
  return {
    id,
    name: `Business ${id}`,
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    products: [
      {
        id: `prod-${id}`,
        name: `Product ${id}`,
        description: "Fresh",
      },
    ],
    services: [
      {
        id: `svc-${id}`,
        name: `Service ${id}`,
        description: "Included",
      },
    ],
    ...overrides,
  };
}

class FakeSource implements SupportCatalogSource {
  readonly queries: SupportCatalogSourceQuery[] = [];

  constructor(private readonly businesses: SupportCatalogBusinessInput[]) {}

  async listVisibleBusinesses(query: SupportCatalogSourceQuery): Promise<SupportCatalogSourcePage> {
    this.queries.push(query);

    const start =
      query.cursor === undefined
        ? 0
        : this.businesses.findIndex((entry) => entry.id > (query.cursor ?? ""));

    const slice = start === -1 ? [] : this.businesses.slice(start, start + query.limit);

    return {
      businesses: slice,
      nextCursor:
        start !== -1 && start + query.limit < this.businesses.length
          ? (slice.at(-1)?.id ?? null)
          : null,
    };
  }
}

class FakeIndex implements SupportCatalogEmbeddingIndex {
  readonly saveCalls: SupportCatalogEntryChanges[] = [];
  readonly removedBusinesses: string[] = [];
  readonly rows = new Map<string, SupportCatalogStoredEntry>();

  async list(_query: SupportCatalogCandidateQuery): Promise<SupportCatalogCandidate[]> {
    return [];
  }

  async listByBusiness(businessId: string): Promise<SupportCatalogStoredEntry[]> {
    return [...this.rows.values()].filter((entry) => entry.businessId === businessId);
  }

  async saveChanges(changes: SupportCatalogEntryChanges): Promise<void> {
    this.saveCalls.push(changes);

    for (const key of changes.remove) {
      this.rows.delete(`${key.kind}:${key.targetId}`);
    }

    for (const entry of changes.upsert) {
      this.rows.set(`${entry.kind}:${entry.targetId}`, entry);
    }
  }

  async removeBusiness(businessId: string): Promise<void> {
    this.removedBusinesses.push(businessId);

    for (const [key, entry] of [...this.rows]) {
      if (entry.businessId === businessId) {
        this.rows.delete(key);
      }
    }
  }
}

class FakeEmbedding implements MediaEmbeddingModel {
  readonly model = MODEL;
  readonly calls: MediaDocumentEmbeddingInput[] = [];
  failures = 0;
  failAtCall: number | null = null;

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    this.calls.push(input);

    if (this.failAtCall === this.calls.length) {
      throw new AiBudgetExceededError("embedding");
    }

    if (this.failures > 0) {
      this.failures -= 1;

      throw new Error("embedding failed");
    }

    return VECTOR;
  }

  async embedQuery(): Promise<number[]> {
    throw new Error("not used");
  }

  async embedImage(): Promise<number[]> {
    throw new Error("not used");
  }
}

function fixture(businesses: SupportCatalogBusinessInput[] = [business("biz-1")]) {
  const source = new FakeSource(businesses);
  const index = new FakeIndex();
  const embedding = new FakeEmbedding();
  const errors: string[] = [];

  const useCase = new BackfillSupportCatalog({
    source,
    index,
    embedding,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, source, index, embedding, errors };
}

describe("BackfillSupportCatalog", () => {
  it("embeds every visible business and product document", async () => {
    const { useCase, index, embedding } = fixture();

    const result = await useCase.execute();

    expect(result).toEqual({
      businesses: 1,
      entries: 2,
      embedded: 2,
      unchanged: 0,
      failed: 0,
      removed: 0,
      budgetExhausted: false,
      nextCursor: null,
    });
    expect(embedding.calls).toHaveLength(2);
    expect(embedding.calls[0]).toMatchObject({ title: "Business biz-1" });
    expect(embedding.calls[0]?.text).toContain("service: Service biz-1");
    expect(embedding.calls[1]).toMatchObject({ title: "Product biz-1" });
    expect(embedding.calls[1]?.text).toContain("product: Product biz-1");
    expect(index.rows.size).toBe(2);
    for (const entry of index.rows.values()) {
      expect(entry).toMatchObject({
        businessId: "biz-1",
        embeddingModel: MODEL,
        embedding: VECTOR,
      });
      expect(entry.contentHash).toHaveLength(64);
    }
  });

  it("skips embedding calls for unchanged entries on a second run", async () => {
    const { useCase, embedding } = fixture();

    await useCase.execute();
    embedding.calls.length = 0;

    const second = await useCase.execute();

    expect(second).toMatchObject({
      businesses: 1,
      entries: 2,
      embedded: 0,
      unchanged: 2,
      failed: 0,
      removed: 0,
    });
    expect(embedding.calls).toEqual([]);
  });

  it("re-embeds when content changes and removes stale entries", async () => {
    const businesses = [business("biz-1")];
    const { useCase, index, embedding } = fixture(businesses);

    await useCase.execute();
    embedding.calls.length = 0;

    businesses[0] = business("biz-1", {
      products: [
        { id: "prod-new", name: "New product", description: null },
        { id: "prod-other", name: "Other product", description: "Fresh" },
      ],
    });

    const result = await useCase.execute();

    expect(result).toMatchObject({
      entries: 3,
      embedded: 2,
      unchanged: 1,
      removed: 1,
    });
    expect(embedding.calls).toHaveLength(2);
    expect([...index.rows.keys()]).toEqual([
      "business:biz-1",
      "product:prod-new",
      "product:prod-other",
    ]);
  });

  it("re-embeds every entry when the embedding model changes", async () => {
    const { useCase, index } = fixture();

    await useCase.execute();

    const existing = [...index.rows.values()].map((entry) => ({
      ...entry,
      embeddingModel: "@cf/old/model",
    }));

    await index.saveChanges({ upsert: existing, remove: [] });

    const result = await useCase.execute();

    expect(result).toMatchObject({ embedded: 2, unchanged: 0 });
    expect([...index.rows.values()].every((entry) => entry.embeddingModel === MODEL)).toBe(true);
  });

  it("stops at budget exhaustion, keeps saved progress and resumes with a cursor", async () => {
    const businesses = [business("biz-1"), business("biz-2")];
    const { useCase, source, index, embedding } = fixture(businesses);

    embedding.failAtCall = 2;

    const first = await useCase.execute({ limit: 2 });

    expect(first).toMatchObject({
      businesses: 1,
      entries: 2,
      embedded: 1,
      unchanged: 0,
      failed: 0,
      budgetExhausted: true,
      nextCursor: null,
    });
    expect(index.rows.size).toBe(1);
    expect(source.queries).toEqual([{ limit: 2 }]);

    const second = await useCase.execute({ limit: 2, cursor: first.nextCursor ?? undefined });

    expect(second).toMatchObject({
      budgetExhausted: false,
      nextCursor: null,
    });
    expect(second.embedded + second.unchanged).toBe(4);
    expect(index.rows.size).toBe(4);
  });

  it("records a non-budget failure and invalidates the stale vector for that entry", async () => {
    const businesses = [business("biz-1")];
    const { useCase, index, embedding, errors } = fixture(businesses);

    await useCase.execute();
    embedding.calls.length = 0;
    businesses[0] = business("biz-1", {
      products: [{ id: "prod-biz-1", name: "Product biz-1", description: "Updated" }],
    });
    embedding.failures = 1;

    const result = await useCase.execute();

    expect(result).toMatchObject({ embedded: 0, failed: 1, unchanged: 1, removed: 1 });
    expect(errors).toContain("support-catalog-backfill: embedding failed for product:prod-biz-1");
    expect(index.rows.size).toBe(1);
  });

  it("clamps the batch limit and forwards the cursor to the source", async () => {
    const { useCase, source } = fixture([business("biz-1"), business("biz-2")]);

    await useCase.execute({ limit: 500 });

    expect(source.queries[0]?.limit).toBe(SUPPORT_CATALOG_BACKFILL_MAX_LIMIT);
    expect(SUPPORT_CATALOG_BACKFILL_DEFAULT_LIMIT).toBe(10);

    await useCase.execute({ limit: 0, cursor: "biz-1" });

    expect(source.queries[1]).toEqual({ limit: 1, cursor: "biz-1" });
  });
});
