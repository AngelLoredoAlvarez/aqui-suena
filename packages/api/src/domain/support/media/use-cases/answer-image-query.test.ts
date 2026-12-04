import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import { IMAGE_QUERY_REPLIES } from "@aqui-suena/api/domain/support/media/image-query-replies";
import type { MediaEmbeddingImage } from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaInsightCandidate } from "@aqui-suena/api/domain/support/media/media-insight-candidates";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import {
  AnswerImageQuery,
  LISTENER_IMAGE_CANDIDATE_CAP,
  LISTENER_IMAGE_MATCH_THRESHOLD,
  LISTENER_IMAGE_TEXT_LIMIT,
} from "@aqui-suena/api/domain/support/media/use-cases/answer-image-query";
import type { ModerationDecision } from "@aqui-suena/api/domain/support/moderation/support-moderation";
import { describe, expect, it } from "vitest";

const DIMENSIONS = 768;
const IMAGE: MediaEmbeddingImage = { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" };

function vector(index: number): number[] {
  return Array.from({ length: DIMENSIONS }, (_, position) => (position === index ? 1 : 0));
}

function candidate(
  mediaId: string,
  businessId: string,
  embedding: number[],
  overrides: Partial<MediaInsightCandidate> = {},
): MediaInsightCandidate {
  return {
    mediaId,
    businessId,
    accountId: `acc-${businessId}`,
    kind: "product",
    category: "food" as BusinessCategory,
    planId: "community",
    document: "Taquería Casa Rosa | product | tacos al pastor",
    ocrText: null,
    caption: null,
    embedding,
    ...overrides,
  };
}

function entry(
  businessId: string,
  businessName: string,
  overrides: Partial<SupportEvidenceEntry> = {},
): SupportEvidenceEntry {
  return {
    mediaId: `med-${businessId}`,
    businessId,
    businessName,
    businessCategory: "food",
    businessAddress: null,
    businessPhone: null,
    planId: "community",
    kind: "product",
    document: "",
    ocrText: null,
    caption: null,
    productId: null,
    flyerId: null,
    photoId: null,
    productName: "Tacos al pastor",
    productPrice: null,
    workTitle: null,
    hours: [],
    imageUrl: null,
    score: 1,
    ...overrides,
  };
}

class FakeQuota {
  readonly calls: string[] = [];
  allowed = true;
  error: Error | null = null;

  async reserve(ipHash: string): Promise<boolean> {
    this.calls.push(ipHash);

    if (this.error !== null) {
      throw this.error;
    }

    return this.allowed;
  }
}

class FakeCandidates {
  readonly limits: number[] = [];
  error: Error | null = null;

  constructor(private readonly rows: MediaInsightCandidate[]) {}

  async list(query: { limit: number }): Promise<MediaInsightCandidate[]> {
    this.limits.push(query.limit);

    if (this.error !== null) {
      throw this.error;
    }

    return this.rows;
  }
}

class FakeEmbedding {
  readonly images: MediaEmbeddingImage[] = [];
  result = vector(0);
  error: Error | null = null;

  async embedImage(image: MediaEmbeddingImage): Promise<number[]> {
    this.images.push(image);

    if (this.error !== null) {
      throw this.error;
    }

    return this.result;
  }
}

class FakeVision {
  readonly images: MediaEmbeddingImage[] = [];
  text = "Un puesto de tacos al pastor.";
  error: Error | null = null;

  async describe(image: MediaEmbeddingImage): Promise<string> {
    this.images.push(image);

    if (this.error !== null) {
      throw this.error;
    }

    return this.text;
  }
}

class FakeRetriever {
  readonly queries: string[] = [];
  matches: MediaInsightRetrievalMatch[] = [];
  error: Error | null = null;

  async retrieve(query: { text: string }): Promise<MediaInsightRetrievalMatch[]> {
    this.queries.push(query.text);

    if (this.error !== null) {
      throw this.error;
    }

    return this.matches;
  }
}

class FakeEvidence {
  readonly calls: { mediaIds: string[]; limit: number }[] = [];
  entries: SupportEvidenceEntry[] = [];

  async build(matches: readonly MediaInsightRetrievalMatch[], limit: number) {
    this.calls.push({ mediaIds: matches.map((match) => match.mediaId), limit });

    return { entries: this.entries.slice(0, limit) };
  }
}

class FakeImageModeration {
  readonly images: { bytes: Uint8Array; mime: string }[] = [];
  decision: ModerationDecision = { allowed: true };
  error: Error | null = null;

  async check(image: { bytes: Uint8Array; mime: string }): Promise<ModerationDecision> {
    this.images.push(image);

    if (this.error !== null) {
      throw this.error;
    }

    return this.decision;
  }
}

class FakeImageAbuse {
  readonly checks: string[][] = [];
  readonly recorded: string[][] = [];
  blocked = false;

  async isBlocked(scopes: readonly string[]): Promise<boolean> {
    this.checks.push([...scopes]);

    return this.blocked;
  }

  async record(scopes: readonly string[]): Promise<void> {
    this.recorded.push([...scopes]);
  }
}

function fixture(
  options: {
    candidates?: MediaInsightCandidate[];
    moderation?: FakeImageModeration;
    abuse?: FakeImageAbuse;
  } = {},
) {
  const quota = new FakeQuota();
  const candidates = new FakeCandidates(
    options.candidates ?? [candidate("med-1", "biz-1", vector(0))],
  );
  const embedding = new FakeEmbedding();
  const vision = new FakeVision();
  const retriever = new FakeRetriever();
  const evidence = new FakeEvidence();
  const moderation = options.moderation;
  const abuse = options.abuse;
  const errors: string[] = [];

  const useCase = new AnswerImageQuery({
    quota,
    candidates,
    embedding,
    vision,
    retriever,
    evidence,
    ...(moderation === undefined ? {} : { moderation }),
    ...(abuse === undefined ? {} : { moderationAbuse: abuse }),
    onError: (message) => {
      errors.push(message);
    },
  });

  return {
    useCase,
    quota,
    candidates,
    embedding,
    vision,
    retriever,
    evidence,
    moderation,
    abuse,
    errors,
  };
}

function match(
  mediaId: string,
  businessId: string,
  overrides: Partial<MediaInsightRetrievalMatch> = {},
): MediaInsightRetrievalMatch {
  return {
    mediaId,
    businessId,
    accountId: `acc-${businessId}`,
    kind: "product",
    category: "food",
    planId: "community",
    document: "",
    ocrText: null,
    caption: null,
    score: 1,
    ...overrides,
  };
}

describe("AnswerImageQuery", () => {
  it("answers a confident visual match without calling the vision model", async () => {
    const { useCase, quota, candidates, embedding, vision, retriever, evidence } = fixture();
    evidence.entries = [entry("biz-1", "Taquería Casa Rosa")];

    const result = await useCase.execute({
      image: IMAGE,
      locale: "es",
      ipHash: "ip-hash",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Coincidencia visual");
    expect(result.reply).toContain("Taquería Casa Rosa");
    expect(result.reply).toContain("Tacos al pastor");
    expect(quota.calls).toEqual(["ip-hash"]);
    expect(candidates.limits).toEqual([LISTENER_IMAGE_CANDIDATE_CAP]);
    expect(embedding.images).toEqual([IMAGE]);
    expect(vision.images).toEqual([]);
    expect(retriever.queries).toEqual([]);
    expect(evidence.calls).toHaveLength(1);
  });

  it("falls back to one vision call and text retrieval when the visual match is weak", async () => {
    const { useCase, embedding, vision, retriever, evidence } = fixture();
    embedding.result = vector(1);
    retriever.matches = [match("med-2", "biz-2")];
    evidence.entries = [entry("biz-2", "Pizzería Napoli", { productName: "Pizza napolitana" })];

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Pizzería Napoli");
    expect(vision.images).toEqual([IMAGE]);
    expect(retriever.queries).toEqual(["Un puesto de tacos al pastor."]);
    expect(evidence.calls[0]?.limit).toBe(LISTENER_IMAGE_TEXT_LIMIT);
  });

  it("asks for a business name or city when the text search finds nothing", async () => {
    const { useCase, embedding } = fixture();
    embedding.result = vector(1);

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Dime el nombre del negocio o la ciudad");
  });

  it("asks for a business name when the vision model returns no text", async () => {
    const { useCase, embedding, vision, retriever } = fixture();
    embedding.result = vector(1);
    vision.text = "   ";

    const result = await useCase.execute({ image: IMAGE, locale: "en" });

    expect(result.reply).toContain("Tell me the business name or city");
    expect(retriever.queries).toEqual([]);
  });

  it("dedupes businesses in the text candidates answer", async () => {
    const { useCase, embedding, retriever, evidence } = fixture();
    embedding.result = vector(1);
    retriever.matches = [match("med-2", "biz-2"), match("med-3", "biz-2"), match("med-4", "biz-3")];
    evidence.entries = [
      entry("biz-2", "Pizzería Napoli"),
      entry("biz-2", "Pizzería Napoli"),
      entry("biz-3", "Taquería Casa Rosa"),
    ];

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.reply.match(/Pizzería Napoli/g)).toHaveLength(1);
    expect(result.reply).toContain("Taquería Casa Rosa");
  });

  it("returns the quota reply without spending AI when the per-IP cap is reached", async () => {
    const { useCase, quota, embedding, vision } = fixture();
    quota.allowed = false;

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("límite de consultas de fotos");
    expect(embedding.images).toEqual([]);
    expect(vision.images).toEqual([]);
  });

  it("fails closed when the quota store fails", async () => {
    const { useCase, quota, embedding, errors } = fixture();
    quota.error = new Error("d1 unavailable");

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result.reply).toContain("límite de consultas de fotos");
    expect(embedding.images).toEqual([]);
    expect(errors).toContain("image-query: quota check failed");
  });

  it("skips the quota when there is no client hash", async () => {
    const { useCase, quota, evidence } = fixture();
    evidence.entries = [entry("biz-1", "Taquería Casa Rosa")];

    await useCase.execute({ image: IMAGE, locale: "es" });

    expect(quota.calls).toEqual([]);
  });

  it("returns the unavailable reply when the visual embedding budget is exhausted", async () => {
    const { useCase, embedding, vision } = fixture();
    embedding.error = new AiBudgetExceededError("embedding");

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No puedo analizar la foto ahora");
    expect(vision.images).toEqual([]);
  });

  it("returns the unavailable reply when the vision budget is exhausted", async () => {
    const { useCase, embedding, vision, retriever } = fixture();
    embedding.result = vector(1);
    vision.error = new AiBudgetExceededError("vision");

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No puedo analizar la foto ahora");
    expect(retriever.queries).toEqual([]);
  });

  it("reports a candidate read failure as unavailable", async () => {
    const { useCase, candidates, vision, errors } = fixture();
    candidates.error = new Error("d1 unavailable");

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No puedo analizar la foto ahora");
    expect(vision.images).toEqual([]);
    expect(errors).toContain("image-query: visual candidates failed");
  });

  it("reports a text retrieval failure as ambiguous", async () => {
    const { useCase, embedding, retriever, errors } = fixture();
    embedding.result = vector(1);
    retriever.error = new Error("d1 unavailable");

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Dime el nombre del negocio o la ciudad");
    expect(errors).toContain("image-query: text retrieval failed");
  });

  it("falls through to vision when the visual candidate has no evidence", async () => {
    const { useCase, vision, retriever, evidence } = fixture();
    evidence.entries = [];
    retriever.matches = [];

    const result = await useCase.execute({ image: IMAGE, locale: "es" });

    expect(result.fallback).toBe(false);
    expect(vision.images).toHaveLength(1);
  });

  it("keeps the match threshold at a conservative value", () => {
    expect(LISTENER_IMAGE_MATCH_THRESHOLD).toBeGreaterThanOrEqual(0.6);
    expect(LISTENER_IMAGE_MATCH_THRESHOLD).toBeLessThan(1);
  });

  it("moderates the image before the quota, embedding and vision", async () => {
    const moderation = new FakeImageModeration();
    const abuse = new FakeImageAbuse();
    const { useCase, quota, embedding, vision, evidence } = fixture({ moderation, abuse });
    evidence.entries = [entry("biz-1", "Taquería Casa Rosa")];

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result.fallback).toBe(false);
    expect(moderation.images).toEqual([IMAGE]);
    expect(quota.calls).toEqual(["ip-hash"]);
    expect(embedding.images).toHaveLength(1);
    expect(vision.images).toEqual([]);
  });

  it("refuses a flagged image before the quota and AI calls", async () => {
    const moderation = new FakeImageModeration();
    moderation.decision = { allowed: false, categories: ["sexual"] };
    const abuse = new FakeImageAbuse();
    const { useCase, quota, embedding, vision, errors } = fixture({ moderation, abuse });

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result).toEqual({ reply: IMAGE_QUERY_REPLIES.blocked.es, fallback: true });
    expect(quota.calls).toEqual([]);
    expect(embedding.images).toEqual([]);
    expect(vision.images).toEqual([]);
    expect(abuse.recorded).toEqual([["ip:ip-hash"]]);
    expect(errors).toEqual([]);
  });

  it("fails closed when the image moderation provider throws", async () => {
    const moderation = new FakeImageModeration();
    moderation.error = new Error("openai down");
    const abuse = new FakeImageAbuse();
    const { useCase, quota, embedding, vision, errors } = fixture({ moderation, abuse });

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result).toEqual({ reply: IMAGE_QUERY_REPLIES.blocked.es, fallback: true });
    expect(quota.calls).toEqual([]);
    expect(embedding.images).toEqual([]);
    expect(vision.images).toEqual([]);
    expect(abuse.recorded).toEqual([["ip:ip-hash"]]);
    expect(errors).toEqual(["image-query: image moderation failed"]);
  });

  it("blocks a scope that already reached the image moderation limit", async () => {
    const moderation = new FakeImageModeration();
    const abuse = new FakeImageAbuse();
    abuse.blocked = true;
    const { useCase, quota, embedding } = fixture({ moderation, abuse });

    const result = await useCase.execute({ image: IMAGE, locale: "es", ipHash: "ip-hash" });

    expect(result).toEqual({ reply: IMAGE_QUERY_REPLIES.blocked.es, fallback: true });
    expect(moderation.images).toEqual([]);
    expect(quota.calls).toEqual([]);
    expect(embedding.images).toEqual([]);
  });
});
