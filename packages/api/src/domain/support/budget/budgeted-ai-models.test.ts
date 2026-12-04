import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type { EmbeddingModel } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import { VectorPlanCatalogRetriever } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import type { AiBudgetPolicy } from "@aqui-suena/api/domain/support/budget/ai-budget";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  AiUsageKind,
  AiUsageReservation,
} from "@aqui-suena/api/domain/support/budget/ai-usage";
import {
  BudgetedEmbeddingModel,
  BudgetedMediaEmbeddingModel,
  BudgetedMediaVisionModel,
  BudgetedSupportAnswerModel,
} from "@aqui-suena/api/domain/support/budget/budgeted-ai-models";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaInsightCandidate } from "@aqui-suena/api/domain/support/media/media-insight-candidates";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";
import { RetrieveMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/retrieve-media-insights";
import { describe, expect, it } from "vitest";

class FakeBudget implements AiBudgetPolicy {
  readonly reserves: { kind: AiUsageKind; estimate: number }[] = [];
  readonly settles: { reservation: AiUsageReservation; actual?: number }[] = [];
  blocked = false;

  async reserve(kind: AiUsageKind, estimate: number): Promise<AiUsageReservation | null> {
    this.reserves.push({ kind, estimate });

    if (this.blocked) {
      return null;
    }

    return { day: "2026-12-03", scope: "global", kind, neurons: estimate };
  }

  async settle(reservation: AiUsageReservation, actual?: number): Promise<void> {
    this.settles.push({ reservation, actual });
  }
}

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];
  result: SupportAnswerModelResult = { text: "answer" };
  error: Error | null = null;

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    if (this.error !== null) {
      throw this.error;
    }

    return this.result;
  }
}

class FakeEmbedding implements EmbeddingModel {
  readonly model = "@cf/baai/bge-m3";
  readonly calls: string[][] = [];

  async embed(texts: string[]): Promise<number[][]> {
    this.calls.push(texts);

    return texts.map(() => [1, 0, 0]);
  }
}

class FakeMediaEmbedding implements MediaEmbeddingModel {
  readonly model = "@cf/google/embeddinggemma-2";
  readonly documents: MediaDocumentEmbeddingInput[] = [];
  readonly queries: string[] = [];
  readonly images: MediaEmbeddingImage[] = [];

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    this.documents.push(input);

    return [1, 0, 0];
  }

  async embedQuery(text: string): Promise<number[]> {
    this.queries.push(text);

    return [1, 0, 0];
  }

  async embedImage(image: MediaEmbeddingImage): Promise<number[]> {
    this.images.push(image);

    return [1, 0, 0];
  }
}

const IMAGE: MediaEmbeddingImage = { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" };

class FakeVision implements MediaVisionModel {
  readonly model = "@cf/moondream/moondream3.1-9B-A2B";
  readonly texts: MediaEmbeddingImage[] = [];
  readonly captions: MediaEmbeddingImage[] = [];
  readonly descriptions: MediaEmbeddingImage[] = [];

  async extractText(image: MediaEmbeddingImage): Promise<string> {
    this.texts.push(image);

    return "text";
  }

  async caption(image: MediaEmbeddingImage): Promise<string> {
    this.captions.push(image);

    return "caption";
  }

  async describe(image: MediaEmbeddingImage): Promise<string> {
    this.descriptions.push(image);

    return "description";
  }
}

describe("BudgetedSupportAnswerModel", () => {
  it("reserves before the call and settles with the reported token usage", async () => {
    const budget = new FakeBudget();

    const inner = new FakeAnswer();
    inner.result = {
      text: "answer",
      usage: { inputTokens: 1_000, outputTokens: 200 },
    };

    const result = await new BudgetedSupportAnswerModel(inner, budget).answer({
      system: "system",
      user: "user",
    });

    expect(result.text).toBe("answer");
    expect(budget.reserves).toEqual([{ kind: "chat", estimate: 30 }]);
    expect(budget.settles).toEqual([
      {
        reservation: { day: "2026-12-03", scope: "global", kind: "chat", neurons: 30 },
        actual: 12,
      },
    ]);
    expect(inner.calls).toHaveLength(1);
  });

  it("does not call the model when the budget is exhausted", async () => {
    const budget = new FakeBudget();
    budget.blocked = true;

    const inner = new FakeAnswer();

    const call = new BudgetedSupportAnswerModel(inner, budget).answer({
      system: "system",
      user: "user",
    });

    await expect(call).rejects.toBeInstanceOf(AiBudgetExceededError);
    expect(inner.calls).toEqual([]);
    expect(budget.settles).toEqual([]);
  });

  it("keeps the estimate when the model reports no usage and still settles on failure", async () => {
    const budget = new FakeBudget();

    const inner = new FakeAnswer();
    inner.error = new Error("model unavailable");

    const call = new BudgetedSupportAnswerModel(inner, budget).answer({
      system: "system",
      user: "user",
    });

    await expect(call).rejects.toThrow("model unavailable");
    expect(budget.settles).toEqual([
      {
        reservation: { day: "2026-12-03", scope: "global", kind: "chat", neurons: 30 },
        actual: undefined,
      },
    ]);
  });
});

describe("BudgetedEmbeddingModel", () => {
  it("gates plan embeddings with the embedding kind", async () => {
    const budget = new FakeBudget();
    const inner = new FakeEmbedding();

    await new BudgetedEmbeddingModel(inner, budget).embed(["query"]);

    expect(budget.reserves).toEqual([{ kind: "embedding", estimate: 1 }]);
    expect(inner.calls).toEqual([["query"]]);
  });

  it("blocks the call when the budget refuses the reservation", async () => {
    const budget = new FakeBudget();
    budget.blocked = true;

    const inner = new FakeEmbedding();

    await expect(new BudgetedEmbeddingModel(inner, budget).embed(["query"])).rejects.toBeInstanceOf(
      AiBudgetExceededError,
    );
    expect(inner.calls).toEqual([]);
  });
});

describe("BudgetedMediaEmbeddingModel", () => {
  it("gates documents and queries as embedding usage and keeps the model name", async () => {
    const budget = new FakeBudget();
    const inner = new FakeMediaEmbedding();
    const model = new BudgetedMediaEmbeddingModel(inner, budget);

    expect(model.model).toBe(inner.model);

    await model.embedDocument({ title: "Taqueria", text: "tacos" });
    await model.embedQuery("tacos");

    expect(budget.reserves).toEqual([
      { kind: "embedding", estimate: 1 },
      { kind: "embedding", estimate: 1 },
    ]);
    expect(inner.documents).toHaveLength(1);
    expect(inner.queries).toEqual(["tacos"]);
  });

  it("gates a transient listener image with the embedding kind", async () => {
    const budget = new FakeBudget();
    const inner = new FakeMediaEmbedding();
    const model = new BudgetedMediaEmbeddingModel(inner, budget);
    const image = { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" };

    await model.embedImage(image);

    expect(budget.reserves).toEqual([{ kind: "embedding", estimate: 1 }]);
    expect(inner.images).toEqual([image]);
  });
});

describe("BudgetedMediaVisionModel", () => {
  it("gates OCR and captions with their own usage kinds", async () => {
    const budget = new FakeBudget();
    const inner = new FakeVision();
    const model = new BudgetedMediaVisionModel(inner, budget);

    await model.extractText(IMAGE);
    await model.caption(IMAGE);

    expect(budget.reserves).toEqual([
      { kind: "ocr", estimate: 70 },
      { kind: "caption", estimate: 30 },
    ]);
    expect(inner.texts).toEqual([IMAGE]);
    expect(inner.captions).toEqual([IMAGE]);
  });

  it("does not call the vision model when OCR is blocked", async () => {
    const budget = new FakeBudget();
    budget.blocked = true;

    const inner = new FakeVision();

    await expect(
      new BudgetedMediaVisionModel(inner, budget).extractText(IMAGE),
    ).rejects.toBeInstanceOf(AiBudgetExceededError);
    expect(inner.texts).toEqual([]);
  });

  it("gates a listener image description with the vision kind", async () => {
    const budget = new FakeBudget();
    const inner = new FakeVision();

    await new BudgetedMediaVisionModel(inner, budget).describe(IMAGE);

    expect(budget.reserves).toEqual([{ kind: "vision", estimate: 30 }]);
    expect(inner.descriptions).toEqual([IMAGE]);
  });
});

describe("budget-blocked retrieval", () => {
  it("degrades plan retrieval to the full catalog without an embedding call", async () => {
    const budget = new FakeBudget();
    budget.blocked = true;

    const inner = new FakeEmbedding();
    const queries: number[][] = [];

    const plans: Plan[] = [
      {
        id: "community",
        name: "Comunidad",
        audience: "Presencia básica.",
        description: "Anuncia tu negocio sin costo.",
        benefits: [],
        priceMonthly: 0,
        priceAnnual: 0,
        currency: "MXN",
        active: true,
        entitlements: ENTITLEMENTS.community,
      },
    ];

    const retriever = new VectorPlanCatalogRetriever({
      planRepository: { list: async () => plans } as never,
      embeddingModel: new BudgetedEmbeddingModel(inner, budget),
      vectorIndex: {
        query: async (vector: number[]) => {
          queries.push(vector);

          return [];
        },
        upsert: async () => undefined,
      },
      topK: 2,
    });

    const result = await retriever.retrieve("¿qué planes hay?");

    expect(result).toEqual(plans);
    expect(inner.calls).toEqual([]);
    expect(queries).toEqual([]);
  });

  it("keeps keyword-only retrieval when the query embedding is blocked", async () => {
    const budget = new FakeBudget();
    budget.blocked = true;

    const inner = new FakeMediaEmbedding();

    const row: MediaInsightCandidate = {
      mediaId: "med-1",
      businessId: "biz-1",
      accountId: "acc-1",
      kind: "flyer",
      category: "food",
      planId: "community",
      document: "tacos al pastor",
      ocrText: null,
      caption: null,
      embedding: [1, 0, 0],
    };

    const errors: string[] = [];

    const retriever = new RetrieveMediaInsights({
      candidates: {
        list: async () => [row],
        listByMediaIds: async () => [],
      },
      keywordIndex: {
        search: async () => [{ mediaId: "med-1" }],
      },
      embedding: new BudgetedMediaEmbeddingModel(inner, budget),
      onError: (message) => {
        errors.push(message);
      },
    });

    const matches = await retriever.retrieve({ text: "tacos" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-1"]);
    expect(inner.queries).toEqual([]);
    expect(errors).toEqual(["media-insight-retrieval: query embedding failed"]);
  });
});
