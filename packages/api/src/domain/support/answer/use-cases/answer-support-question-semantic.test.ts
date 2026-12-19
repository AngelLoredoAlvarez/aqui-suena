import type { VisibleProduct } from "@aqui-suena/api/domain/support/answer/product-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import type {
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import type { BuildDirectoryEvidenceInput } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  SupportCatalogRetrievalMatch,
  SupportCatalogRetrievalQuery,
  SupportCatalogRetriever,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { describe, expect, it } from "vitest";

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];
  reply = "No tengo datos.";

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    return { text: this.reply };
  }
}

class FakeProductCatalog {
  readonly calls: ProductQuery[] = [];
  readonly lookupCalls: (readonly string[])[] = [];
  results: VisibleProduct[] = [];
  lookupResults: VisibleProduct[] = [];
  error: Error | null = null;
  lookupError: Error | null = null;

  async searchVisible(query: ProductQuery): Promise<VisibleProduct[]> {
    this.calls.push(query);

    if (this.error !== null) {
      throw this.error;
    }

    return this.results;
  }

  async listVisibleByIds(ids: readonly string[]): Promise<VisibleProduct[]> {
    this.lookupCalls.push(ids);

    if (this.lookupError !== null) {
      throw this.lookupError;
    }

    const requested = new Set(ids);

    return this.lookupResults.filter((product) => requested.has(product.productId));
  }
}

class FakeDirectory {
  readonly calls: BuildDirectoryEvidenceInput[] = [];
  evidence: SupportDirectoryEvidence = { entries: [], totalOpen: 0 };

  async build(input: BuildDirectoryEvidenceInput = {}): Promise<SupportDirectoryEvidence> {
    this.calls.push(input);

    return this.evidence;
  }
}

class FakeSemanticCatalog implements SupportCatalogRetriever {
  readonly queries: SupportCatalogRetrievalQuery[] = [];
  matches: SupportCatalogRetrievalMatch[] = [];
  error: Error | null = null;

  async retrieve(query: SupportCatalogRetrievalQuery): Promise<SupportCatalogRetrievalMatch[]> {
    this.queries.push(query);

    if (this.error !== null) {
      throw this.error;
    }

    return this.matches;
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
    productId: "prod-pastor",
    productName: "Taco de pastor",
    productDescription: "Con piña",
    productPrice: 2500,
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

function fixture(
  options: {
    productCatalog?: FakeProductCatalog;
    directory?: FakeDirectory;
    catalog?: FakeSemanticCatalog;
    withMedia?: boolean;
  } = {},
) {
  const answer = new FakeAnswer();
  const errors: string[] = [];

  const useCase = new AnswerSupportQuestion({
    plans: { retrieve: async () => [] },
    ...(options.withMedia
      ? {
          media: {
            retrieve: async () => [
              {
                mediaId: "med-flyer",
                businessId: "biz-other",
                accountId: "acc-other",
                kind: "flyer" as const,
                category: "food" as const,
                planId: "community" as const,
                document: "business: Otro negocio\nproduct: Otra cosa",
                ocrText: null,
                caption: null,
                score: 0.8,
              },
            ],
          },
        }
      : {}),
    productCatalog: options.productCatalog,
    directory: options.directory,
    catalog: options.catalog,
    answer,
    flags: { isEnabled: async () => true },
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, answer, errors };
}

describe("AnswerSupportQuestion semantic catalog", () => {
  it("selects structured product candidates after a lexical product miss", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.lookupResults = [
      visibleProduct({
        businessId: "biz-loncheria",
        businessName: "Lonchería Sofía",
        accountId: "acc-loncheria",
        productId: "prod-torta",
        productName: "Torta de milanesa",
        productDescription: null,
        productPrice: 7500,
      }),
    ];

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-torta", businessId: "biz-loncheria", score: 0.82 },
    ];

    const { useCase, answer } = fixture({ productCatalog, catalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(catalog.queries).toEqual([{ text: "quiero una torta de milanesa", kind: "product" }]);
    expect(productCatalog.lookupCalls).toEqual([["prod-torta"]]);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Lonchería Sofía");
    expect(result.reply).not.toContain("Torta de milanesa");
  });

  it("still runs semantic retrieval when media evidence matched a product miss", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.lookupResults = [
      visibleProduct({
        businessId: "biz-loncheria",
        businessName: "Lonchería Sofía",
        accountId: "acc-loncheria",
        productId: "prod-torta",
        productName: "Torta de milanesa",
        productDescription: null,
        productPrice: 7500,
      }),
    ];
    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-torta", businessId: "biz-loncheria", score: 0.82 },
    ];

    const { useCase, answer } = fixture({ productCatalog, catalog, withMedia: true });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(catalog.queries).toEqual([{ text: "quiero una torta de milanesa", kind: "product" }]);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Lonchería Sofía");
  });

  it("does not call semantic retrieval when the lexical search already matched", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const catalog = new FakeSemanticCatalog();

    const { useCase } = fixture({ productCatalog, catalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(catalog.queries).toEqual([]);
  });

  it("uses semantic product candidates to filter a directory product miss", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

    const productCatalog = new FakeProductCatalog();
    productCatalog.lookupResults = [visibleProduct()];

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-pastor", businessId: "biz-tacos", score: 0.8 },
    ];

    const { useCase, answer } = fixture({ directory, productCatalog, catalog });

    const result = await useCase.execute({ message: "quiero cenar tacos", locale: "es" });

    expect(catalog.queries).toEqual([{ text: "quiero cenar tacos", kind: "product" }]);
    expect(directory.calls[0]).toMatchObject({
      businessIds: new Set(["biz-tacos"]),
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Tacos El Profe");
  });

  it("asks for clarification on a generic dining question before semantic retrieval", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "business", targetId: "biz-tacos", businessId: "biz-tacos", score: 0.77 },
    ];

    const { useCase, answer } = fixture({
      directory,
      productCatalog: new FakeProductCatalog(),
      catalog,
    });

    const result = await useCase.execute({ message: "algo para cenar", locale: "es" });

    expect(catalog.queries).toEqual([]);
    expect(directory.calls).toEqual([]);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("¿Negocios de qué tipo?");
  });

  it("asks for clarification on a generic open-business question before semantic retrieval", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "business", targetId: "biz-tacos", businessId: "biz-tacos", score: 0.77 },
    ];

    const { useCase } = fixture({ directory, catalog });

    const result = await useCase.execute({ message: "¿qué negocios abren ahora?", locale: "es" });

    expect(catalog.queries).toEqual([]);
    expect(directory.calls).toEqual([]);
    expect(result.reply).toContain("¿Negocios de qué tipo?");
  });

  it("does not run the semantic product fallback for a directory classification typo", async () => {
    const directory = new FakeDirectory();
    const productCatalog = new FakeProductCatalog();

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-pastor", businessId: "biz-tacos", score: 0.8 },
    ];

    const { useCase, answer } = fixture({ directory, productCatalog, catalog });

    const result = await useCase.execute({
      message: "dame la lista de ploremos que esten abiertos en rioverde",
      locale: "es",
    });

    expect(catalog.queries).toEqual([]);
    expect(productCatalog.calls).toEqual([]);
    expect(directory.calls[0]).toMatchObject({
      classification: { category: "trades", subcategory: "plumber" },
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(true);
    expect(result.reply).not.toContain("Plomería");
  });

  it("keeps an unresolved directory product typo empty instead of using the semantic fallback", async () => {
    const directory = new FakeDirectory();
    const productCatalog = new FakeProductCatalog();

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-pastor", businessId: "biz-tacos", score: 0.8 },
    ];

    const { useCase, answer } = fixture({ directory, productCatalog, catalog });

    const result = await useCase.execute({
      message: "dame la lista de zzzzz que esten abiertos en rioverde",
      locale: "es",
    });

    expect(catalog.queries).toEqual([]);
    expect(productCatalog.calls).toHaveLength(1);
    expect(productCatalog.calls[0]?.terms).toEqual(["zzzzz"]);
    expect(directory.calls[0]).toMatchObject({
      businessIds: new Set(),
      productFilterMiss: true,
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(true);
    expect(result.reply).not.toContain("Tacos El Profe");
  });

  it("does not run the semantic product fallback for conflicting classification typos", async () => {
    const directory = new FakeDirectory();
    const productCatalog = new FakeProductCatalog();

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-pastor", businessId: "biz-tacos", score: 0.8 },
    ];

    const { useCase, answer } = fixture({ directory, productCatalog, catalog });

    const result = await useCase.execute({
      message: "dame la lista de ploremos y electricidtas que esten abiertos",
      locale: "es",
    });

    expect(catalog.queries).toEqual([]);
    expect(productCatalog.calls).toEqual([]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).not.toContain("Tacos El Profe");
  });

  it("falls back to the lexical product result when semantic retrieval fails", async () => {
    const productCatalog = new FakeProductCatalog();

    const catalog = new FakeSemanticCatalog();
    catalog.error = new AiBudgetExceededError("embedding");

    const { useCase, answer, errors } = fixture({ productCatalog, catalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("No encontré negocios");
    expect(answer.calls).toHaveLength(0);
    expect(errors).toContain("support-answer: semantic catalog retrieval failed");
  });

  it("ignores semantic matches that disappear from structured lookup", async () => {
    const productCatalog = new FakeProductCatalog();

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-hidden", businessId: "biz-hidden", score: 0.9 },
    ];

    const { useCase, answer } = fixture({ productCatalog, catalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(productCatalog.lookupCalls).toEqual([["prod-hidden"]]);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("No encontré negocios");
  });

  it("continues when structured product lookup fails", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.lookupError = new Error("db down");

    const catalog = new FakeSemanticCatalog();
    catalog.matches = [
      { kind: "product", targetId: "prod-torta", businessId: "biz-loncheria", score: 0.8 },
    ];

    const { useCase, errors } = fixture({ productCatalog, catalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("No encontré negocios");
    expect(errors).toContain("support-answer: semantic product lookup failed");
  });
});
