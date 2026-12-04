import type { EmbeddingModel } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import {
  AiBudgetExceededError,
  type AiBudgetPolicy,
} from "@aqui-suena/api/domain/support/budget/ai-budget";
import {
  AI_ESTIMATED_NEURONS,
  chatNeuronsFor,
} from "@aqui-suena/api/domain/support/budget/ai-cost-estimates";
import type { AiUsageKind } from "@aqui-suena/api/domain/support/budget/ai-usage";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";
import type { ScopeEmbedding } from "@aqui-suena/api/domain/support/scope/support-scope-gate";

async function withinBudget<T>(
  budget: AiBudgetPolicy,
  kind: AiUsageKind,
  call: () => Promise<T>,
): Promise<T> {
  const reservation = await budget.reserve(kind, AI_ESTIMATED_NEURONS[kind]);

  if (reservation === null) {
    throw new AiBudgetExceededError(kind);
  }

  try {
    return await call();
  } finally {
    await budget.settle(reservation);
  }
}

export class BudgetedSupportAnswerModel implements SupportAnswerModel {
  constructor(
    private readonly inner: SupportAnswerModel,
    private readonly budget: AiBudgetPolicy,
  ) {}

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    const reservation = await this.budget.reserve("chat", AI_ESTIMATED_NEURONS.chat);

    if (reservation === null) {
      throw new AiBudgetExceededError("chat");
    }

    let actual: number | undefined;

    try {
      const result = await this.inner.answer(input);
      actual = result.usage === undefined ? undefined : chatNeuronsFor(result.usage);

      return result;
    } finally {
      await this.budget.settle(reservation, actual);
    }
  }
}

export class BudgetedEmbeddingModel implements EmbeddingModel {
  constructor(
    private readonly inner: EmbeddingModel,
    private readonly budget: AiBudgetPolicy,
  ) {}

  get model(): string {
    return this.inner.model;
  }

  async embed(texts: string[]): Promise<number[][]> {
    return withinBudget(this.budget, "embedding", () => this.inner.embed(texts));
  }
}

export class BudgetedMediaEmbeddingModel implements MediaEmbeddingModel {
  constructor(
    private readonly inner: MediaEmbeddingModel,
    private readonly budget: AiBudgetPolicy,
  ) {}

  get model(): string {
    return this.inner.model;
  }

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    return withinBudget(this.budget, "embedding", () => this.inner.embedDocument(input));
  }

  async embedQuery(text: string): Promise<number[]> {
    return withinBudget(this.budget, "embedding", () => this.inner.embedQuery(text));
  }

  async embedImage(image: MediaEmbeddingImage): Promise<number[]> {
    return withinBudget(this.budget, "embedding", () => this.inner.embedImage(image));
  }
}

export class BudgetedScopeEmbedding implements ScopeEmbedding {
  constructor(
    private readonly inner: ScopeEmbedding,
    private readonly budget: AiBudgetPolicy,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    return withinBudget(this.budget, "embedding", () => this.inner.embed(texts));
  }
}

export class BudgetedMediaVisionModel implements MediaVisionModel {
  constructor(
    private readonly inner: MediaVisionModel,
    private readonly budget: AiBudgetPolicy,
  ) {}

  get model(): string {
    return this.inner.model;
  }

  async extractText(image: MediaEmbeddingImage): Promise<string> {
    return withinBudget(this.budget, "ocr", () => this.inner.extractText(image));
  }

  async caption(image: MediaEmbeddingImage): Promise<string> {
    return withinBudget(this.budget, "caption", () => this.inner.caption(image));
  }

  async describe(image: MediaEmbeddingImage): Promise<string> {
    return withinBudget(this.budget, "vision", () => this.inner.describe(image));
  }
}
