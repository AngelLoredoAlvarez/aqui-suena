import type { VisibleProduct } from "@aqui-suena/api/domain/support/answer/product-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import type {
  SupportBusinessProfileEntry,
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  buildSupportVocabulary,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import type { BuildDirectoryEvidenceInput } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import { describe, expect, it } from "vitest";

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];
  reply = "No tengo datos.";
  error: Error | null = null;

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    if (this.error !== null) {
      throw this.error;
    }

    return { text: this.reply };
  }
}

class FakeProductCatalog {
  readonly calls: ProductQuery[] = [];
  results: VisibleProduct[] = [];

  async searchVisible(query: ProductQuery): Promise<VisibleProduct[]> {
    this.calls.push(query);

    return this.results;
  }
}

class FakeDirectory {
  readonly calls: BuildDirectoryEvidenceInput[] = [];
  evidence: SupportDirectoryEvidence = { entries: [], totalOpen: 0 };

  async build(input: BuildDirectoryEvidenceInput = {}): Promise<SupportDirectoryEvidence> {
    this.calls.push(input);

    return {
      ...this.evidence,
      ...(input.productFilterMiss === true ? { productFilterMiss: true } : {}),
    };
  }
}

class FakeVocabulary {
  calls = 0;

  constructor(
    private readonly value: SupportVocabulary,
    private readonly error?: Error,
  ) {}

  async load(): Promise<SupportVocabulary> {
    this.calls += 1;

    if (this.error !== undefined) {
      throw this.error;
    }

    return this.value;
  }
}

function visibleProduct(overrides: Partial<VisibleProduct> = {}): VisibleProduct {
  return {
    accountId: "acc-biz-tacos",
    businessId: "biz-tacos",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    productId: "prod-burger",
    productName: "Hamburguesa clásica",
    productDescription: "Carne de res, queso y jitomate",
    productPrice: 8500,
    ...overrides,
  };
}

function directoryEntry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-tacos",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [{ id: "hour-1", businessId: "biz-tacos", day: 1, openMinute: 540, closeMinute: 900 }],
    currentLocalTime: "2026-12-15 12:00 PM",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    ...overrides,
  };
}

function businessProfileEntry(
  overrides: Partial<SupportBusinessProfileEntry> = {},
): SupportBusinessProfileEntry {
  return {
    businessId: "biz-bakery",
    businessName: "Repostería La Dulce",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [
      { id: "hour-bakery", businessId: "biz-bakery", day: 1, openMinute: 540, closeMinute: 900 },
    ],
    currentLocalTime: "2026-12-15 12:00 PM",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    products: [
      {
        productId: "prod-cake",
        name: "Pastel de chocolate",
        description: "Pastel húmedo de chocolate",
        price: 25000,
      },
    ],
    productTotal: 1,
    services: [],
    serviceTotal: 0,
    ...overrides,
  };
}

const productVocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Hot cakes", "Pastel de chocolate"],
  categoryNames: ["postres"],
  businessNames: ["Tacos El Profe", "Repostería La Dulce"],
});

function fixture(
  options: {
    productCatalog?: FakeProductCatalog;
    directory?: FakeDirectory;
    vocabulary?: FakeVocabulary;
    profile?: { build: (message: string) => Promise<{ entries: SupportBusinessProfileEntry[] }> };
    answer?: FakeAnswer;
  } = {},
) {
  const answer = options.answer ?? new FakeAnswer();
  const errors: string[] = [];

  return {
    useCase: new AnswerSupportQuestion({
      plans: { retrieve: async () => [] },
      media: { retrieve: async () => [] },
      ...(options.directory === undefined ? {} : { directory: options.directory }),
      ...(options.profile === undefined ? {} : { profile: options.profile }),
      productCatalog: options.productCatalog ?? new FakeProductCatalog(),
      productVocabulary: options.vocabulary ?? new FakeVocabulary(productVocabulary),
      answer,
      flags: { isEnabled: async () => true },
      onError: (message) => {
        errors.push(message);
      },
    }),
    answer,
    errors,
  };
}

describe("AnswerSupportQuestion low-confidence suggestions", () => {
  it("attaches deterministic suggestions to a product search miss without calling the model", async () => {
    const productCatalog = new FakeProductCatalog();
    const vocabulary = new FakeVocabulary(productVocabulary);
    const { useCase, answer } = fixture({ productCatalog, vocabulary });

    const result = await useCase.execute({
      message: "quiero cenar hamburguezas",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toBe("No encontré negocios que vendan hamburguezas.");
    expect(result.suggestions).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hamburguesa"?',
        query: "quiero cenar hamburguesa",
      },
    ]);
    expect(answer.calls).toHaveLength(0);
    expect(vocabulary.calls).toBe(1);
  });

  it("localizes suggestions in English", async () => {
    const { useCase, answer } = fixture();

    const result = await useCase.execute({
      message: "which businesses sell hotkek",
      locale: "en",
    });

    expect(result.fallback).toBe(false);
    expect(result.suggestions).toEqual([
      {
        kind: "corrected_query",
        label: 'Did you mean "hotcakes"?',
        query: "which businesses sell hotcakes",
      },
    ]);
    expect(answer.calls).toHaveLength(0);
  });

  it("attaches suggestions when a directory product filter misses but alternatives exist", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };
    const { useCase, answer } = fixture({ directory });

    const result = await useCase.execute({
      message: "quiero cenar hamburguezas",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain('No encontré negocios que vendan "hamburguezas".');
    expect(result.reply).toContain("Tacos El Profe");
    expect(directory.calls[0]?.productFilterMiss).toBe(true);
    expect(result.suggestions).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hamburguesa"?',
        query: "quiero cenar hamburguesa",
      },
    ]);
    expect(answer.calls).toHaveLength(0);
  });

  it("attaches suggestions to the deterministic product fallback", async () => {
    const directory = new FakeDirectory();
    const { useCase } = fixture({ directory });

    const result = await useCase.execute({
      message: "quiero cenar hamburguezas",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toBe("No encontré negocios abiertos ahora que vendan hamburguezas.");
    expect(result.suggestions).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hamburguesa"?',
        query: "quiero cenar hamburguesa",
      },
    ]);
  });

  it("suggests corrected classification terms when conflicting typos remain unresolved", async () => {
    const directory = new FakeDirectory();
    const { useCase, answer } = fixture({ directory });

    const result = await useCase.execute({
      message: "dame la lista de ploremos y electricidtas que esten abiertos en rioverde",
      locale: "es",
    });

    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(true);
    expect(result.reply).not.toContain("Tacos El Profe");
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions?.[0]).toMatchObject({
      kind: "corrected_query",
      label: expect.stringContaining("plomeros"),
      query: expect.stringContaining("electricistas"),
    });
    expect(result.suggestions?.[0]?.label).toContain("electricistas");
  });

  it("attaches profile product candidates to the validation fallback", async () => {
    const answer = new FakeAnswer();
    answer.reply = "Cuesta $99.00 MXN.";

    const vocabulary = new FakeVocabulary(
      buildSupportVocabulary({
        productNames: ["Pastel de chocolate"],
        categoryNames: [],
        businessNames: [],
      }),
    );

    const { useCase } = fixture({
      answer,
      vocabulary,
      profile: {
        build: async () => ({ entries: [businessProfileEntry()] }),
      },
    });

    const result = await useCase.execute({
      message: "¿qué vende Repostería La Dulce?",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No tengo evidencia suficiente");
    expect(result.suggestions).toEqual([
      {
        kind: "product",
        label: "Buscar Pastel de chocolate",
        query: "pastel de chocolate",
      },
    ]);
    expect(answer.calls).toHaveLength(1);
  });

  it("does not load suggestions for successful outcomes", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];
    const vocabulary = new FakeVocabulary(productVocabulary);
    const { useCase } = fixture({ productCatalog, vocabulary });

    const result = await useCase.execute({
      message: "quiero cenar hamburguezas",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.suggestions).toBeUndefined();
    expect(vocabulary.calls).toBe(0);
  });

  it("omits suggestions when the AI budget is exhausted", async () => {
    const answer = new FakeAnswer();
    answer.error = new AiBudgetExceededError("chat");

    const vocabulary = new FakeVocabulary(productVocabulary);
    const { useCase } = fixture({ answer, vocabulary });

    const result = await useCase.execute({
      message: "¿cuál es el plan más barato?",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.suggestions).toBeUndefined();
    expect(vocabulary.calls).toBe(0);
  });

  it("keeps the low-confidence reply when vocabulary loading fails", async () => {
    const productCatalog = new FakeProductCatalog();
    const vocabulary = new FakeVocabulary(productVocabulary, new Error("index unavailable"));
    const { useCase, errors } = fixture({ productCatalog, vocabulary });

    const result = await useCase.execute({
      message: "quiero cenar hamburguezas",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toBe("No encontré negocios que vendan hamburguezas.");
    expect(result.suggestions).toBeUndefined();
    expect(errors).toContain("support-answer: product vocabulary failed");
  });
});
