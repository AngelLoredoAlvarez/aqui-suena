import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type {
  MediaInsightCandidate,
  MediaInsightCandidateIdsQuery,
  MediaInsightCandidateQuery,
  MediaInsightCandidates,
} from "@aqui-suena/api/domain/support/media/media-insight-candidates";
import type {
  MediaInsightKeywordIndex,
  MediaInsightKeywordQuery,
} from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import {
  MEDIA_INSIGHT_KEYWORD_WEIGHT,
  MEDIA_INSIGHT_RETRIEVAL_CANDIDATE_CAP,
  MEDIA_INSIGHT_RETRIEVAL_KEYWORD_LIMIT,
  MEDIA_INSIGHT_RETRIEVAL_TOP_K,
  MEDIA_INSIGHT_SEMANTIC_WEIGHT,
} from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import { RetrieveMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/retrieve-media-insights";
import { describe, expect, it } from "vitest";

const DIMENSIONS = 768;

function vector(index: number): number[] {
  return Array.from({ length: DIMENSIONS }, (_, position) => (position === index ? 1 : 0));
}

function candidate(
  mediaId: string,
  overrides: Partial<MediaInsightCandidate> = {},
): MediaInsightCandidate {
  return {
    mediaId,
    businessId: "biz-1",
    accountId: "acc-1",
    kind: "flyer",
    category: "food",
    planId: "community",
    document: "",
    ocrText: null,
    caption: null,
    embedding: vector(0),
    ...overrides,
  };
}

class FakeCandidates implements MediaInsightCandidates {
  readonly listed: MediaInsightCandidateQuery[] = [];
  readonly listedByIds: MediaInsightCandidateIdsQuery[] = [];

  constructor(private readonly rows: MediaInsightCandidate[]) {}

  async list(query: MediaInsightCandidateQuery): Promise<MediaInsightCandidate[]> {
    this.listed.push(query);

    return this.rows.slice(0, query.limit);
  }

  async listByMediaIds(query: MediaInsightCandidateIdsQuery): Promise<MediaInsightCandidate[]> {
    this.listedByIds.push(query);

    const ids = new Set(query.mediaIds);

    return this.rows.filter((row) => ids.has(row.mediaId));
  }
}

class FakeKeywordIndex implements Pick<MediaInsightKeywordIndex, "search"> {
  readonly queries: MediaInsightKeywordQuery[] = [];
  matches: string[] = [];
  error: Error | null = null;

  async search(query: MediaInsightKeywordQuery): Promise<{ mediaId: string }[]> {
    this.queries.push(query);

    if (this.error !== null) {
      throw this.error;
    }

    return this.matches.map((mediaId) => ({ mediaId }));
  }
}

class FakeEmbeddingModel {
  readonly queries: string[] = [];
  readonly vectors = new Map<string, number[]>();
  error: Error | null = null;

  async embedQuery(text: string): Promise<number[]> {
    this.queries.push(text);

    if (this.error !== null) {
      throw this.error;
    }

    return this.vectors.get(text) ?? vector(0);
  }
}

function fixture(rows: MediaInsightCandidate[]) {
  const candidates = new FakeCandidates(rows);
  const keywordIndex = new FakeKeywordIndex();
  const embedding = new FakeEmbeddingModel();
  const errors: string[] = [];

  const retriever = new RetrieveMediaInsights({
    candidates,
    keywordIndex,
    embedding,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { retriever, candidates, keywordIndex, embedding, errors };
}

describe("RetrieveMediaInsights", () => {
  it("ranks semantic matches and drops weak candidates", async () => {
    const food = candidate("med-food", {
      document: "Taqueria Casa Rosa | flyer | tacos al pastor",
    });

    const trade = candidate("med-trade", {
      document: "Plomeria Ruiz | work | reparacion de tuberia",
      embedding: vector(1),
    });

    const { retriever, embedding } = fixture([food, trade]);

    embedding.vectors.set("algo para cenar", vector(0));

    const matches = await retriever.retrieve({ text: "algo para cenar" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-food"]);
    expect(matches[0]?.score).toBeCloseTo(MEDIA_INSIGHT_SEMANTIC_WEIGHT);
  });

  it("merges keyword coverage with the semantic score", async () => {
    const keywordHit = candidate("med-keyword", {
      document: "Taqueria Casa Rosa | flyer | tacos al pastor",
      embedding: vector(1),
    });

    const semanticHit = candidate("med-semantic", {
      document: "Pizzeria Roma | flyer | pizza napolitana",
    });

    const { retriever, keywordIndex } = fixture([keywordHit, semanticHit]);

    keywordIndex.matches = ["med-keyword"];

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-semantic", "med-keyword"]);
    expect(matches[0]?.score).toBeCloseTo(MEDIA_INSIGHT_SEMANTIC_WEIGHT);
    expect(matches[1]?.score).toBeCloseTo(MEDIA_INSIGHT_KEYWORD_WEIGHT);
  });

  it("fetches keyword hits that the capped semantic pool does not include", async () => {
    const semanticHit = candidate("med-semantic", { document: "Pizzeria Roma | pizza" });

    const keywordHit = candidate("med-keyword", {
      document: "Taqueria Casa Rosa | tacos al pastor",
      embedding: vector(1),
    });

    const candidates = new FakeCandidates([semanticHit, keywordHit]);
    const keywordIndex = new FakeKeywordIndex();

    const retriever = new RetrieveMediaInsights({
      candidates,
      keywordIndex,
      embedding: new FakeEmbeddingModel(),
      candidateCap: 1,
    });

    keywordIndex.matches = ["med-keyword"];

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(candidates.listed[0]?.limit).toBe(1);
    expect(candidates.listedByIds).toHaveLength(1);
    expect(candidates.listedByIds[0]?.mediaIds).toEqual(["med-keyword"]);
    expect(matches.map((match) => match.mediaId)).toEqual(["med-semantic", "med-keyword"]);
  });

  it("does not refetch keyword hits already in the semantic pool", async () => {
    const keywordHit = candidate("med-keyword", {
      document: "Taqueria Casa Rosa | tacos al pastor",
    });

    const { retriever, candidates, keywordIndex } = fixture([keywordHit]);

    keywordIndex.matches = ["med-keyword"];

    await retriever.retrieve({ text: "pastor" });

    expect(candidates.listedByIds).toEqual([]);
  });

  it("forwards the filters and the configured limits", async () => {
    const candidates = new FakeCandidates([candidate("med-1")]);
    const keywordIndex = new FakeKeywordIndex();

    const filters = {
      businessId: "biz-1",
      kind: "work" as const,
      category: "trades" as BusinessCategory,
    };

    const configured = new RetrieveMediaInsights({
      candidates,
      keywordIndex,
      embedding: new FakeEmbeddingModel(),
      candidateCap: 50,
      keywordLimit: 20,
    });

    await configured.retrieve({ text: "tuberia", ...filters });

    expect(candidates.listed[0]).toEqual({ ...filters, limit: 50 });
    expect(keywordIndex.queries[0]).toEqual({ text: "tuberia", limit: 20 });
  });

  it("caps the result set at topK with a deterministic tie-break", async () => {
    const rows = ["med-c", "med-a", "med-b", "med-d"].map((mediaId) =>
      candidate(mediaId, { document: "sin coincidencias" }),
    );

    const configured = new RetrieveMediaInsights({
      candidates: new FakeCandidates(rows),
      keywordIndex: new FakeKeywordIndex(),
      embedding: new FakeEmbeddingModel(),
      topK: 3,
    });

    const matches = await configured.retrieve({ text: "zzz" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-a", "med-b", "med-c"]);
  });

  it("returns no matches for a query without searchable terms", async () => {
    const { retriever, candidates, keywordIndex, embedding } = fixture([candidate("med-1")]);

    expect(await retriever.retrieve({ text: " ¿? -- " })).toEqual([]);
    expect(candidates.listed).toEqual([]);
    expect(keywordIndex.queries).toEqual([]);
    expect(embedding.queries).toEqual([]);
  });

  it("falls back to keyword-only ranking when the query embedding fails", async () => {
    const keywordHit = candidate("med-keyword", {
      document: "Taqueria Casa Rosa | tacos al pastor",
    });

    const { retriever, keywordIndex, embedding, errors } = fixture([keywordHit]);

    keywordIndex.matches = ["med-keyword"];
    embedding.error = new Error("embedding unavailable");

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-keyword"]);
    expect(matches[0]?.score).toBeCloseTo(MEDIA_INSIGHT_KEYWORD_WEIGHT);
    expect(errors).toContain("media-insight-retrieval: query embedding failed");
  });

  it("falls back to semantic-only ranking when the keyword search fails", async () => {
    const semanticHit = candidate("med-semantic", { document: "Pizzeria Roma | pizza" });
    const { retriever, keywordIndex, errors } = fixture([semanticHit]);

    keywordIndex.error = new Error("fts unavailable");

    const matches = await retriever.retrieve({ text: "cena" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-semantic"]);
    expect(errors).toContain("media-insight-retrieval: keyword search failed");
  });

  it("skips keyword hits that the candidate port does not expose", async () => {
    const semanticHit = candidate("med-semantic", { document: "Pizzeria Roma | pizza" });
    const { retriever, keywordIndex } = fixture([semanticHit]);

    keywordIndex.matches = ["med-hidden"];

    const matches = await retriever.retrieve({ text: "cena" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-semantic"]);
  });

  it("uses the retrieval defaults", async () => {
    const { retriever, candidates, keywordIndex } = fixture([candidate("med-1")]);

    await retriever.retrieve({ text: "tacos" });

    expect(candidates.listed[0]?.limit).toBe(MEDIA_INSIGHT_RETRIEVAL_CANDIDATE_CAP);
    expect(keywordIndex.queries[0]?.limit).toBe(MEDIA_INSIGHT_RETRIEVAL_KEYWORD_LIMIT);
    expect(MEDIA_INSIGHT_RETRIEVAL_TOP_K).toBe(5);
  });
});
