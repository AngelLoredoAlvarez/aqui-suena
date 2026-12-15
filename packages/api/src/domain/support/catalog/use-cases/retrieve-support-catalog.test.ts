import type {
  SupportCatalogCandidate,
  SupportCatalogCandidateQuery,
  SupportCatalogCandidates,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import {
  SUPPORT_CATALOG_KEYWORD_WEIGHT,
  SUPPORT_CATALOG_RETRIEVAL_CANDIDATE_CAP,
  SUPPORT_CATALOG_RETRIEVAL_TOP_K,
  SUPPORT_CATALOG_SEMANTIC_WEIGHT,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { RetrieveSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/retrieve-support-catalog";
import { describe, expect, it } from "vitest";

const DIMENSIONS = 768;

function vector(position: number): number[] {
  return Array.from({ length: DIMENSIONS }, (_, index) => (index === position ? 1 : 0));
}

function candidate(
  targetId: string,
  overrides: Partial<SupportCatalogCandidate> = {},
): SupportCatalogCandidate {
  return {
    kind: "product",
    targetId,
    businessId: "biz-1",
    document: "",
    embedding: vector(0),
    ...overrides,
  };
}

class FakeCandidates implements SupportCatalogCandidates {
  readonly listed: SupportCatalogCandidateQuery[] = [];
  error: Error | null = null;

  constructor(private readonly rows: SupportCatalogCandidate[]) {}

  async list(query: SupportCatalogCandidateQuery): Promise<SupportCatalogCandidate[]> {
    this.listed.push(query);

    if (this.error !== null) {
      throw this.error;
    }

    return this.rows.slice(0, query.limit);
  }
}

class FakeEmbedding {
  readonly model = "@cf/google/embeddinggemma-2";
  readonly queries: string[] = [];
  error: Error | null = null;
  vector = vector(0);

  async embedQuery(text: string): Promise<number[]> {
    this.queries.push(text);

    if (this.error !== null) {
      throw this.error;
    }

    return this.vector;
  }
}

function fixture(rows: SupportCatalogCandidate[]) {
  const candidates = new FakeCandidates(rows);
  const embedding = new FakeEmbedding();
  const errors: string[] = [];

  const retriever = new RetrieveSupportCatalog({
    candidates,
    embedding,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { retriever, candidates, embedding, errors };
}

describe("RetrieveSupportCatalog", () => {
  it("ranks semantic matches and drops candidates below the threshold", async () => {
    const tacos = candidate("prod-taco", {
      document: "business: Taquería Casa Rosa\nproduct: Taco de pastor",
    });

    const plumbing = candidate("prod-tuberia", {
      businessId: "biz-plumbing",
      document: "business: Plomería Ruiz\nservice: Reparación de tubería",
      embedding: vector(1),
    });

    const { retriever, embedding } = fixture([tacos, plumbing]);

    embedding.vector = vector(0);

    const matches = await retriever.retrieve({ text: "algo para cenar" });

    expect(matches).toEqual([
      {
        kind: "product",
        targetId: "prod-taco",
        businessId: "biz-1",
        score: expect.closeTo(SUPPORT_CATALOG_SEMANTIC_WEIGHT, 5),
      },
    ]);
  });

  it("merges keyword coverage with the semantic score", async () => {
    const keyword = candidate("prod-pastor", {
      document: "business: Taquería Casa Rosa\nproduct: Taco al pastor",
      embedding: vector(1),
    });

    const semantic = candidate("prod-pizza", {
      businessId: "biz-pizza",
      document: "business: Pizzería Roma\nproduct: Pizza napolitana",
    });

    const { retriever, embedding } = fixture([keyword, semantic]);

    embedding.vector = vector(0);

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(matches.map((match) => match.targetId)).toEqual(["prod-pizza", "prod-pastor"]);
    expect(matches[0]?.score).toBeCloseTo(SUPPORT_CATALOG_SEMANTIC_WEIGHT);
    expect(matches[1]?.score).toBeCloseTo(SUPPORT_CATALOG_KEYWORD_WEIGHT);
  });

  it("caps the query terms used for keyword coverage", async () => {
    const row = candidate("prod-1", { document: "alpha beta", embedding: vector(1) });

    const retriever = new RetrieveSupportCatalog({
      candidates: new FakeCandidates([row]),
      embedding: new FakeEmbedding(),
      minScore: 0,
    });

    const matches = await retriever.retrieve({
      text: "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho",
    });

    expect(matches[0]?.score).toBeCloseTo(SUPPORT_CATALOG_KEYWORD_WEIGHT * (2 / 16));
  });

  it("forwards the kind filter and bounded candidate pool with the active model", async () => {
    const { retriever, candidates } = fixture([
      candidate("biz-1", { kind: "business", document: "tacos" }),
    ]);

    await retriever.retrieve({ text: "tacos", kind: "business" });

    expect(candidates.listed).toEqual([
      {
        limit: SUPPORT_CATALOG_RETRIEVAL_CANDIDATE_CAP,
        kind: "business",
        embeddingModel: "@cf/google/embeddinggemma-2",
      },
    ]);
  });

  it("caps results at topK with a deterministic kind and target tie-break", async () => {
    const rows = [
      candidate("prod-b"),
      candidate("biz-z", { kind: "business" }),
      candidate("prod-a"),
      candidate("biz-a", { kind: "business" }),
    ];

    const configured = new RetrieveSupportCatalog({
      candidates: new FakeCandidates(rows),
      embedding: new FakeEmbedding(),
      topK: 3,
    });

    const matches = await configured.retrieve({ text: "zzz" });

    expect(matches.map((match) => [match.kind, match.targetId])).toEqual([
      ["business", "biz-a"],
      ["business", "biz-z"],
      ["product", "prod-a"],
    ]);
    expect(SUPPORT_CATALOG_RETRIEVAL_TOP_K).toBe(5);
  });

  it("returns no matches for a query without searchable terms", async () => {
    const { retriever, candidates, embedding } = fixture([candidate("prod-1")]);

    expect(await retriever.retrieve({ text: " ¿? -- " })).toEqual([]);
    expect(candidates.listed).toEqual([]);
    expect(embedding.queries).toEqual([]);
  });

  it("degrades to keyword-only ranking when the query embedding fails", async () => {
    const { retriever, embedding, errors } = fixture([
      candidate("prod-pastor", { document: "product: Taco al pastor" }),
    ]);

    embedding.error = new Error("embedding unavailable");

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(matches.map((match) => match.targetId)).toEqual(["prod-pastor"]);
    expect(matches[0]?.score).toBeCloseTo(SUPPORT_CATALOG_KEYWORD_WEIGHT);
    expect(errors).toContain("support-catalog-retrieval: query embedding failed");
  });

  it("degrades to no matches when the candidate read fails", async () => {
    const { retriever, candidates, errors } = fixture([candidate("prod-1")]);

    candidates.error = new Error("d1 unavailable");

    expect(await retriever.retrieve({ text: "tacos" })).toEqual([]);
    expect(errors).toContain("support-catalog-retrieval: candidate read failed");
  });
});
