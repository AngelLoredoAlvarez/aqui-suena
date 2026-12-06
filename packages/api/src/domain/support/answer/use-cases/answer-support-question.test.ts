import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type { AssistantMetricEvent } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type {
  SupportAnswerModel,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import type {
  SupportDirectoryEntry,
  SupportEvidenceEntry,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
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
    currentLocalTime: "2026-12-05 12:00",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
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
  readonly calls: { system: string; user: string }[] = [];
  reply = "No tengo datos de ese negocio; contacta soporte humano.";
  error: Error | null = null;

  async answer(input: { system: string; user: string }): Promise<SupportAnswerModelResult> {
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

function fixture(options: { flag?: boolean; withMedia?: boolean } = {}) {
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
          flyerId: "flyer-commerce",
          productName: "Pizza napolitana",
          productPrice: 15000,
        }),
      ],
      [
        "med-trades",
        entry("med-trades", "biz-trades", "trades", {
          businessName: "Plomeria Ruiz",
          flyerId: "flyer-trades",
          workTitle: "Reparación de fuga",
        }),
      ],
    ]),
  );

  const answer = new FakeAnswer();
  const metrics = new FakeMetrics();
  const errors: string[] = [];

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
    metrics,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, answer, evidence, metrics, errors, matches };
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

  it("builds media evidence and appends the highlighted paid block", async () => {
    const { useCase, answer, metrics } = fixture();
    answer.reply = "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN.";

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Otras opciones destacadas");
    expect(result.reply).toContain("Pizzeria Napoli");
    expect(result.reply).toContain("Plomeria Ruiz");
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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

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

    const result = await useCase.execute({ message: "¿dónde hay pizza?", locale: "es" });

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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.budget.es, fallback: true, links: [] });
    expect(result.reply).not.toContain("Otras opciones destacadas");
    expect(metrics.events).toEqual([]);
    expect(errors).toContain("support-answer: AI budget exhausted");
  });

  it("returns the English budget fallback for an English request", async () => {
    const { useCase, answer } = fixture();
    answer.error = new AiBudgetExceededError("chat");

    const result = await useCase.execute({ message: "where can I eat?", locale: "en" });

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.budget.en, fallback: true, links: [] });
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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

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

    const result = await useCase.execute({ message: "¿dónde hay tacos?", locale: "es" });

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

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.outOfScope.es, fallback: true, links: [] });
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

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.blocked.es, fallback: true, links: [] });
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

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.blocked.es, fallback: true, links: [] });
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

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.blocked.es, fallback: true, links: [] });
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

    expect(result).toEqual({ reply: SUPPORT_FALLBACKS.blocked.es, fallback: true, links: [] });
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

    answer.reply = "Tacos El Profe está abierto ahora y cierra a las 15:00.";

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
      message: "¿qué negocios están abiertos ahora?",
      locale: "es",
    });

    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Tacos El Profe");
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-open",
        label: "Tacos El Profe",
        channel: "organic",
      },
    ]);
    expect(answer.calls).toHaveLength(1);
    expect(answer.calls[0]?.system).toContain("Tacos El Profe");
    expect(answer.calls[0]?.system).toContain("current_local_time: 2026-12-05 12:00");
    expect(answer.calls[0]?.system).toContain("open_now: true");
    expect(answer.calls[0]?.system).not.toContain("No se encontró evidencia de media");
    expect(metrics.events).toEqual([]);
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
      message: "que negocios estan abiertos ahora",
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
      message: "which businesses are open now?",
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

  it("rejects a directory answer that invents a closing time", async () => {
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

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("No tengo evidencia suficiente");
    expect(result.links).toEqual([]);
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
