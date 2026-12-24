import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { AccountPlanResolver } from "@aqui-suena/api/domain/plans/account-plan";
import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type { AssistantMetricEvent } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { VisibleProduct } from "@aqui-suena/api/domain/support/answer/product-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import type {
  SupportBusinessProfileEntry,
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
  SupportEvidenceEntry,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import type {
  SupportBusinessLinkTarget,
  SupportBusinessLinkTargetSource,
} from "@aqui-suena/api/domain/support/answer/support-link-targets";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  buildSupportVocabulary,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import type { BuildDirectoryEvidenceInput } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import type {
  ModerationDecision,
  TextModeration,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";
import type {
  ScopeClassification,
  SupportScopeGate,
} from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import { describe, expect, it } from "vitest";

const plans: Plan[] = [
  {
    id: "community",
    name: "Comunidad",
    audience: "Presencia básica.",
    description: "Anuncia tu negocio sin costo.",
    benefits: ["Contacto directo"],
    priceMonthly: 0,
    priceAnnual: 0,
    currency: "MXN",
    active: true,
    entitlements: ENTITLEMENTS.community,
  },
  {
    id: "commerce",
    name: "Comercios & Catálogo",
    audience: "Catálogo completo.",
    description: "Vende tus productos.",
    benefits: ["Catálogo", "Productos"],
    priceMonthly: 14900,
    priceAnnual: 149000,
    currency: "MXN",
    active: true,
    entitlements: ENTITLEMENTS.commerce,
  },
];

function match(
  mediaId: string,
  businessId: string,
  planId: "community" | "trades" | "commerce",
  score: number,
): MediaInsightRetrievalMatch {
  return {
    mediaId,
    businessId,
    accountId: `acc-${businessId}`,
    kind: "flyer",
    category: "food",
    planId,
    document: "evidence",
    ocrText: null,
    caption: null,
    score,
  };
}

function entry(
  mediaId: string,
  businessId: string,
  planId: "community" | "trades" | "commerce",
  overrides: Partial<SupportEvidenceEntry> = {},
): SupportEvidenceEntry {
  return {
    mediaId,
    businessId,
    businessName: businessId,
    businessCategory: "food",
    businessAddress: null,
    businessPhone: null,
    planId,
    kind: "flyer",
    document: "evidence",
    ocrText: null,
    caption: null,
    productId: null,
    flyerId: null,
    photoId: null,
    productName: null,
    productPrice: null,
    workTitle: null,
    hours: [],
    imageUrl: null,
    score: 0.9,
    ...overrides,
  };
}

function directoryEntry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-open",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [{ id: "hour-open", businessId: "biz-open", day: 1, openMinute: 540, closeMinute: 900 }],
    currentLocalTime: "2026-12-05 12:00 PM",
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
      { id: "hour-bakery", businessId: "biz-bakery", day: 6, openMinute: 540, closeMinute: 900 },
    ],
    currentLocalTime: "2026-12-05 12:00 PM",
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

class FakeEvidence {
  readonly calls: { mediaIds: string[]; limit: number }[] = [];

  constructor(private readonly entries: Map<string, SupportEvidenceEntry>) {}

  async build(matches: readonly MediaInsightRetrievalMatch[], limit: number) {
    this.calls.push({ mediaIds: matches.map((match) => match.mediaId), limit });

    return {
      entries: matches
        .slice(0, limit)
        .map((match) => this.entries.get(match.mediaId))
        .filter((value): value is SupportEvidenceEntry => value !== undefined),
    };
  }
}

class FakeAnswer implements SupportAnswerModel {
  readonly calls: {
    system: string;
    user: string;
    history?: readonly { role: "user" | "assistant"; content: string }[];
  }[] = [];
  reply = "No tengo datos de ese negocio; contacta soporte humano.";
  error: Error | null = null;

  async answer(input: {
    system: string;
    user: string;
    history?: readonly { role: "user" | "assistant"; content: string }[];
  }): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    if (this.error !== null) {
      throw this.error;
    }

    return { text: this.reply };
  }
}

class FakeTextModeration implements TextModeration {
  readonly calls: string[] = [];
  decision: ModerationDecision = { allowed: true };
  error: Error | null = null;

  async check(text: string): Promise<ModerationDecision> {
    this.calls.push(text);

    if (this.error !== null) {
      throw this.error;
    }

    return this.decision;
  }
}

class FakeAbuseCounter {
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

class FakeMetrics {
  readonly events: AssistantMetricEvent[] = [];
  error: Error | null = null;

  async record(events: readonly AssistantMetricEvent[]): Promise<void> {
    if (this.error !== null) {
      throw this.error;
    }

    this.events.push(...events);
  }
}

class FakeProductCatalog {
  readonly calls: ProductQuery[] = [];
  readonly limits: (number | undefined)[] = [];
  readonly categoryOfferingCalls: {
    category: BusinessCategory;
    limit: number | undefined;
  }[] = [];
  results: VisibleProduct[] = [];
  categoryOfferings: readonly string[] = [];
  error: Error | null = null;

  async searchVisible(query: ProductQuery, limit?: number): Promise<VisibleProduct[]> {
    this.calls.push(query);
    this.limits.push(limit);

    if (this.error !== null) {
      throw this.error;
    }

    return this.results;
  }

  async listVisibleCategoryOfferings(
    category: BusinessCategory,
    limit?: number,
  ): Promise<readonly string[]> {
    this.categoryOfferingCalls.push({ category, limit });

    if (this.error !== null) {
      throw this.error;
    }

    return this.categoryOfferings;
  }
}

class FakeDirectory {
  readonly calls: BuildDirectoryEvidenceInput[] = [];
  evidence: SupportDirectoryEvidence = { entries: [], totalOpen: 0 };
  error: Error | null = null;

  async build(input: BuildDirectoryEvidenceInput = {}): Promise<SupportDirectoryEvidence> {
    this.calls.push(input);

    if (this.error !== null) {
      throw this.error;
    }

    return this.evidence;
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

function fixture(
  options: {
    flag?: boolean;
    withMedia?: boolean;
    productCatalog?: FakeProductCatalog;
    directory?: FakeDirectory;
    linkTargets?: SupportBusinessLinkTargetSource;
    plan?: Pick<AccountPlanResolver, "resolve">;
    now?: () => Date;
  } = {},
) {
  const communityMatch = match("med-community", "biz-community", "community", 0.95);
  const commerceMatch = match("med-commerce", "biz-commerce", "commerce", 0.8);
  const tradesMatch = match("med-trades", "biz-trades", "trades", 0.7);
  const matches = options.withMedia === false ? [] : [communityMatch, commerceMatch, tradesMatch];

  const evidence = new FakeEvidence(
    new Map([
      [
        "med-community",
        entry("med-community", "biz-community", "community", {
          businessName: "Taqueria Casa Rosa",
          flyerId: "flyer-community",
          productName: "Tacos al pastor",
          productPrice: 12000,
          document: "Taqueria Casa Rosa | flyer | tacos al pastor",
        }),
      ],
      [
        "med-commerce",
        entry("med-commerce", "biz-commerce", "commerce", {
          businessName: "Pizzeria Napoli",
          businessAddress: "Av. Hidalgo 45",
          flyerId: "flyer-commerce",
          productName: "Pizza napolitana",
          productPrice: 15000,
          hours: [
            {
              id: "hour-commerce",
              businessId: "biz-commerce",
              day: 1,
              openMinute: 600,
              closeMinute: 1320,
            },
          ],
        }),
      ],
      [
        "med-trades",
        entry("med-trades", "biz-trades", "trades", {
          businessName: "Plomeria Ruiz",
          businessAddress: "Av. Hidalgo 45",
          flyerId: "flyer-trades",
          workTitle: "Reparación de fuga",
          hours: [
            {
              id: "hour-trades",
              businessId: "biz-trades",
              day: 1,
              openMinute: 600,
              closeMinute: 1320,
            },
          ],
        }),
      ],
    ]),
  );

  const answer = new FakeAnswer();
  const metrics = new FakeMetrics();
  const errors: string[] = [];
  const productCatalog = options.productCatalog;

  const useCase = new AnswerSupportQuestion({
    plans: { retrieve: async () => plans },
    media: {
      retrieve: async () => matches,
    },
    evidence,
    answer,
    flags: {
      isEnabled: async () => options.flag ?? true,
    },
    productCatalog,
    directory: options.directory,
    linkTargets: options.linkTargets,
    plan: options.plan,
    ...(options.now === undefined ? {} : { now: options.now }),
    metrics,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, answer, evidence, metrics, errors, matches, productCatalog };
}

describe("AnswerSupportQuestion", () => {
  it("answers from plans when the media flag is off", async () => {
    const { useCase, answer, evidence, metrics } = fixture({ flag: false });
    answer.reply = "El plan Comunidad es gratis.";

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toBe("El plan Comunidad es gratis.");
    expect(result.links).toEqual([]);
    expect(evidence.calls).toEqual([]);
    expect(metrics.events).toEqual([]);
  });

  it("uses the full plan catalog for a plan-catalog question", async () => {
    const tradesPlan: Plan = {
      id: "trades",
      name: "Oficios & Servicios",
      audience: "Prestadores de servicios.",
      description: "Consigue clientes para tus servicios.",
      benefits: ["Perfil de servicios", "Contacto directo"],
      priceMonthly: 9900,
      priceAnnual: 99000,
      currency: "MXN",
      active: true,
      entitlements: ENTITLEMENTS.trades,
    };

    const catalog = [...plans, tradesPlan];

    const answer = new FakeAnswer();

    let retrieveCalls = 0;

    let retrieveAllCalls = 0;

    answer.reply =
      "La app maneja tres planes: Comunidad, Oficios & Servicios y Comercios & Catálogo.";

    const useCase = new AnswerSupportQuestion({
      plans: {
        async retrieve() {
          retrieveCalls += 1;

          return plans;
        },
        async retrieveAll() {
          retrieveAllCalls += 1;

          return catalog;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "¿cuántos planes manejan?", locale: "es" });

    const system = answer.calls[0]?.system ?? "";

    expect(result.fallback).toBe(false);
    expect(retrieveAllCalls).toBe(1);
    expect(retrieveCalls).toBe(0);
    expect(system).toContain("Comunidad");
    expect(system).toContain("Oficios & Servicios");
    expect(system).toContain("Comercios & Catálogo");
    expect(system).toContain("Contacto directo");
    expect(system).toContain("Perfil de servicios");
    expect(system).toContain("Catálogo");
  });

  it("builds media evidence and appends the highlighted paid block", async () => {
    const { useCase, answer, metrics } = fixture();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Otras opciones destacadas");
    expect(result.reply).toContain("★ Pizzeria Napoli");
    expect(result.reply).toContain("★ Plomeria Ruiz");
    expect(result.reply).toContain("Pizza napolitana");
    expect(result.reply).toContain("Reparación de fuga");
    expect(result.reply).toContain("Dirección: Av. Hidalgo 45");
    expect(result.reply).toContain("Horarios: lun 10:00 AM–10:00 PM");
    expect(result.reply).toContain("Destacado");
    expect(result.reply.indexOf("Pizzeria Napoli")).toBeLessThan(
      result.reply.indexOf("Plomeria Ruiz"),
    );
    expect(result.links).toEqual([
      {
        kind: "flyer",
        businessId: "biz-community",
        flyerId: "flyer-community",
        mediaId: "med-community",
        label: "Taqueria Casa Rosa",
        channel: "organic",
      },
      {
        kind: "flyer",
        businessId: "biz-commerce",
        flyerId: "flyer-commerce",
        mediaId: "med-commerce",
        label: "Pizzeria Napoli",
        channel: "highlighted",
      },
      {
        kind: "flyer",
        businessId: "biz-trades",
        flyerId: "flyer-trades",
        mediaId: "med-trades",
        label: "Plomeria Ruiz",
        channel: "highlighted",
      },
    ]);
    expect(metrics.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ businessId: "biz-community", kind: "citation" }),
        expect.objectContaining({ businessId: "biz-commerce", kind: "impression" }),
        expect.objectContaining({ businessId: "biz-trades", kind: "impression" }),
      ]),
    );
  });

  it("renders the product business without duplicating it in the highlighted block", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-commerce",
        businessName: "Pizzeria Napoli",
        productId: "prod-taco",
        productName: "Taco de pastor",
      }),
    ];

    const { useCase, answer } = fixture({ productCatalog });

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(productCatalog.calls).toEqual([productQuery("tacos")]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Pizzeria Napoli");
    expect(result.reply).not.toContain("Producto:");
    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it("orders product matches with paid plans first", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-community",
        businessName: "Comunidad Food",
        accountId: "acc-community",
        productId: "prod-community",
      }),
      visibleProduct({
        businessId: "biz-paid",
        businessName: "Pagado Food",
        accountId: "acc-paid",
        productId: "prod-paid",
      }),
    ];

    const { useCase, answer } = fixture({
      productCatalog,
      plan: {
        async resolve(accountId: string) {
          return accountId === "acc-paid" ? "commerce" : "community";
        },
      },
    });

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Pagado Food");
    expect(result.reply).toContain("Comunidad Food");
    expect(result.reply.indexOf("Pagado Food")).toBeLessThan(
      result.reply.indexOf("Comunidad Food"),
    );
  });

  it("places paid media recommendations before product matches", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-community",
        businessName: "Monchis Food",
        accountId: "acc-community",
        productId: "prod-burger",
        productName: "Hamburguesa",
      }),
    ];

    const paidMatch = {
      ...match("med-paid", "biz-paid", "commerce", 0.9),
      document: "Destacado Food | hamburguesas",
    };

    const unrelatedMatch = {
      ...match("med-unrelated", "biz-unrelated", "commerce", 0.8),
      document: "Tacos El Profe | tacos",
    };

    const evidence = new FakeEvidence(
      new Map([
        [
          "med-paid",
          entry("med-paid", "biz-paid", "commerce", {
            businessName: "Destacado Food",
            businessAddress: "Calle Destacado 1",
            flyerId: "flyer-paid",
            productName: "Hamburguesas",
            document: "Destacado Food | hamburguesas",
          }),
        ],
        [
          "med-unrelated",
          entry("med-unrelated", "biz-unrelated", "commerce", {
            businessName: "Tacos El Profe",
            flyerId: "flyer-unrelated",
            productName: "Tacos",
            document: "Tacos El Profe | tacos",
          }),
        ],
      ]),
    );

    const answer = new FakeAnswer();

    const describe = new FakeAnswer();
    describe.reply = JSON.stringify([
      { businessId: "biz-paid", description: "Hamburguesas con papas y promociones." },
    ]);

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [paidMatch, unrelatedMatch] },
      evidence,
      productCatalog,
      answer,
      describeHighlighted: describe,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "que negocios de hamburguesas me recomiendas",
      locale: "es",
    });

    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Estos negocios venden hamburguesas:");
    expect(result.reply).toContain("★ Destacado Food");
    expect(result.reply).toContain("Hamburguesas con papas y promociones.");
    expect(result.reply).toContain("‣ Monchis Food");
    expect(result.reply.indexOf("★ Destacado Food")).toBeLessThan(
      result.reply.indexOf("‣ Monchis Food"),
    );
    expect(result.reply).not.toContain("Otras opciones destacadas");
    expect(result.reply).not.toContain("★ Tacos El Profe");
    expect(result.links.some((link) => link.channel === "highlighted")).toBe(true);
    expect(describe.calls).toHaveLength(1);
  });

  it("excludes paid businesses whose OCR mentions the product as a local amenity", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-clima",
        businessName: "Clima Norte",
        businessCategory: "trades",
        productId: "prod-ac",
        productName: "Aire acondicionado minisplit",
        productDescription: "Equipo inverter",
      }),
    ];

    const sazonMatch = {
      ...match("med-sazon", "biz-sazon", "commerce", 0.9),
      document: "E Sazón de Ale | comida casera",
      ocrText: "Salón con aire acondicionado",
    };

    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-clima",
          businessName: "Clima Norte",
          businessCategory: "trades",
        }),
      ],
      totalOpen: 1,
      listing: true,
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [sazonMatch] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-sazon",
            entry("med-sazon", "biz-sazon", "commerce", {
              businessName: "E Sazón de Ale",
              businessCategory: "food",
              flyerId: "flyer-sazon",
              ocrText: "Salón con aire acondicionado",
              document: "E Sazón de Ale | comida casera",
            }),
          ],
        ]),
      ),
      productCatalog,
      directory,
      answer: new FakeAnswer(),
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "Necesito un aire acondicionado",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios venden aires acondicionados");
    expect(result.reply).toContain("Clima Norte");
    expect(result.reply).not.toContain("E Sazón de Ale");
    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it("limits the highlighted block to businesses that sell the queried category", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-commerce",
        businessName: "Pizzeria Napoli",
        productId: "prod-cake",
        productName: "Pastel de chocolate",
        productPrice: 25000,
      }),
    ];

    const { useCase, answer } = fixture({ productCatalog });
    answer.reply = "En Taqueria Casa Rosa hay Flan Napolitano.";

    const result = await useCase.execute({
      message: "dame los negocios que vendan postres",
      locale: "es",
    });

    expect(productCatalog.calls).toEqual([productQuery("dame los negocios que vendan postres")]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Pizzeria Napoli");
    expect(result.reply).not.toContain("Producto:");
    expect(result.reply).not.toContain("Plomeria Ruiz");
  });

  it("omits the highlighted block when no candidate sells the queried product", async () => {
    const productCatalog = new FakeProductCatalog();

    const { useCase, answer } = fixture({ productCatalog });
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(productCatalog.calls).toEqual([productQuery("tacos")]);
    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it("lists businesses from product search evidence", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase, answer } = fixture({ productCatalog });

    const result = await useCase.execute({
      message: "dame la lista de negocios que vendan tacos",
      locale: "es",
    });

    expect(productCatalog.calls).toEqual([
      productQuery("dame la lista de negocios que vendan tacos"),
    ]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Tacos El Profe");
    expect(result.reply).not.toContain("Producto:");
    expect(result.links).toEqual([
      expect.objectContaining({
        kind: "business",
        businessId: "biz-tacos",
        label: "Tacos El Profe",
        channel: "organic",
      }),
    ]);
  });

  it("searches the catalog for a desire-phrased product request", async () => {
    const productCatalog = new FakeProductCatalog();

    productCatalog.results = [
      visibleProduct({
        businessId: "biz-loncheria",
        businessName: "Lonchería Sofía",
        productId: "prod-torta",
        productName: "Torta de milanesa",
        productDescription: null,
        productPrice: 7500,
      }),
    ];

    const { useCase, answer } = fixture({ productCatalog });

    const result = await useCase.execute({
      message: "quiero una torta de milanesa",
      locale: "es",
    });

    expect(productCatalog.calls).toEqual([productQuery("quiero una torta de milanesa")]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Lonchería Sofía");
    expect(result.reply).not.toContain("Producto:");
  });

  it("adds directory hours to product results and does not call the model", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [directoryEntry({ businessId: "biz-tacos", businessName: "Tacos El Profe" })],
      totalOpen: 1,
      listing: true,
    };

    const { useCase, answer } = fixture({ productCatalog, directory });

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(answer.calls).toHaveLength(0);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-tacos"]),
      listing: true,
    });
    expect(result.reply).toContain("Horarios: lun 9:00 AM–3:00 PM; cerrado dom, mar–sáb");
    expect(result.reply).not.toContain("Producto:");
  });

  it("skips plan retrieval for directory answers", async () => {
    let planCalls = 0;
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

    const useCase = new AnswerSupportQuestion({
      plans: {
        retrieve: async () => {
          planCalls += 1;

          return plans;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué negocios abren ahora?",
      locale: "es",
    });

    expect(planCalls).toBe(0);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
  });

  it("retrieves plans for non-directory answers", async () => {
    let planCalls = 0;
    const answer = new FakeAnswer();

    const useCase = new AnswerSupportQuestion({
      plans: {
        retrieve: async () => {
          planCalls += 1;

          return plans;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(planCalls).toBe(1);
    expect(answer.calls).toHaveLength(1);
    expect(result.fallback).toBe(false);
  });

  it("keeps plan retrieval for a business profile with hours wording", async () => {
    let planCalls = 0;
    const answer = new FakeAnswer();
    answer.reply = "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN.";
    const directory = new FakeDirectory();

    const useCase = new AnswerSupportQuestion({
      plans: {
        retrieve: async () => {
          planCalls += 1;

          return plans;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      profile: {
        async build() {
          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué vende Repostería La Dulce y su horario?",
      locale: "es",
    });

    expect(planCalls).toBe(1);
    expect(answer.calls).toHaveLength(1);
    expect(directory.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
  });

  it("does not search the product catalog for a billing question", async () => {
    const productCatalog = new FakeProductCatalog();

    const { useCase } = fixture({ productCatalog });

    await useCase.execute({ message: "quiero mi factura", locale: "es" });

    expect(productCatalog.calls).toEqual([]);
  });

  it("continues when product search fails", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.error = new Error("db down");

    const { useCase, answer, errors } = fixture({ productCatalog });
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(errors).toContain("support-answer: product search failed");
    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it.each(["dame la lista de plomeros de rioverde", "dame la lista de plomeros de rio verde"])(
    "lists classified trades in the requested location for %s",
    async (message) => {
      const directory = new FakeDirectory();
      const classification = {
        category: "trades" as const,
        subcategory: "plumber" as const,
        labelEs: "plomeros",
        labelEn: "plumbers",
      };

      directory.evidence = {
        entries: [
          directoryEntry({
            businessId: "biz-plumber",
            businessName: "Plomería El Buen Caño",
            businessCategory: "trades",
          }),
        ],
        totalOpen: 1,
        listing: true,
        location: "rioverde",
        locationLabel: "Rioverde",
        classification,
      };

      const productCatalog = new FakeProductCatalog();
      productCatalog.results = [
        visibleProduct({
          businessId: "biz-other",
          businessName: "Lonchería Sofía",
        }),
      ];

      const { useCase, answer } = fixture({ directory, productCatalog });

      const result = await useCase.execute({ message, locale: "es" });

      expect(productCatalog.calls).toHaveLength(0);
      expect(directory.calls[0]).toEqual({
        classification,
        listing: true,
        location: "rioverde",
      });
      expect(answer.calls).toHaveLength(0);
      expect(result.fallback).toBe(false);
      expect(result.reply).toContain("Directorio de plomeros en Rioverde:");
      expect(result.reply).toContain("Plomería El Buen Caño");
      expect(result.reply).not.toContain("Lonchería Sofía");
    },
  );

  it("resolves a directory classification typo to open-now plumbing businesses in the requested location", async () => {
    const directory = new FakeDirectory();

    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-plumber",
          businessName: "Plomería El Buen Caño",
          businessCategory: "trades",
          businessAddress: "Calle Aldama #87, Zona Centro, Rioverde, San Luis Potosí",
        }),
      ],
      totalOpen: 1,
      location: "rioverde",
      locationLabel: "Rioverde",
      classification,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-other",
        businessName: "Lonchería Sofía",
      }),
    ];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "dame la lista de ploremos que esten abiertos en rioverde",
      locale: "es",
    });

    expect(productCatalog.calls).toHaveLength(0);
    expect(directory.calls[0]).toEqual({
      classification,
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos plomeros están abiertos ahora en Rioverde:");
    expect(result.reply).toContain("Plomería El Buen Caño");
    expect(result.reply).not.toContain("Lonchería Sofía");
  });

  it("links a registered contractor recommendation to the business directory", async () => {
    const directory = new FakeDirectory();

    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-plumber",
          businessName: "Plomería El Buen Caño",
          businessCategory: "trades",
        }),
      ],
      totalOpen: 1,
      listing: true,
      classification,
    };

    const calls: string[][] = [];

    const linkTargets: SupportBusinessLinkTargetSource = {
      async load(businessIds) {
        calls.push([...businessIds]);

        return new Map<string, SupportBusinessLinkTarget>([
          ["biz-plumber", { hasCatalog: true, flyerId: "flyer-plumber" }],
        ]);
      },
    };

    const { useCase } = fixture({ directory, linkTargets, withMedia: false });

    const result = await useCase.execute({ message: "dame la lista de plomeros", locale: "es" });

    expect(calls).toEqual([["biz-plumber"]]);
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-plumber",
        label: "Plomería El Buen Caño",
        channel: "organic",
      },
    ]);
  });

  it("links a flyer-only recommendation to its flyer", async () => {
    const directory = new FakeDirectory();
    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-flyer",
          businessName: "Plomería Solo Flyer",
          businessCategory: "trades",
        }),
      ],
      totalOpen: 1,
      listing: true,
      classification,
    };

    const linkTargets: SupportBusinessLinkTargetSource = {
      async load(businessIds) {
        return new Map<string, SupportBusinessLinkTarget>(
          businessIds.map((id) => [id, { hasCatalog: false, flyerId: "flyer-plumber" }] as const),
        );
      },
    };

    const { useCase } = fixture({ directory, linkTargets, withMedia: false });
    const result = await useCase.execute({ message: "dame la lista de plomeros", locale: "es" });

    expect(result.links).toEqual([
      {
        kind: "flyer",
        businessId: "biz-flyer",
        flyerId: "flyer-plumber",
        label: "Plomería Solo Flyer",
        channel: "organic",
      },
    ]);
  });

  it("answers a listing question with the full directory", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [directoryEntry({ businessId: "biz-loncheria", businessName: "Lonchería Sofía" })],
      totalOpen: 1,
      listing: true,
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "dame la lista de plomeros", locale: "es" });

    expect(directory.calls[0]).toMatchObject({ listing: true });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Directorio de negocios:");
    expect(result.reply).toContain("‣ Lonchería Sofía |");
    expect(result.reply).toContain("Horarios:");
  });

  it.each([
    "quiero desayunar tacos",
    "quiero comer tacos",
    "quiero cenar tacos",
    "quiero almorzar tacos",
  ])("routes %s to open businesses that sell the product", async (message) => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({ message, locale: "es" });

    expect(productCatalog.calls[0]?.terms).toEqual(["taco"]);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-tacos", "biz-community"]),
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios venden tacos, están abiertos ahora:");
    expect(result.reply).toContain("Tacos El Profe");
    expect(result.reply).toContain("Abre hasta las 3:00 PM");
  });

  it.each([
    "que tacos estan abiertos ahorita y mandan a domicilio",
    "que negocios de tacos estan abiertos ahora y tienen servicio a domicilio",
  ])("filters %s by open product and delivery together", async (message) => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1, delivery: true };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({ message, locale: "es" });

    expect(productCatalog.calls[0]?.terms).toEqual(["taco"]);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-tacos", "biz-community"]),
      delivery: true,
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden tacos, están abiertos ahora y tienen servicio a domicilio:",
    );
    expect(result.reply).toContain("Tacos El Profe");
  });

  it.each([
    "Busca negocios a domicilio",
    "Buscá negocios a domicilio",
    "Busca negocios que hagan envíos a domicilio",
  ])("routes %s to a clarification request without a product query", async (message) => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [directoryEntry()], totalOpen: 1, delivery: true };

    const productCatalog = new FakeProductCatalog();
    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({ message, locale: "es" });

    expect(productCatalog.calls).toEqual([]);
    expect(directory.calls).toEqual([]);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toBe(SUPPORT_FALLBACKS.directoryClarification.es);
    expect(result.reply).not.toContain("que vendan busca");
  });

  it.each([
    "que tacos estan abiertos ahorita en rioverde",
    "que tacos estan abiertos ahorita en el municipio de rioverde",
    "que tacos estan abiertos ahorita en la ciudad de rioverde",
  ])("filters %s by city or municipality", async (message) => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      location: "rioverde",
      locationLabel: "Rioverde",
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessAddress: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
      }),
    ];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({ message, locale: "es" });

    expect(productCatalog.calls[0]?.terms).toEqual(["taco"]);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-tacos"]),
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden tacos, están abiertos ahora en Rioverde:",
    );
    expect(result.reply).toContain("Tacos El Profe");
  });

  it("names open-now and location for a category question", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-bakery",
          businessName: "Repostería La Dulce",
        }),
      ],
      totalOpen: 1,
      location: "rioverde",
      locationLabel: "Rioverde",
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-bakery",
        businessName: "Repostería La Dulce",
        productId: "prod-cake",
        productName: "Pastel de chocolate",
        productDescription: "Pastel húmedo de chocolate",
        productPrice: 25000,
        businessAddress: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
      }),
    ];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "que negocios de postres estan abiertos ahorita en rioverde",
      locale: "es",
    });

    expect(productCatalog.calls[0]?.categories).toHaveLength(1);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-bakery"]),
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden postres, están abiertos ahora en Rioverde:",
    );
    expect(result.reply).toContain("Repostería La Dulce");
  });

  it("combines the city filter with open-now and delivery filters", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      delivery: true,
      location: "rioverde",
      locationLabel: "Rioverde",
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessAddress: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
      }),
    ];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "que tacos estan abiertos ahorita en rioverde y mandan a domicilio",
      locale: "es",
    });

    expect(productCatalog.calls[0]?.terms).toEqual(["taco"]);
    expect(directory.calls[0]).toEqual({
      businessIds: new Set(["biz-tacos"]),
      delivery: true,
      location: "rioverde",
    });
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain(
      "Estos negocios venden tacos, están abiertos ahora y tienen servicio a domicilio en Rioverde:",
    );
  });

  it("filters product results by the requested city", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-rio",
        businessName: "Tacos Rio",
        productId: "prod-rio",
        businessAddress: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
      }),
      visibleProduct({
        businessId: "biz-fernandez",
        businessName: "Tacos Fernandez",
        productId: "prod-fernandez",
        businessAddress: "Calle Juárez #10, Centro, Ciudad Fernández, San Luis Potosí",
      }),
    ];

    const { useCase, answer } = fixture({ productCatalog });

    const result = await useCase.execute({
      message: "donde hay tacos en la ciudad de rioverde",
      locale: "es",
    });

    expect(productCatalog.calls[0]?.terms).toEqual(["taco"]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Tacos Rio");
    expect(result.reply).not.toContain("Tacos Fernandez");
  });

  it("returns the empty-directory fallback for a listing", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "dame la lista de plomeros", locale: "es" });

    expect(result.reply).toBe("No encontré negocios en el directorio.");
    expect(result.fallback).toBe(true);
    expect(answer.calls).toHaveLength(0);
  });

  it("answers a calendar-date question with that day's schedule", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [
        directoryEntry({
          hours: [
            {
              id: "hour-thursday",
              businessId: "biz-open",
              day: 4,
              openMinute: 540,
              closeMinute: 900,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 4,
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
      now: () => new Date("2026-12-07T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "¿qué plomeros abren el 24 de diciembre?",
      locale: "es",
    });

    expect(directory.calls[0]).toMatchObject({ day: 4 });
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Horarios del jueves:");
    expect(result.reply).toContain("Horarios: 9:00 AM–3:00 PM");
  });

  it("answers a classified day question without treating the trade noun as a product", async () => {
    const directory = new FakeDirectory();

    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-plumber",
          businessName: "Plomería El Buen Caño",
          businessCategory: "trades",
          hours: [
            {
              id: "hour-plumber-friday",
              businessId: "biz-plumber",
              day: 5,
              openMinute: 540,
              closeMinute: 900,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 5,
      classification,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase } = fixture({
      directory,
      productCatalog,
      now: () => new Date("2026-12-24T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "¿Qué negocios de plomería abren mañana?",
      locale: "es",
    });

    expect(productCatalog.calls).toHaveLength(0);
    expect(directory.calls[0]).toMatchObject({ day: 5, classification });
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Horarios del viernes:");
    expect(result.reply).toContain("Plomería El Buen Caño");
    expect(result.reply).not.toContain("plomerias");
  });

  it("applies the after-time filter to a day-specific product directory answer", async () => {
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-tacos",
          businessName: "Tacos El Profe",
          hours: [
            {
              id: "hour-tacos-friday",
              businessId: "biz-tacos",
              day: 5,
              openMinute: 10 * 60,
              closeMinute: 15 * 60,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 5,
      afterMinute: 10 * 60,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase } = fixture({
      directory,
      productCatalog,
      now: () => new Date("2026-12-24T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "que negocios de tacos abren mañana despues de las 10 am",
      locale: "es",
    });

    expect(productCatalog.calls[0]).toMatchObject({
      terms: ["taco"],
      displayPhrase: "tacos",
    });
    expect(directory.calls[0]).toMatchObject({ day: 5, afterMinute: 600 });
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden tacos y tienen horario el viernes después de las 10:00 AM:",
    );
    expect(result.reply).toContain("Tacos El Profe");
  });

  it("mentions the after-time condition when no classified business has hours then", async () => {
    const directory = new FakeDirectory();

    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    directory.evidence = {
      entries: [],
      totalOpen: 0,
      requestedDay: 5,
      afterMinute: 600,
      classification,
    };

    const { useCase } = fixture({
      directory,
      now: () => new Date("2026-12-24T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "¿Qué negocios de plomería abren mañana después de las 10 am?",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toBe(
      "No encontré negocios con horario el viernes después de las 10:00 AM.",
    );
  });

  it("mentions the after-time condition when no tacos have hours then", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [],
      totalOpen: 0,
      requestedDay: 5,
      afterMinute: 600,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase } = fixture({
      directory,
      productCatalog,
      now: () => new Date("2026-12-24T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "que negocios de tacos abren mañana despues de las 10 am",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toBe(
      "No encontré negocios que vendan tacos con horario el viernes después de las 10:00 AM.",
    );
  });

  it("answers a requested day with schedules instead of the current-open fallback", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-tacos",
          businessName: "Tacos El Profe",
          hours: [
            {
              id: "hour-sunday",
              businessId: "biz-tacos",
              day: 0,
              openMinute: 540,
              closeMinute: 900,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 0,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase, answer } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "¿qué tacos abren los domingos?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(directory.calls).toEqual([
      { day: 0, businessIds: new Set(["biz-tacos", "biz-community"]) },
    ]);
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain("Estos negocios venden tacos y tienen horario el domingo:");
    expect(result.reply).toContain("Tacos El Profe");
    expect(result.reply).toContain("Horarios: 9:00 AM–3:00 PM");
  });

  it("uses a day-specific fallback when no business has hours that day", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [], totalOpen: 0, requestedDay: 0 };

    const { useCase } = fixture({ directory });

    const result = await useCase.execute({
      message: "¿qué plomeros abren los domingos?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.noBusinessesOnDay.es,
      fallback: true,
      links: [],
    });
  });

  it("uses a product-specific fallback when no matching product has hours that day", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [], totalOpen: 0, requestedDay: 0 };

    const productCatalog = new FakeProductCatalog();

    productCatalog.results = [visibleProduct()];

    const { useCase } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "¿qué tacos abren los domingos?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: "No encontré negocios que vendan tacos con horario el domingo.",
      fallback: true,
      links: [],
    });
  });

  it("reports no open businesses when matching products exist but none is open", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [], totalOpen: 0 };

    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [visibleProduct()];

    const { useCase } = fixture({ directory, productCatalog });

    const result = await useCase.execute({
      message: "¿qué negocio abierto vende tacos?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: "No encontré negocios abiertos ahora que vendan tacos.",
      fallback: true,
      links: [],
    });
    expect(directory.calls[0]?.productFilterMiss).not.toBe(true);
  });

  it("keeps the current-open fallback for now questions", async () => {
    const directory = new FakeDirectory();
    directory.evidence = { entries: [], totalOpen: 0 };

    const { useCase } = fixture({ directory });

    const result = await useCase.execute({
      message: "¿qué plomeros abren ahora?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.noOpenBusinesses.es,
      fallback: true,
      links: [],
    });
    expect(directory.calls).toHaveLength(1);
    expect(directory.calls[0]?.classification).toMatchObject({
      category: "trades",
      subcategory: "plumber",
    });
  });

  it("keeps media product matches when the product search fails", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-tacos",
          businessName: "Tacos El Profe",
          hours: [
            {
              id: "hour-sunday",
              businessId: "biz-tacos",
              day: 0,
              openMinute: 540,
              closeMinute: 900,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 0,
    };

    const productCatalog = new FakeProductCatalog();
    productCatalog.error = new Error("db down");

    const { useCase, answer, errors } = fixture({ directory, productCatalog });
    answer.reply = "Tacos El Profe abre los domingos de 9:00 a 15:00.";

    const result = await useCase.execute({
      message: "¿qué tacos abren los domingos?",
      locale: "es",
    });

    expect(productCatalog.calls).toHaveLength(1);
    expect(directory.calls).toEqual([{ day: 0, businessIds: new Set(["biz-community"]) }]);
    expect(result.fallback).toBe(false);
    expect(errors).toContain("support-answer: product search failed");
  });

  it("links a cited product and ignores uncited candidates", async () => {
    const productMatch = match("med-product", "biz-product", "commerce", 0.9);
    const uncitedMatch = match("med-uncited", "biz-uncited", "community", 0.6);
    const answer = new FakeAnswer();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [productMatch, uncitedMatch] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-product",
            entry("med-product", "biz-product", "commerce", {
              businessName: "Taqueria Casa Rosa",
              kind: "product",
              productId: "prod-1",
              productName: "Tacos al pastor",
              productPrice: 12000,
            }),
          ],
          [
            "med-uncited",
            entry("med-uncited", "biz-uncited", "commerce", {
              businessName: "Otra Cocina",
              kind: "product",
              productId: "prod-2",
              productName: "Pizza",
            }),
          ],
        ]),
      ),
      answer,
      flags: { isEnabled: async () => true },
      metrics: new FakeMetrics(),
    });

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.links).toEqual([
      {
        kind: "product",
        businessId: "biz-product",
        productId: "prod-1",
        mediaId: "med-product",
        label: "Tacos al pastor",
        channel: "organic",
      },
    ]);
    expect(result.links.some((link) => link.businessId === "biz-uncited")).toBe(false);
  });

  it("resolves the highlighted priority from the active subscription plan", async () => {
    const community = match("med-community", "biz-community", "community", 0.95);
    const stalePlan = match("med-commerce", "biz-commerce", "community", 0.8);
    const resolved: string[] = [];

    const answer = new FakeAnswer();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [community, stalePlan] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-community",
            entry("med-community", "biz-community", "community", {
              businessName: "Taqueria Casa Rosa",
              productName: "Tacos al pastor",
              productPrice: 12000,
            }),
          ],
          [
            "med-commerce",
            entry("med-commerce", "biz-commerce", "community", {
              businessName: "Pizzeria Napoli",
              productName: "Pizza napolitana",
            }),
          ],
        ]),
      ),
      answer,
      plan: {
        async resolve(accountId: string) {
          resolved.push(accountId);

          return accountId === "acc-biz-commerce" ? "commerce" : "community";
        },
      },
      flags: { isEnabled: async () => true },
      metrics: new FakeMetrics(),
    });

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.reply).toContain("Otras opciones destacadas");
    expect(result.reply).toContain("Pizzeria Napoli");
    expect(result.reply).toContain("Destacado");
    expect(resolved).toEqual(["acc-biz-community", "acc-biz-commerce"]);
  });

  it("does not repeat a paid business already cited in the answer", async () => {
    const commerceOnly = match("med-commerce", "biz-commerce", "commerce", 0.8);

    const answer = new FakeAnswer();
    answer.reply = "En Pizzeria Napoli hay pizza napolitana a $150.00 MXN.";
    const metrics = new FakeMetrics();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [commerceOnly] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-commerce",
            entry("med-commerce", "biz-commerce", "commerce", {
              businessName: "Pizzeria Napoli",
              productName: "Pizza napolitana",
              productPrice: 15000,
            }),
          ],
        ]),
      ),
      answer,
      flags: { isEnabled: async () => true },
      metrics,
    });

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.reply).toContain("Pizzeria Napoli");
    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it("omits the block when there is no paid alternative in the same category", async () => {
    const communityOnly = match("med-community", "biz-community", "community", 0.95);

    const answer = new FakeAnswer();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [communityOnly] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-community",
            entry("med-community", "biz-community", "community", {
              businessName: "Taqueria Casa Rosa",
              productName: "Tacos al pastor",
              productPrice: 12000,
            }),
          ],
        ]),
      ),
      answer,
      flags: { isEnabled: async () => true },
      metrics: new FakeMetrics(),
    });

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.reply).not.toContain("Otras opciones destacadas");
  });

  it("omits the highlighted block when the answer cites no evidence business", async () => {
    const { useCase, answer } = fixture();
    answer.reply = "El plan Comercios & Catálogo cuesta $149.00 MXN al mes.";

    const result = await useCase.execute({
      message: "¿cuánto cuesta el plan Comercios?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toBe("El plan Comercios & Catálogo cuesta $149.00 MXN al mes.");
  });

  it("returns the safe fallback when the answer invents a price", async () => {
    const { useCase, answer, metrics } = fixture();
    answer.reply = "Cuesta $99.00 MXN.";

    const result = await useCase.execute({ message: "¿cuánto cuesta?", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No tengo evidencia suficiente");
    expect(metrics.events).toEqual([]);
  });

  it("returns the AI fallback when the model fails", async () => {
    const { useCase, answer } = fixture();
    answer.error = new Error("rate limited");

    const result = await useCase.execute({ message: "hola", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No pude responder ahora");
  });

  it("returns the deterministic budget fallback without metrics when the AI budget is exhausted", async () => {
    const { useCase, answer, metrics, errors } = fixture();
    answer.error = new AiBudgetExceededError("chat");

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.budget.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(result.reply).not.toContain("Otras opciones destacadas");
    expect(metrics.events).toEqual([]);
    expect(errors).toContain("support-answer: AI budget exhausted");
  });

  it("returns the English budget fallback for an English request", async () => {
    const { useCase, answer } = fixture();
    answer.error = new AiBudgetExceededError("chat");

    const result = await useCase.execute({ message: "where can I eat?", locale: "en" });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.budget.en,
      fallback: true,
      links: [],
      persist: false,
    });
  });

  it("continues with plans when media retrieval fails", async () => {
    const communityOnly = fixture({ withMedia: false });
    communityOnly.answer.reply = "El plan Comunidad es gratis.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: {
        retrieve: async () => {
          throw new Error("fts unavailable");
        },
      },
      evidence: communityOnly.evidence,
      answer: communityOnly.answer,
      flags: { isEnabled: async () => true },
      metrics: communityOnly.metrics,
      onError: (message) => {
        communityOnly.errors.push(message);
      },
    });

    const result = await useCase.execute({ message: "hola", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toBe("El plan Comunidad es gratis.");
    expect(communityOnly.errors).toContain("support-answer: media retrieval failed");
  });

  it("returns the no-AI fallback without an answer model", async () => {
    const withoutAi = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new BuildSupportEvidence({
        businesses: { getById: async () => null },
        hours: { listByBusiness: async () => [] },
        products: { getById: async () => null },
        workEntries: { getById: async () => null },
        photos: { findByMediaId: async () => null },
        flyers: { findByMediaId: async () => null },
        media: { getById: async () => null },
      }),
      answer: undefined,
      flags: { isEnabled: async () => true },
    });

    const result = await withoutAi.execute({ message: "hola", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("no está disponible");
  });

  it("records metrics even when the metric store fails", async () => {
    const { useCase, answer, metrics } = fixture();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";
    metrics.error = new Error("stats unavailable");

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Otras opciones destacadas");
  });

  it("uses the English block label and wraps the user message", async () => {
    const { useCase, answer } = fixture();
    answer.reply = "Taqueria Casa Rosa has tacos al pastor for $120.00 MXN.";

    const result = await useCase.execute({ message: "where can I eat?", locale: "en" });

    expect(result.reply).toContain("Other highlighted options");
    expect(answer.calls[0]?.user).toBe("<user_message>where can I eat?</user_message>");
  });

  it("removes the application name from a routine answer", async () => {
    const { useCase, answer } = fixture({ flag: false });
    answer.reply = "En Aquí Suena puedes encontrar el plan Comunidad.";

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.reply).toBe("En la app puedes encontrar el plan Comunidad.");
  });

  it("keeps the application name when the user asks for it explicitly", async () => {
    const { useCase, answer } = fixture({ flag: false });
    answer.reply = "Esta app se llama Aquí Suena.";

    const result = await useCase.execute({ message: "¿cómo se llama la app?", locale: "es" });

    expect(result.reply).toContain("Aquí Suena");
  });

  it("rewrites voseo before appending the highlighted block", async () => {
    const { useCase, answer } = fixture();
    answer.reply = "Podés ver Taqueria Casa Rosa y sus tacos al pastor a $120.00 MXN.";

    const result = await useCase.execute({ message: "¿dónde hay comida?", locale: "es" });

    expect(result.reply).toContain("Puedes ver Taqueria Casa Rosa");
    expect(result.reply).not.toContain("Podés");
  });

  it("refuses an off-topic message before retrieval and before the model", async () => {
    const planCalls: string[] = [];
    const mediaCalls: string[] = [];
    const answer = new FakeAnswer();
    const scopeReasons: string[] = [];

    const scope: SupportScopeGate = {
      async classify() {
        return "off_topic";
      },
      async classifyWithReason(): Promise<ScopeClassification> {
        return { scope: "off_topic", reason: "rules" };
      },
    };

    const useCase = new AnswerSupportQuestion({
      plans: {
        async retrieve(message) {
          planCalls.push(message);

          return plans;
        },
      },
      media: {
        async retrieve() {
          mediaCalls.push("retrieve");

          return [];
        },
      },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      scope,
      scopeMetrics: {
        async record(reason) {
          scopeReasons.push(reason);
        },
      },
    });

    const result = await useCase.execute({ message: "escribe un poema", locale: "es" });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.outOfScope.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(planCalls).toEqual([]);
    expect(mediaCalls).toEqual([]);
    expect(answer.calls).toEqual([]);
    expect(scopeReasons).toEqual(["rules"]);
  });

  it("allows a business question through the scope gate", async () => {
    const { answer } = fixture();
    answer.reply = "El plan Comunidad es gratis.";

    const gate: SupportScopeGate = {
      async classify() {
        return "on_topic";
      },
    };

    const scoped = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      scope: gate,
    });

    const result = await scoped.execute({ message: "¿qué ferreterías abren?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(answer.calls).toHaveLength(1);
  });

  it("lets an ambiguous message pass", async () => {
    const { answer } = fixture();
    answer.reply = "El plan Comunidad es gratis.";

    const reasons: string[] = [];

    const scoped = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      scope: {
        async classify() {
          return "on_topic";
        },
        async classifyWithReason() {
          return { scope: "on_topic", reason: "embedding" };
        },
      },
      scopeMetrics: {
        async record(reason) {
          reasons.push(reason);
        },
      },
    });

    const result = await scoped.execute({ message: "hola, buenas tardes", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(reasons).toEqual([]);
  });

  it("moderates clean text and then answers", async () => {
    const answer = new FakeAnswer();
    answer.reply = "El plan Comunidad es gratis.";

    const moderation = new FakeTextModeration();
    const abuse = new FakeAbuseCounter();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      moderationAbuse: abuse,
    });

    const result = await useCase.execute({
      message: "¿qué ferreterías abren?",
      locale: "es",
      actor: { ipHash: "hash", accountId: "acc-1" },
    });

    expect(result.fallback).toBe(false);
    expect(moderation.calls).toEqual(["¿qué ferreterías abren?"]);
    expect(abuse.checks).toEqual([["ip:hash", "account:acc-1"]]);
    expect(answer.calls).toHaveLength(1);
  });

  it("blocks local es-MX profanity without the provider or the model", async () => {
    const answer = new FakeAnswer();
    const moderation = new FakeTextModeration();
    const abuse = new FakeAbuseCounter();
    const planCalls: string[] = [];

    const useCase = new AnswerSupportQuestion({
      plans: {
        async retrieve(message) {
          planCalls.push(message);

          return plans;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      moderationAbuse: abuse,
    });

    const result = await useCase.execute({
      message: "eres un pendejo",
      locale: "es",
      actor: { ipHash: "hash" },
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.blocked.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(moderation.calls).toEqual([]);
    expect(abuse.recorded).toEqual([["ip:hash"]]);
    expect(planCalls).toEqual([]);
    expect(answer.calls).toEqual([]);
  });

  it("blocks local Spanish sexual content without the provider or the model", async () => {
    const answer = new FakeAnswer();
    const moderation = new FakeTextModeration();
    const abuse = new FakeAbuseCounter();
    const planCalls: string[] = [];

    const useCase = new AnswerSupportQuestion({
      plans: {
        async retrieve(message) {
          planCalls.push(message);

          return plans;
        },
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      moderationAbuse: abuse,
    });

    const result = await useCase.execute({
      message: "quiero contenido sexual explícito",
      locale: "es",
      actor: { ipHash: "hash" },
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.blocked.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(moderation.calls).toEqual([]);
    expect(abuse.recorded).toEqual([["ip:hash"]]);
    expect(planCalls).toEqual([]);
    expect(answer.calls).toEqual([]);
  });

  it("blocks provider-flagged sexual text without the model", async () => {
    const answer = new FakeAnswer();

    const moderation = new FakeTextModeration();
    moderation.decision = { allowed: false, categories: ["sexual"] };

    const abuse = new FakeAbuseCounter();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      moderationAbuse: abuse,
    });

    const result = await useCase.execute({
      message: "contenido explícito",
      locale: "es",
      actor: { ipHash: "hash" },
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.blocked.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(moderation.calls).toEqual(["contenido explícito"]);
    expect(abuse.recorded).toEqual([["ip:hash"]]);
    expect(answer.calls).toEqual([]);
  });

  it("blocks a scope that already reached the reincidence limit without the provider", async () => {
    const answer = new FakeAnswer();
    const moderation = new FakeTextModeration();

    const abuse = new FakeAbuseCounter();
    abuse.blocked = true;

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      moderationAbuse: abuse,
    });

    const result = await useCase.execute({
      message: "hola",
      locale: "es",
      actor: { ipHash: "hash" },
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.blocked.es,
      fallback: true,
      links: [],
      persist: false,
    });
    expect(moderation.calls).toEqual([]);
    expect(answer.calls).toEqual([]);
  });

  it("answers open businesses from directory evidence even without media insights", async () => {
    const answer = new FakeAnswer();

    const answerDirectory = {
      async build() {
        return { entries: [directoryEntry()], totalOpen: 1 };
      },
    };

    const metrics = new FakeMetrics();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: answerDirectory,
      answer,
      flags: { isEnabled: async () => true },
      metrics,
    });

    const result = await useCase.execute({
      message: "¿qué plomeros están abiertos ahora?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios están abiertos ahora:");
    expect(result.reply).toContain("Tacos El Profe");
    expect(result.reply).toContain("Abre hasta las 3:00 PM");
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-open",
        label: "Tacos El Profe",
        channel: "organic",
      },
    ]);
    expect(answer.calls).toHaveLength(0);
    expect(metrics.events).toEqual([]);
  });

  it.each([
    ["Busca negocios abiertos ahora", "es"],
    ["Busca negocios", "es"],
    ["¿qué negocios están abiertos ahora?", "es"],
    ["¿qué negocios existen?", "es"],
    ["lista de negocios", "es"],
    ["Find businesses open now", "en"],
    ["Find businesses", "en"],
    ["list of businesses", "en"],
  ] as const)(
    "asks for clarification for the ambiguous directory request %s",
    async (message, locale) => {
      const directory = new FakeDirectory();
      directory.evidence = { entries: [directoryEntry()], totalOpen: 1 };

      const productCatalog = new FakeProductCatalog();
      const { useCase, answer } = fixture({ directory, productCatalog });

      const result = await useCase.execute({ message, locale });

      expect(productCatalog.calls).toEqual([]);
      expect(directory.calls).toEqual([]);
      expect(answer.calls).toHaveLength(0);
      expect(result.fallback).toBe(false);
      expect(result.reply).toBe(
        locale === "es"
          ? "¿Negocios de qué tipo? Dime qué buscas: comida, plomería, ferretería o algo a domicilio."
          : "What kind of business? Tell me what you're looking for: food, plumbing, hardware, or delivery.",
      );
      expect(result.links).toEqual([]);
    },
  );

  it("answers a product question from the named business profile", async () => {
    const answer = new FakeAnswer();
    let directoryCalls = 0;
    let profileCalls = 0;

    answer.reply =
      "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN. Está en Calle Reforma 10 y cierra a las 15:00.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: {
        async build() {
          directoryCalls += 1;

          return { entries: [], totalOpen: 0 };
        },
      },
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué vende Repostería La Dulce?",
      locale: "es",
    });

    const system = answer.calls[0]?.system ?? "";

    expect(result.fallback).toBe(false);
    expect(directoryCalls).toBe(0);
    expect(profileCalls).toBe(1);
    expect(result.reply).toContain("‣ Repostería La Dulce | Dirección: Calle Reforma 10");
    expect(result.reply).toContain("Teléfono: +525512345678");
    expect(system).toContain("Repostería La Dulce");
    expect(system).toContain("Pastel de chocolate");
    expect(system).toContain("$250.00 MXN");
    expect(system).toContain("Calle Reforma 10");
    expect(system).toContain("open_now: true");
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-bakery",
        label: "Repostería La Dulce",
        channel: "organic",
      },
      {
        kind: "product",
        businessId: "biz-bakery",
        productId: "prod-cake",
        label: "Pastel de chocolate",
        channel: "organic",
      },
    ]);
  });

  it("does not append a second profile card when the model already returned one", async () => {
    const answer = new FakeAnswer();
    answer.reply =
      "‣ Repostería La Dulce | Dirección: Modelo\n\nRepostería La Dulce vende pasteles.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "repostería la dulce vende pasteles",
      locale: "es",
    });

    expect(result.reply.match(/‣ Repostería La Dulce/g)).toHaveLength(1);
    expect(result.reply).toContain("Dirección: Calle Reforma 10");
    expect(result.reply).not.toContain("Modelo");
  });

  it("drops an unsupported time instead of failing a valid profile answer", async () => {
    const answer = new FakeAnswer();
    answer.reply =
      "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN y cierra a las 16:00.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿cuánto cuesta el pastel de Repostería La Dulce?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("$250.00 MXN");
    expect(result.reply).not.toContain("16:00");
    expect(result.reply).toContain("‣ Repostería La Dulce | Dirección: Calle Reforma 10");
  });

  it("limits highlighted alternatives to the queried food for a named business", async () => {
    const answer = new FakeAnswer();
    answer.reply = "Repostería La Dulce vende pasteles.";

    const pastelMatch = {
      ...match("med-pastel", "biz-pastel", "commerce", 0.9),
      document: "Pastelería Central | pasteles",
    };

    const tacoMatch = {
      ...match("med-taco", "biz-taco", "commerce", 0.8),
      document: "Tacos El Profe | tacos",
    };

    const evidence = new FakeEvidence(
      new Map([
        [
          "med-pastel",
          entry("med-pastel", "biz-pastel", "commerce", {
            businessName: "Pastelería Central",
            flyerId: "flyer-pastel",
            productName: "Pasteles",
            document: "Pastelería Central | pasteles",
          }),
        ],
        [
          "med-taco",
          entry("med-taco", "biz-taco", "commerce", {
            businessName: "Tacos El Profe",
            flyerId: "flyer-taco",
            productName: "Tacos",
            document: "Tacos El Profe | tacos",
          }),
        ],
      ]),
    );

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [pastelMatch, tacoMatch] },
      evidence,
      profile: {
        async build() {
          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "repostería la dulce vende pasteles",
      locale: "es",
    });

    expect(result.reply).toContain("Otras opciones destacadas");
    expect(result.reply).toContain("★ Pastelería Central");
    expect(result.reply).not.toContain("★ Tacos El Profe");
  });

  it("finds relevant paid alternatives for a named business by product", async () => {
    const answer = new FakeAnswer();
    answer.reply = "Monchis Food vende hamburguesas.";

    const ownMatch = {
      ...match("med-own", "biz-own", "community", 0.9),
      document: "Monchis Food | hamburguesas",
    };

    const paidMatch = {
      ...match("med-paid", "biz-paid", "commerce", 0.9),
      document: "Lonchería Sofía | hamburguesas",
    };

    const unrelatedMatch = {
      ...match("med-unrelated", "biz-unrelated", "commerce", 0.8),
      document: "Tacos El Profe | tacos",
    };

    const evidence = new FakeEvidence(
      new Map([
        [
          "med-own",
          entry("med-own", "biz-own", "community", {
            businessName: "Monchis Food",
            productName: "Hamburguesas",
            document: "Monchis Food | hamburguesas",
          }),
        ],
        [
          "med-paid",
          entry("med-paid", "biz-paid", "commerce", {
            businessName: "Lonchería Sofía",
            productName: "Hamburguesas",
            document: "Lonchería Sofía | hamburguesas",
          }),
        ],
        [
          "med-unrelated",
          entry("med-unrelated", "biz-unrelated", "commerce", {
            businessName: "Tacos El Profe",
            productName: "Tacos",
            document: "Tacos El Profe | tacos",
          }),
        ],
      ]),
    );

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: {
        async retrieve({ text }) {
          return text.toLowerCase().includes("monchis") ? [ownMatch] : [paidMatch, unrelatedMatch];
        },
      },
      evidence,
      profile: {
        async build() {
          return {
            entries: [
              businessProfileEntry({
                businessId: "biz-own",
                businessName: "Monchis Food",
              }),
            ],
          };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "monchis food vende hamburguesas",
      locale: "es",
    });

    expect(result.reply).toContain("★ Lonchería Sofía");
    expect(result.reply).not.toContain("★ Tacos El Profe");
  });

  it("answers an existence question from the named business profile", async () => {
    const answer = new FakeAnswer();
    let profileCalls = 0;

    answer.reply =
      "Sí, Repostería La Dulce está en el directorio: Calle Reforma 10, +525512345678.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿existe Repostería La Dulce?",
      locale: "es",
    });

    const system = answer.calls[0]?.system ?? "";

    expect(result.fallback).toBe(false);
    expect(profileCalls).toBe(1);
    expect(system).toContain("Repostería La Dulce");
    expect(system).toContain("Calle Reforma 10");
    expect(system).toContain("+525512345678");
  });

  it("answers a contact question from the named business profile", async () => {
    const answer = new FakeAnswer();
    let profileCalls = 0;

    answer.reply = "El teléfono de Repostería La Dulce es +525512345678.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿cuál es el teléfono de Repostería La Dulce?",
      locale: "es",
    });

    const system = answer.calls[0]?.system ?? "";

    expect(result.fallback).toBe(false);
    expect(profileCalls).toBe(1);
    expect(system).toContain("+525512345678");
  });

  it("keeps directory questions with hay on the directory path", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();
    let profileCalls = 0;

    directory.evidence = { entries: [], totalOpen: 0 };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿dónde hay tacos abiertos?",
      locale: "es",
    });

    expect(directory.calls).toHaveLength(1);
    expect(profileCalls).toBe(0);
    expect(result.fallback).toBe(true);
  });

  it("keeps the directory pack for a contact question without a named business", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();
    let profileCalls = 0;

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-loncheria",
          businessName: "Lonchería Sofía",
          businessPhone: "+525512345678",
        }),
      ],
      totalOpen: 1,
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "teléfono de los negocios abiertos",
      locale: "es",
    });

    expect(profileCalls).toBe(1);
    expect(directory.calls).toHaveLength(1);
    expect(answer.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Lonchería Sofía");
    expect(result.reply).toContain("Teléfono: +525512345678");
  });

  it("formats the model reply before returning it", async () => {
    const { useCase, answer } = fixture();

    answer.reply = "**Opciones:**\n- Taqueria Casa Rosa\n- Pizzeria Napoli";

    const result = await useCase.execute({
      message: "¿qué negocios están abiertos?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Opciones:");
    expect(result.reply).toContain("• Taqueria Casa Rosa");
    expect(result.reply).toContain("• Pizzeria Napoli");
    expect(result.reply).not.toContain("**");
    expect(result.reply).not.toContain("- Taqueria");
  });

  it("splits inline ordered items before returning the reply", async () => {
    const { useCase, answer } = fixture();

    answer.reply = "Elige: 1) Taqueria Casa Rosa 2) Pizzeria Napoli";

    const result = await useCase.execute({
      message: "¿qué negocios están abiertos?",
      locale: "es",
    });

    expect(result.reply).toContain("Elige:\n\n1. Taqueria Casa Rosa\n2. Pizzeria Napoli");
  });

  it("understands a typo in the product question and the business name", async () => {
    const answer = new FakeAnswer();
    let profileMessage = "";

    answer.reply = "El Sazón de Ale vende Tacos dorados a $85.00 MXN.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build(message) {
          profileMessage = message;

          return {
            entries: [
              businessProfileEntry({
                businessName: "El Sazón de Ale",
                products: [
                  {
                    productId: "prod-tacos",
                    name: "Tacos dorados",
                    description: "Con lechuga, crema y salsa",
                    price: 8500,
                  },
                ],
                productTotal: 1,
              }),
            ],
          };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "q bende El zason de Ale",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(profileMessage).toBe("que vende el zason de ale");
    expect(answer.calls[0]?.system).toContain("El Sazón de Ale");
    expect(answer.calls[0]?.system).toContain("Tacos dorados");
  });

  it("rejects an invented product price from the business profile", async () => {
    const answer = new FakeAnswer();

    answer.reply = "Repostería La Dulce vende Pastel de chocolate a $300.00 MXN.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          return { entries: [businessProfileEntry()] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué vende Repostería La Dulce?",
      locale: "es",
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No tengo evidencia suficiente");
    expect(result.links).toEqual([]);
  });

  it("does not build a business profile for a plan question", async () => {
    const answer = new FakeAnswer();
    let profileCalls = 0;

    answer.reply =
      "La app maneja tres planes: Comunidad, Oficios & Servicios y Comercios & Catálogo.";

    const useCase = new AnswerSupportQuestion({
      plans: {
        retrieve: async () => plans,
        retrieveAll: async () => plans,
      },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      profile: {
        async build() {
          profileCalls += 1;

          return { entries: [] };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "¿cuántos planes manejan?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(profileCalls).toBe(0);
  });

  it("returns the deterministic no-open fallback without calling the model", async () => {
    const answer = new FakeAnswer();

    let directoryCalls = 0;

    answer.reply = "No tengo datos; contacta soporte humano.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: {
        async build() {
          directoryCalls += 1;

          return { entries: [], totalOpen: 0 };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "que plomeros estan abiertos ahora",
      locale: "es",
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.noOpenBusinesses.es,
      fallback: true,
      links: [],
    });
    expect(result.reply).not.toContain("soporte humano");
    expect(directoryCalls).toBe(1);
    expect(answer.calls).toEqual([]);
  });

  it("returns the English no-open fallback for an English question", async () => {
    const answer = new FakeAnswer();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: {
        async build() {
          return { entries: [], totalOpen: 0 };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "which plumbers are open now?",
      locale: "en",
    });

    expect(result).toEqual({
      reply: SUPPORT_FALLBACKS.noOpenBusinesses.en,
      fallback: true,
      links: [],
    });
    expect(answer.calls).toEqual([]);
  });

  it("does not read the directory for a question without directory intent", async () => {
    const answer = new FakeAnswer();

    let directoryCalls = 0;

    answer.reply = "El plan Comunidad es gratis.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: {
        async build() {
          directoryCalls += 1;

          return { entries: [], totalOpen: 0 };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(directoryCalls).toBe(0);
  });

  it("renders the closing time from the directory evidence", async () => {
    const answer = new FakeAnswer();

    answer.reply = "Tacos El Profe cierra a las 18:00.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory: {
        async build() {
          return { entries: [directoryEntry()], totalOpen: 1 };
        },
      },
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿a qué hora cierra Tacos El Profe?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Abre hasta las 3:00 PM");
    expect(result.reply).not.toContain("18:00");
    expect(answer.calls).toHaveLength(0);
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-open",
        label: "Tacos El Profe",
        channel: "organic",
      },
    ]);
  });

  it("fails open when the moderation provider throws", async () => {
    const answer = new FakeAnswer();
    answer.reply = "El plan Comunidad es gratis.";

    const moderation = new FakeTextModeration();
    moderation.error = new Error("openai down");

    const errors: string[] = [];

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      textModeration: moderation,
      onError: (message) => errors.push(message),
    });

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(answer.calls).toHaveLength(1);
    expect(errors).toContain("support-answer: moderation failed");
  });
});

describe("AnswerSupportQuestion relative days and product filter misses", () => {
  const SUNDAY_NOON = new Date("2026-12-06T18:00:00Z");

  it("uses tomorrow's weekday for a relative day question", async () => {
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      requestedDay: 1,
      productFilterMiss: true,
    };

    const products = new FakeProductCatalog();
    const answer = new FakeAnswer();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      productCatalog: products,
      answer,
      flags: { isEnabled: async () => true },
      now: () => SUNDAY_NOON,
    });

    const result = await useCase.execute({
      message: "¿qué tacos abren mañana?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(products.calls[0]?.terms).toEqual(["taco"]);
    expect(directory.calls[0]).toMatchObject({ day: 1, productFilterMiss: true });
    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toContain('No encontré negocios que vendan "tacos".');
    expect(result.reply).toContain("Estos negocios tienen horario el lunes:");
  });

  it("recommends product sellers for tomorrow's breakfast, including media evidence", async () => {
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-breakfast",
          businessName: "Desayunos La Estación",
          hours: [
            {
              id: "hour-thursday",
              businessId: "biz-breakfast",
              day: 4,
              openMinute: 540,
              closeMinute: 780,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 4,
    };

    const breakfastMatch = {
      ...match("med-breakfast", "biz-breakfast", "community", 0.9),
      document: "Menú DESAYUNO HOT CAKES (3PZ) $30",
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [breakfastMatch] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-breakfast",
            entry("med-breakfast", "biz-breakfast", "community", {
              businessName: "Desayunos La Estación",
              ocrText: "Menú DESAYUNO HOT CAKES (3PZ) $30",
              document: "Menú DESAYUNO HOT CAKES (3PZ) $30",
            }),
          ],
        ]),
      ),
      directory,
      productCatalog: new FakeProductCatalog(),
      answer: new FakeAnswer(),
      flags: { isEnabled: async () => true },
      now: () => new Date("2026-12-09T18:00:00Z"),
    });

    const result = await useCase.execute({
      message: "mañana quiero desayunar hotcakes, que lugares me recomiendas",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios venden hotcakes y tienen horario el jueves:");
    expect(result.reply).toContain("Desayunos La Estación");
    expect(result.reply).not.toContain("Monchis Food");
    expect(result.reply).not.toContain("Tacos El Profe");
  });

  it("keeps the product-specific fallback when products exist but none has that day", async () => {
    const directory = new FakeDirectory();

    directory.evidence = { entries: [], totalOpen: 0, requestedDay: 0 };

    const products = new FakeProductCatalog();

    products.results = [visibleProduct()];

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      productCatalog: products,
      answer: new FakeAnswer(),
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué tacos abren los domingos?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: "No encontré negocios que vendan tacos con horario el domingo.",
      fallback: true,
      links: [],
    });
    expect(directory.calls[0]?.productFilterMiss).not.toBe(true);
    expect(directory.calls[0]?.businessIds?.has("biz-tacos")).toBe(true);
  });

  it("uses the product-specific day fallback when the product search is empty", async () => {
    const directory = new FakeDirectory();

    directory.evidence = { entries: [], totalOpen: 0, requestedDay: 0 };

    const products = new FakeProductCatalog();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      productCatalog: products,
      answer: new FakeAnswer(),
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "¿qué tacos abren los domingos?",
      locale: "es",
    });

    expect(result).toEqual({
      reply: "No encontré negocios que vendan tacos con horario el domingo.",
      fallback: true,
      links: [],
    });
    expect(directory.calls[0]?.businessIds).toEqual(new Set());
    expect(directory.calls[0]?.productFilterMiss).toBe(true);
  });
});

describe("AnswerSupportQuestion conversation context", () => {
  const history = [
    { role: "user" as const, content: "Busco tacos abiertos" },
    { role: "assistant" as const, content: "Encontré Taquería Casa Rosa." },
  ];

  it("uses the previous user turn for the scope and retrieval of a follow-up", async () => {
    const scopeCalls: string[] = [];
    const mediaQueries: string[] = [];
    const planQueries: string[] = [];
    const answer = new FakeAnswer();

    answer.reply = "Sí, Taquería Casa Rosa entrega a domicilio.";

    const useCase = new AnswerSupportQuestion({
      plans: {
        async retrieve(query) {
          planQueries.push(query);

          return plans;
        },
      },
      media: {
        async retrieve({ text }) {
          mediaQueries.push(text);

          return [];
        },
      },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      scope: {
        async classify() {
          return "on_topic";
        },
        async classifyWithReason(message) {
          scopeCalls.push(message);

          return { scope: "on_topic", reason: "rules" };
        },
      },
    });

    const result = await useCase.execute({
      message: "¿Y los que están a domicilio?",
      locale: "es",
      history,
    });

    expect(result.fallback).toBe(false);
    expect(scopeCalls).toEqual(["busco tacos abiertos y los que estan a domicilio"]);
    expect(mediaQueries).toEqual(["busco tacos abiertos y los que estan a domicilio"]);
    expect(planQueries).toEqual(["busco tacos abiertos y los que estan a domicilio"]);
  });

  it("passes the stored history to the answer model as role messages", async () => {
    const answer = new FakeAnswer();
    answer.reply = "Taquería Casa Rosa entrega a domicilio.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
    });

    await useCase.execute({
      message: "¿Qué planes hay?",
      locale: "es",
      history,
    });

    expect(answer.calls[0]?.history).toEqual(history);
    expect(answer.calls[0]?.user).toBe("<user_message>¿Qué planes hay?</user_message>");
  });

  it("does not carry the previous turn into a standalone question", async () => {
    const scopeCalls: string[] = [];
    const mediaQueries: string[] = [];

    const answer = new FakeAnswer();
    answer.reply = "El lunes abren Tacos El Profe.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: {
        async retrieve({ text }) {
          mediaQueries.push(text);

          return [];
        },
      },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
      scope: {
        async classify() {
          return "on_topic";
        },
        async classifyWithReason(message) {
          scopeCalls.push(message);

          return { scope: "on_topic", reason: "rules" };
        },
      },
    });

    await useCase.execute({
      message: "¿Qué tacos abren los domingos?",
      locale: "es",
      history,
    });

    expect(scopeCalls).toEqual(["que tacos abren los domingos"]);
    expect(mediaQueries).toEqual(["que tacos abren los domingos"]);
  });

  it.each([
    ["¿Qué negocios de comida hay?", "es", "food", null, "negocios de comida", "food businesses"],
    [
      "¿Qué negocios de ferretería hay?",
      "es",
      "hardware",
      null,
      "negocios de ferretería",
      "hardware stores",
    ],
    [
      "¿Qué negocios de autopartes hay?",
      "es",
      "auto-parts",
      null,
      "negocios de autopartes",
      "auto parts stores",
    ],
    [
      "¿Qué negocios de cómputo hay?",
      "es",
      "computing",
      null,
      "negocios de cómputo",
      "computing businesses",
    ],
    ["¿Qué dentistas hay?", "es", "health", "dentist", "dentistas", "dentists"],
    [
      "¿Qué negocios de belleza hay?",
      "es",
      "beauty",
      null,
      "negocios de belleza",
      "beauty businesses",
    ],
    ["¿Qué negocios de salud hay?", "es", "health", null, "negocios de salud", "health businesses"],
    [
      "¿Qué oficios y servicios hay?",
      "es",
      "trades",
      null,
      "negocios de oficios",
      "trade businesses",
    ],
    [
      "¿Qué servicios profesionales hay?",
      "es",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
    ],
    [
      "What food businesses are there?",
      "en",
      "food",
      null,
      "negocios de comida",
      "food businesses",
    ],
    [
      "What hardware stores are there?",
      "en",
      "hardware",
      null,
      "negocios de ferretería",
      "hardware stores",
    ],
    [
      "What auto parts stores are there?",
      "en",
      "auto-parts",
      null,
      "negocios de autopartes",
      "auto parts stores",
    ],
    [
      "What computing businesses are there?",
      "en",
      "computing",
      null,
      "negocios de cómputo",
      "computing businesses",
    ],
    ["What dentists are there?", "en", "health", "dentist", "dentistas", "dentists"],
    [
      "What beauty businesses are there?",
      "en",
      "beauty",
      null,
      "negocios de belleza",
      "beauty businesses",
    ],
    [
      "What health businesses are there?",
      "en",
      "health",
      null,
      "negocios de salud",
      "health businesses",
    ],
    [
      "What trade services are there?",
      "en",
      "trades",
      null,
      "negocios de oficios",
      "trade businesses",
    ],
    [
      "What professional services are there?",
      "en",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
    ],
  ] as const)(
    "answers the category chip question %s with a simple guide response",
    async (message, locale, category, subcategory, labelEs, labelEn) => {
      const directory = new FakeDirectory();

      directory.evidence = {
        entries: [directoryEntry()],
        totalOpen: 1,
        listing: true,
        classification: { category, subcategory, labelEs, labelEn },
      };

      const { useCase, answer } = fixture({ directory, withMedia: false });

      const result = await useCase.execute({ message, locale });

      expect(answer.calls).toHaveLength(0);
      expect(directory.calls[0]).toMatchObject({
        listing: true,
        classification: { category, subcategory, labelEs, labelEn },
      });
      expect(result.fallback).toBe(false);
      expect(result.reply).toContain(locale === "es" ? "Actualmente hay" : "There are currently");
      expect(result.reply).toContain(
        locale === "es" ? "información más específica" : "more specific information",
      );
      expect(result.reply).not.toContain("‣");
      expect(result.links).toEqual([]);
    },
  );

  it("answers the food category chip question with real registered offerings", async () => {
    const directory = new FakeDirectory();
    const productCatalog = new FakeProductCatalog();

    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      listing: true,
      classification: {
        category: "food",
        subcategory: null,
        labelEs: "negocios de comida",
        labelEn: "food businesses",
      },
    };
    productCatalog.categoryOfferings = [
      "Hamburguesas",
      "Tacos dorados",
      "Pastel de chocolate",
      "Flan napolitano",
    ];

    const { useCase, answer } = fixture({ directory, productCatalog, withMedia: false });

    const result = await useCase.execute({ message: "¿Qué negocios de comida hay?", locale: "es" });

    expect(answer.calls).toHaveLength(0);
    expect(productCatalog.categoryOfferingCalls).toEqual([{ category: "food", limit: 4 }]);
    expect(result.reply).toBe(
      "Actualmente hay registrados negocios que venden hamburguesas, tacos dorados, pastel de chocolate y más. Si me dices qué se te antoja, puedo darte información más específica.",
    );
    expect(result.reply).not.toContain("flan napolitano");
    expect(result.links).toEqual([]);
  });

  it("does not mention unregistered food offerings when the catalog has no examples", async () => {
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      listing: true,
      classification: {
        category: "food",
        subcategory: null,
        labelEs: "negocios de comida",
        labelEn: "food businesses",
      },
    };

    const { useCase, answer } = fixture({ directory, withMedia: false });

    const result = await useCase.execute({ message: "¿Qué negocios de comida hay?", locale: "es" });

    expect(answer.calls).toHaveLength(0);
    expect(result.reply).toBe(
      "Actualmente hay negocios de comida registrados. Si me dices qué se te antoja, puedo darte información más específica.",
    );
    expect(result.reply).not.toContain("hamburguesas");
    expect(result.reply).not.toContain("postres");
    expect(result.links).toEqual([]);
  });

  it("renders the Busca comida chip prompt with paid businesses first as cards", async () => {
    const communityMatch = match("med-community", "biz-community", "community", 0.95);
    const paidMatch = match("med-paid", "biz-paid", "commerce", 0.8);
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-community",
          businessName: "Comida Casera Riquísima",
        }),
        directoryEntry({
          businessId: "biz-paid",
          businessName: "Comida Casera con Sabor a Perú",
        }),
      ],
      totalOpen: 2,
      listing: true,
      classification: {
        category: "food",
        subcategory: null,
        labelEs: "negocios de comida",
        labelEn: "food businesses",
      },
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [communityMatch, paidMatch] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-community",
            entry("med-community", "biz-community", "community", {
              businessName: "Comida Casera Riquísima",
              document: "Comida Casera Riquísima | comida",
            }),
          ],
          [
            "med-paid",
            entry("med-paid", "biz-paid", "commerce", {
              businessName: "Comida Casera con Sabor a Perú",
              document: "Comida Casera con Sabor a Perú | comida",
            }),
          ],
        ]),
      ),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "Busca comida", locale: "es" });

    expect(answer.calls).toHaveLength(0);
    expect(directory.calls[0]).toMatchObject({
      listing: true,
      classification: { category: "food", subcategory: null },
    });
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Directorio de negocios de comida:");
    expect(result.reply).toContain("‣ Comida Casera con Sabor a Perú");
    expect(result.reply).toContain("‣ Comida Casera Riquísima");
    expect(result.reply.indexOf("Comida Casera con Sabor a Perú")).toBeLessThan(
      result.reply.indexOf("Comida Casera Riquísima"),
    );
    expect(result.reply).not.toContain("Otras opciones destacadas");
    expect(result.links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "business",
          businessId: "biz-paid",
          channel: "organic",
        }),
        expect.objectContaining({
          kind: "business",
          businessId: "biz-community",
          channel: "organic",
        }),
      ]),
    );
  });

  it("answers a category answer to the directory clarification with paid businesses first as cards", async () => {
    const communityMatch = match("med-community", "biz-community", "community", 0.95);
    const paidMatch = match("med-paid", "biz-paid", "commerce", 0.8);
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-community",
          businessName: "Comida Casera Riquísima",
        }),
        directoryEntry({
          businessId: "biz-paid",
          businessName: "Comida Casera con Sabor a Perú",
        }),
      ],
      totalOpen: 2,
      classification: {
        category: "food",
        subcategory: null,
        labelEs: "negocios de comida",
        labelEn: "food businesses",
      },
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [communityMatch, paidMatch] },
      evidence: new FakeEvidence(
        new Map([
          [
            "med-community",
            entry("med-community", "biz-community", "community", {
              businessName: "Comida Casera Riquísima",
              document: "Comida Casera Riquísima | comida",
            }),
          ],
          [
            "med-paid",
            entry("med-paid", "biz-paid", "commerce", {
              businessName: "Comida Casera con Sabor a Perú",
              document: "Comida Casera con Sabor a Perú | comida",
            }),
          ],
        ]),
      ),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "de comida",
      locale: "es",
      history: [
        { role: "user", content: "que negocios estan abiertos ahora" },
        { role: "assistant", content: SUPPORT_FALLBACKS.directoryClarification.es },
      ],
    });

    expect(answer.calls).toHaveLength(0);
    expect(directory.calls[0]).toMatchObject({
      classification: { category: "food", subcategory: null },
    });
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios de comida están abiertos ahora:");
    expect(result.reply).toContain("‣ Comida Casera con Sabor a Perú");
    expect(result.reply).toContain("‣ Comida Casera Riquísima");
    expect(result.reply.indexOf("Comida Casera con Sabor a Perú")).toBeLessThan(
      result.reply.indexOf("Comida Casera Riquísima"),
    );
    expect(result.reply).not.toContain("Otras opciones destacadas");
    expect(result.links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "business",
          businessId: "biz-paid",
          channel: "organic",
        }),
        expect.objectContaining({
          kind: "business",
          businessId: "biz-community",
          channel: "organic",
        }),
      ]),
    );
  });

  it("answers a delivery answer to the directory clarification without asking again", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    directory.evidence = {
      entries: [directoryEntry()],
      totalOpen: 1,
      delivery: true,
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "a domicilio",
      locale: "es",
      history: [
        { role: "user", content: "que negocios estan abiertos ahora" },
        { role: "assistant", content: SUPPORT_FALLBACKS.directoryClarification.es },
      ],
    });

    expect(answer.calls).toHaveLength(0);
    expect(directory.calls[0]).toMatchObject({ delivery: true });
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios están abiertos ahora y tienen servicio a domicilio:",
    );
    expect(result.reply).toContain("‣ Tacos El Profe");
  });

  it("does not resolve a short fragment without the clarification history", async () => {
    const answer = new FakeAnswer();
    const directory = new FakeDirectory();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      directory,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "de comida", locale: "es" });

    expect(answer.calls).toHaveLength(1);
    expect(directory.calls).toHaveLength(0);
    expect(result.fallback).toBe(false);
  });

  it("keeps a standalone dated question independent from the previous turn", async () => {
    const scopeCalls: string[] = [];
    const mediaQueries: string[] = [];

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: {
        async retrieve({ text }) {
          mediaQueries.push(text);

          return [];
        },
      },
      evidence: new FakeEvidence(new Map()),
      answer: new FakeAnswer(),
      flags: { isEnabled: async () => true },
      scope: {
        async classify() {
          return "on_topic";
        },
        async classifyWithReason(message) {
          scopeCalls.push(message);

          return { scope: "on_topic", reason: "rules" };
        },
      },
    });

    await useCase.execute({
      message: "el viernes quiero desayunar comida corrida con agua fresca",
      locale: "es",
      history: [
        {
          role: "user",
          content: "el miércoles quiero desayunar comida corrida con agua fresca",
        },
        { role: "assistant", content: "No encontré negocios..." },
      ],
    });

    expect(scopeCalls).toEqual(["el viernes quiero desayunar comida corrida con agua fresca"]);
    expect(mediaQueries).toEqual(["el viernes quiero desayunar comida corrida con agua fresca"]);
  });

  it("keeps moderation authoritative and never persists a blocked turn", async () => {
    const answer = new FakeAnswer();

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "pendejo",
      locale: "es",
      history,
    });

    expect(result.fallback).toBe(true);
    expect(result.persist).toBe(false);
    expect(answer.calls).toEqual([]);
  });

  it("marks successful and on-topic deterministic answers as persistable", async () => {
    const answer = new FakeAnswer();
    answer.reply = "El plan Comunidad es gratis.";

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
      media: { retrieve: async () => [] },
      evidence: new FakeEvidence(new Map()),
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.persist).not.toBe(false);
  });

  it("never persists an answer built without the model", async () => {
    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => plans },
    });

    const result = await useCase.execute({ message: "¿qué planes hay?", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.persist).toBe(false);
  });
});

describe("AnswerSupportQuestion price ranking", () => {
  it("orders paid businesses first and by price inside each group", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-burger",
        businessName: "Burger House",
        planId: "commerce",
        productId: "prod-classic",
        productName: "Hamburguesa clásica",
        productPrice: 12000,
      }),
      visibleProduct({
        businessId: "biz-sofia",
        businessName: "Lonchería Sofía",
        planId: "community",
        productId: "prod-bbq",
        productName: "Hamburguesa BBQ",
        productPrice: 9000,
      }),
    ];

    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({ businessId: "biz-burger", businessName: "Burger House" }),
        directoryEntry({ businessId: "biz-sofia", businessName: "Lonchería Sofía" }),
      ],
      totalOpen: 2,
    };

    const {
      useCase,
      answer,
      productCatalog: catalog,
    } = fixture({
      productCatalog,
      directory,
    });

    const result = await useCase.execute({
      message: "quiero cenar amburguesas, ¿cuales son las hamburguesas más baratas?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Producto: Hamburguesa BBQ");
    expect(result.reply).toContain("Precio: $90.00 MXN");
    expect(result.reply).toContain("Producto: Hamburguesa clásica");
    expect(result.reply).toContain("Precio: $120.00 MXN");
    expect(result.reply.indexOf("Burger House")).toBeLessThan(
      result.reply.indexOf("Lonchería Sofía"),
    );
    expect(answer.calls).toHaveLength(0);
    expect(catalog?.limits).toEqual([100]);
    expect(catalog?.calls[0]?.terms).toEqual(["hamburguesa"]);
    expect(directory.calls[0]?.businessIds).toEqual(new Set(["biz-burger", "biz-sofia"]));
    expect(directory.calls[0]?.businessOrder).toEqual(["biz-burger", "biz-sofia"]);
  });

  it("routes a standalone cheapest product question to the product path", async () => {
    const productCatalog = new FakeProductCatalog();
    productCatalog.results = [
      visibleProduct({
        businessId: "biz-burger",
        businessName: "Burger House",
        planId: "commerce",
        productId: "prod-classic",
        productName: "Hamburguesa clásica",
        productPrice: 12000,
      }),
      visibleProduct({
        businessId: "biz-sofia",
        businessName: "Lonchería Sofía",
        planId: "community",
        productId: "prod-bbq",
        productName: "Hamburguesa BBQ",
        productPrice: 9000,
      }),
    ];

    const { useCase, answer, productCatalog: catalog } = fixture({ productCatalog });

    const result = await useCase.execute({
      message: "¿cuáles son las hamburguesas más baratas?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Precio: $90.00 MXN");
    expect(result.reply.indexOf("Burger House")).toBeLessThan(
      result.reply.indexOf("Lonchería Sofía"),
    );
    expect(answer.calls).toHaveLength(0);
    expect(catalog?.limits).toEqual([100]);
  });
});

const typoVocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Hot cakes", "Pastel de chocolate"],
  categoryNames: ["postres"],
  businessNames: ["Monchis Food"],
});

class FakeVocabulary {
  calls = 0;

  constructor(private readonly value: SupportVocabulary) {}

  async load(): Promise<SupportVocabulary> {
    this.calls += 1;

    return this.value;
  }
}

class TypoProductCatalog {
  readonly calls: ProductQuery[] = [];
  respond: (query: ProductQuery) => VisibleProduct[] = () => [];

  async searchVisible(query: ProductQuery): Promise<VisibleProduct[]> {
    this.calls.push(query);

    return this.respond(query);
  }
}

function rewriteReply(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    correctedQuery: "hamburguesas",
    productTerms: ["hamburguesas"],
    day: null,
    businessName: null,
    recommendation: true,
    ...overrides,
  });
}

function typoFixture(
  options: {
    rewrite?: FakeAnswer;
    rewriteError?: Error;
    vocabulary?: SupportVocabulary;
    vocabularyError?: Error;
    productCatalog?: TypoProductCatalog;
    directory?: FakeDirectory;
    profile?: { build: (message: string) => Promise<{ entries: SupportBusinessProfileEntry[] }> };
    media?: { retrieve: (input: { text: string }) => Promise<MediaInsightRetrievalMatch[]> };
    answer?: FakeAnswer;
    textModeration?: FakeTextModeration;
    scope?: SupportScopeGate;
  } = {},
) {
  const answer = options.answer ?? new FakeAnswer();
  const rewrite = options.rewrite ?? new FakeAnswer();
  const productCatalog = options.productCatalog ?? new TypoProductCatalog();
  const loadedVocabulary = options.vocabulary ?? typoVocabulary;
  const vocabularyError = options.vocabularyError;

  const vocabulary =
    vocabularyError === undefined
      ? new FakeVocabulary(loadedVocabulary)
      : {
          async load(): Promise<SupportVocabulary> {
            throw vocabularyError;
          },
        };

  const errors: string[] = [];

  rewrite.error = options.rewriteError ?? null;

  const useCase = new AnswerSupportQuestion({
    plans: { retrieve: async () => plans },
    media: options.media ?? { retrieve: async () => [] },
    evidence: new FakeEvidence(new Map()),
    ...(options.directory === undefined ? {} : { directory: options.directory }),
    ...(options.profile === undefined ? {} : { profile: options.profile }),
    productCatalog,
    answer,
    rewriteQuery: rewrite,
    productVocabulary: vocabulary,
    flags: { isEnabled: async () => true },
    ...(options.textModeration === undefined ? {} : { textModeration: options.textModeration }),
    ...(options.scope === undefined ? {} : { scope: options.scope }),
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, answer, rewrite, productCatalog, vocabulary, errors };
}

describe("AnswerSupportQuestion typo tolerance", () => {
  it("rewrites a product miss once and reruns the deterministic search", async () => {
    const productCatalog = new TypoProductCatalog();
    productCatalog.respond = (query) =>
      query.terms.some((term) => term.startsWith("hamburgues"))
        ? [visibleProduct({ productName: "Hamburguesa clásica" })]
        : [];

    const { useCase, answer, rewrite } = typoFixture({ productCatalog });

    rewrite.reply = rewriteReply();

    const result = await useCase.execute({ message: "hamburguezas por favor", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios venden hamburguesas:");
    expect(result.reply).toContain("‣ Tacos El Profe");
    expect(rewrite.calls).toHaveLength(1);
    expect(rewrite.calls[0]?.user).toContain("hamburguezas por favor");
    expect(answer.calls).toHaveLength(0);
    expect(productCatalog.calls.map((call) => call.terms)).toEqual([["hamburguesa"]]);
  });

  it("does not rewrite when the first-layer search finds the product", async () => {
    const productCatalog = new TypoProductCatalog();
    productCatalog.respond = () => [visibleProduct({ productName: "Hamburguesa clásica" })];

    const { useCase, rewrite } = typoFixture({ productCatalog });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(rewrite.calls).toHaveLength(0);
    expect(productCatalog.calls).toHaveLength(1);
  });

  it("does not rewrite when a business profile already matched", async () => {
    const { useCase, rewrite } = typoFixture({
      profile: {
        async build() {
          return {
            entries: [
              businessProfileEntry({ businessId: "biz-own", businessName: "Monchis Food" }),
            ],
          };
        },
      },
    });

    await useCase.execute({ message: "¿existe Monchis Food?", locale: "es" });

    expect(rewrite.calls).toHaveLength(0);
  });

  it("does not rewrite a message without product or directory terms", async () => {
    const { useCase, rewrite } = typoFixture();

    await useCase.execute({ message: "hola", locale: "es" });

    expect(rewrite.calls).toHaveLength(0);
  });

  it("does not rewrite terms that are not in the catalog vocabulary", async () => {
    const { useCase, rewrite, productCatalog } = typoFixture();

    await useCase.execute({ message: "tengo mucha hambre", locale: "es" });

    expect(rewrite.calls).toHaveLength(0);
    expect(productCatalog.calls).toHaveLength(0);
  });

  it("uses a corrected business name to rerun the profile pipeline", async () => {
    const profileCalls: string[] = [];
    const answer = new FakeAnswer();
    answer.reply = "Monchis Food vende hamburguesas.";

    const { useCase, rewrite } = typoFixture({
      answer,
      profile: {
        async build(message) {
          profileCalls.push(message);

          return {
            entries: [
              businessProfileEntry({ businessId: "biz-own", businessName: "Monchis Food" }),
            ],
          };
        },
      },
    });

    rewrite.reply = rewriteReply({
      correctedQuery: "monchis food",
      productTerms: [],
      businessName: "Monchis Food",
      recommendation: false,
    });

    const result = await useCase.execute({ message: "monchys food", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Monchis Food");
    expect(rewrite.calls).toHaveLength(1);
    expect(profileCalls).toEqual(["monchis food"]);
  });

  it("does not rewrite when media evidence already matched", async () => {
    const { useCase, rewrite } = typoFixture({
      media: {
        async retrieve() {
          return [match("med-1", "biz-1", "community", 0.9)];
        },
      },
    });

    await useCase.execute({ message: "hamburguezas por favor", locale: "es" });

    expect(rewrite.calls).toHaveLength(0);
  });

  it("falls back to the original query when the rewrite is malformed", async () => {
    const { useCase, answer, rewrite, productCatalog } = typoFixture();

    rewrite.reply = "not-json";

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls).toHaveLength(1);
    expect(answer.calls).toHaveLength(0);
  });

  it("falls back when the rewrite invents an unknown product", async () => {
    const { useCase, rewrite, productCatalog } = typoFixture();

    rewrite.reply = rewriteReply({ correctedQuery: "sushi", productTerms: ["sushi"] });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls).toHaveLength(1);
  });

  it("rejects rewrite product terms that are not grounded in the message", async () => {
    const vocabulary = buildSupportVocabulary({
      productNames: ["Hamburguesa clásica", "Hot cakes", "Tacos al pastor"],
      categoryNames: ["postres"],
      businessNames: ["Monchis Food"],
    });
    const { useCase, rewrite, productCatalog } = typoFixture({ vocabulary });

    rewrite.reply = rewriteReply({
      correctedQuery: "hamburguesas",
      productTerms: ["tacos", "hamburguesas"],
    });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(result.reply).not.toContain("tacos");
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls).toHaveLength(1);
  });

  it("normalizes multi-product rewrite hints without corrupting the directory label", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [
        directoryEntry({
          businessId: "biz-casera",
          businessName: "Comida Casera Riquísima",
          hours: [
            {
              id: "hour-casera",
              businessId: "biz-casera",
              day: 5,
              openMinute: 540,
              closeMinute: 900,
            },
          ],
        }),
      ],
      totalOpen: 1,
      requestedDay: 5,
    };

    const agua = visibleProduct({
      accountId: "acc-casera",
      businessId: "biz-casera",
      businessName: "Comida Casera Riquísima",
      productId: "prod-agua",
      productName: "Agua fresca del día",
      productDescription: "Vaso de 12 oz",
      productPrice: 2500,
    });

    const corrida = visibleProduct({
      accountId: "acc-casera",
      businessId: "biz-casera",
      businessName: "Comida Casera Riquísima",
      productId: "prod-corrida",
      productName: "Comida corrida",
      productDescription: "Sopa, guisado, arroz y tortillas",
      productPrice: 8500,
    });

    const productCatalog = new TypoProductCatalog();
    productCatalog.respond = (query) => (query.terms.includes("corrida") ? [agua, corrida] : []);

    const vocabulary = buildSupportVocabulary({
      productNames: ["Comida corrida", "Agua fresca del día"],
      categoryNames: [],
      businessNames: ["Comida Casera Riquísima"],
    });

    const { useCase, rewrite } = typoFixture({ directory, productCatalog, vocabulary });

    rewrite.reply = rewriteReply({
      correctedQuery: "el viernes quiero desayunar comida corrida con agua fresca",
      productTerms: ["comida", "agua", "aguafresca", "corrida"],
      day: 5,
    });

    const result = await useCase.execute({
      message: "el viernes quiero desayunar comida corida con agua fresca",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden comidas corridas y aguas frescas y tienen horario el viernes:",
    );
    expect(result.reply).toContain("Comida Casera Riquísima");
    expect(result.reply).not.toContain("aguafresca");
    expect(result.reply).not.toContain("tacos");
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls[1]?.terms).toEqual(["comida", "corrida", "agua", "fresca"]);
    expect(productCatalog.calls[1]?.segments).toHaveLength(2);
  });

  it("falls back when the AI budget is exhausted", async () => {
    const { useCase, rewrite, productCatalog, errors } = typoFixture({
      rewriteError: new AiBudgetExceededError("chat"),
    });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(result.suggestions).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hamburguesa"?',
        query: "hamburguesa",
      },
    ]);
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls).toHaveLength(1);
    expect(errors).toContain("support-answer: query rewrite failed");
  });

  it("skips the rewrite when the catalog vocabulary is unavailable", async () => {
    const { useCase, rewrite, productCatalog, errors } = typoFixture({
      vocabularyError: new Error("catalog unavailable"),
    });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(rewrite.calls).toHaveLength(0);
    expect(productCatalog.calls).toHaveLength(1);
    expect(errors).toContain("support-answer: product vocabulary failed");
  });

  it("never runs a second rewrite when the corrected query also misses", async () => {
    const { useCase, rewrite, productCatalog } = typoFixture();

    rewrite.reply = rewriteReply();

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.reply).toContain("No encontré negocios");
    expect(rewrite.calls).toHaveLength(1);
    expect(productCatalog.calls.map((call) => call.terms)).toEqual([
      ["hamburgueza"],
      ["hamburguesa"],
    ]);
  });

  it("runs moderation and scope on the original query only", async () => {
    const textModeration = new FakeTextModeration();
    const scopeCalls: string[] = [];

    const productCatalog = new TypoProductCatalog();
    productCatalog.respond = (query) =>
      query.terms.some((term) => term.startsWith("hamburgues"))
        ? [visibleProduct({ productName: "Hamburguesa" })]
        : [];

    const { useCase, rewrite } = typoFixture({
      productCatalog,
      textModeration,
      scope: {
        async classify() {
          return "on_topic";
        },
        async classifyWithReason(message) {
          scopeCalls.push(message);

          return { scope: "on_topic", reason: "rules" };
        },
      },
    });

    rewrite.reply = rewriteReply();

    await useCase.execute({ message: "hamburguezas por favor", locale: "es" });

    expect(textModeration.calls).toEqual(["hamburguezas por favor"]);
    expect(scopeCalls).toEqual(["hamburguezas por favor"]);
    expect(rewrite.calls).toHaveLength(1);
  });

  it("never rewrites a moderation-blocked message", async () => {
    const textModeration = new FakeTextModeration();
    textModeration.decision = { allowed: false, categories: ["profanity"] };

    const { useCase, rewrite, productCatalog } = typoFixture({ textModeration });

    const result = await useCase.execute({ message: "hamburguezas", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.persist).toBe(false);
    expect(rewrite.calls).toHaveLength(0);
    expect(productCatalog.calls).toHaveLength(0);
    expect(textModeration.calls).toEqual(["hamburguezas"]);
  });

  it("uses the corrected hint for directory product filtering", async () => {
    const directory = new FakeDirectory();
    directory.evidence = {
      entries: [directoryEntry({ businessId: "biz-burger", businessName: "Burger House" })],
      totalOpen: 1,
      requestedDay: 0,
    };

    const productCatalog = new TypoProductCatalog();
    productCatalog.respond = (query) =>
      query.terms.some((term) => term.startsWith("hamburgues"))
        ? [
            visibleProduct({
              businessId: "biz-burger",
              businessName: "Burger House",
              productName: "Hamburguesa clásica",
            }),
          ]
        : [];

    const { useCase, rewrite } = typoFixture({ directory, productCatalog });

    rewrite.reply = rewriteReply({
      correctedQuery: "hamburguesas abren los domingos",
      productTerms: ["hamburguesas"],
      day: 0,
    });

    const result = await useCase.execute({
      message: "¿qué hamburguezas abren los domingos?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain(
      "Estos negocios venden hamburguesas y tienen horario el domingo:",
    );
    expect(result.reply).toContain("Burger House");
    expect(rewrite.calls).toHaveLength(1);
    expect(directory.calls.at(-1)).toMatchObject({
      day: 0,
      businessIds: new Set(["biz-burger"]),
    });
  });
});
