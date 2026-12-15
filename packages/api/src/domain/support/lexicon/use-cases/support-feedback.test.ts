import type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import { buildSupportVocabulary } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  DEFAULT_SUPPORT_FEEDBACK_POLICY,
  type SupportFeedbackAggregate,
  type SupportFeedbackEvent,
  type SupportFeedbackPurgeCounts,
  type SupportFeedbackRepository,
  type SupportLearnedVariant,
  type SupportSuggestionOffer,
} from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { SupportFeedback } from "@aqui-suena/api/domain/support/lexicon/use-cases/support-feedback";
import { afterEach, describe, expect, it, vi } from "vitest";

const vocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Pastel de chocolate"],
  categoryNames: ["postres"],
  businessNames: ["Tacos El Profe"],
});

class FakeFeedbackRepository implements SupportFeedbackRepository {
  events: SupportFeedbackEvent[] = [];
  offers: SupportSuggestionOffer[] = [];
  aggregates: SupportFeedbackAggregate[] = [];
  learned: SupportLearnedVariant[] = [];
  purgeCalls: Date[] = [];
  failOnRecord = false;

  async recordEvents(events: readonly SupportFeedbackEvent[]): Promise<void> {
    if (this.failOnRecord) {
      throw new Error("d1 down");
    }

    this.events.push(...events);
  }

  async replacePendingOffers(input: {
    conversationId: string;
    offers: readonly SupportSuggestionOffer[];
  }): Promise<void> {
    this.offers = this.offers.filter((offer) => offer.conversationId !== input.conversationId);
    this.offers.push(...input.offers);
  }

  async takePendingOffers(input: {
    conversationId: string;
    now: Date;
  }): Promise<readonly SupportSuggestionOffer[]> {
    const owned = this.offers.filter(
      (offer) =>
        offer.conversationId === input.conversationId &&
        offer.expiresAt.getTime() > input.now.getTime(),
    );

    this.offers = this.offers.filter((offer) => offer.conversationId !== input.conversationId);

    return owned;
  }

  async listAggregates(input: {
    now: Date;
    limit: number;
  }): Promise<readonly SupportFeedbackAggregate[]> {
    return this.aggregates.filter((_, index) => index < input.limit).map((entry) => ({ ...entry }));
  }

  async upsertLearnedVariants(input: {
    now: Date;
    entries: readonly SupportLearnedVariant[];
    limit: number;
  }): Promise<void> {
    const byVariant = new Map(this.learned.map((entry) => [entry.variant, entry] as const));

    for (const entry of input.entries.slice(0, input.limit)) {
      byVariant.set(entry.variant, entry);
    }

    this.learned = [...byVariant.values()].slice(0, input.limit);
  }

  async loadLearnedVariants(input: {
    now: Date;
    limit: number;
  }): Promise<readonly SupportLearnedVariant[]> {
    return this.learned
      .filter((entry) => entry.expiresAt.getTime() > input.now.getTime())
      .slice(0, input.limit);
  }

  async deleteExpired(now: Date): Promise<SupportFeedbackPurgeCounts> {
    this.purgeCalls.push(now);

    const expired = (date: Date): boolean => date.getTime() <= now.getTime();
    const events = this.events.filter((event) => expired(event.expiresAt)).length;
    const offers = this.offers.filter((offer) => expired(offer.expiresAt)).length;
    const variants = this.learned.filter((entry) => expired(entry.expiresAt)).length;

    this.events = this.events.filter((event) => !expired(event.expiresAt));
    this.offers = this.offers.filter((offer) => !expired(offer.expiresAt));
    this.learned = this.learned.filter((entry) => !expired(entry.expiresAt));

    return { events, offers, variants };
  }
}

function flags(enabled: boolean) {
  return {
    async isEnabled(key: string) {
      return key === "supportLearnedVariants" ? enabled : false;
    },
  };
}

function suggestion(
  kind: SupportSuggestion["kind"],
  label: string,
  query: string,
): SupportSuggestion {
  return { kind, label, query };
}

function makeIds() {
  let next = 0;

  return () => {
    next += 1;

    return `id-${next}`;
  };
}

function setup(
  options: {
    enabled?: boolean;
    now?: () => Date;
    policy?: Partial<typeof DEFAULT_SUPPORT_FEEDBACK_POLICY>;
    failOnRecord?: boolean;
    vocabulary?: typeof vocabulary | null;
  } = {},
) {
  const repository = new FakeFeedbackRepository();
  repository.failOnRecord = options.failOnRecord ?? false;

  const errors: { message: string; error: unknown }[] = [];
  const vocabularyLoads = { count: 0 };

  const feedback = new SupportFeedback({
    repository,
    vocabulary:
      options.vocabulary === null
        ? undefined
        : {
            async load() {
              vocabularyLoads.count += 1;

              return options.vocabulary ?? vocabulary;
            },
          },
    flags: flags(options.enabled ?? true),
    now: options.now ?? (() => new Date("2026-12-15T12:00:00Z")),
    generateId: makeIds(),
    policy: options.policy,
    onError: (message, error) => errors.push({ message, error }),
  });

  return { feedback, repository, errors, vocabularyLoads };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("SupportFeedback", () => {
  it("stays dormant while the feature flag is disabled", async () => {
    const { feedback, repository, vocabularyLoads } = setup({ enabled: false });

    await feedback.recordLowConfidence({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
      conversationId: "conv-1",
    });

    await feedback.recordAccepted({
      conversationId: "conv-1",
      message: "hoy quiero cenar hamburguesa",
    });
    const result = await feedback.maintain();

    expect(repository.events).toEqual([]);
    expect(repository.offers).toEqual([]);
    expect(repository.learned).toEqual([]);
    expect(repository.purgeCalls).toHaveLength(1);
    expect(vocabularyLoads.count).toBe(0);
    expect(result).toMatchObject({ enabled: false, learned: 0 });
  });

  it("records normalized unresolved pairs and conversation-scoped offers", async () => {
    const now = new Date("2026-12-15T12:00:00Z");
    const { feedback, repository } = setup({ now: () => now });

    await feedback.recordLowConfidence({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
      conversationId: "conv-1",
    });

    expect(repository.events).toEqual([
      {
        id: "id-1",
        kind: "unresolved",
        variant: "hamburguezas",
        canonical: "hamburguesa",
        createdAt: now,
        expiresAt: new Date(
          now.getTime() + DEFAULT_SUPPORT_FEEDBACK_POLICY.feedbackRetentionSeconds * 1000,
        ),
      },
    ]);
    expect(repository.offers).toEqual([
      {
        id: "id-2",
        conversationId: "conv-1",
        variant: "hamburguezas",
        canonical: "hamburguesa",
        query: "hoy quiero cenar hamburguesa",
        createdAt: now,
        expiresAt: new Date(
          now.getTime() + DEFAULT_SUPPORT_FEEDBACK_POLICY.feedbackRetentionSeconds * 1000,
        ),
      },
    ]);
  });

  it("records unresolved signals without offers when there is no conversation", async () => {
    const { feedback, repository } = setup();

    await feedback.recordLowConfidence({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
    });

    expect(repository.events).toHaveLength(1);
    expect(repository.offers).toEqual([]);
  });

  it("records an accepted correction when the next turn sends the suggested query", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));

    const now = () => new Date();
    const { feedback, repository } = setup({ now });

    await feedback.recordLowConfidence({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
      conversationId: "conv-1",
    });

    vi.setSystemTime(new Date("2026-12-15T12:01:00Z"));
    await feedback.recordAccepted({
      conversationId: "conv-1",
      message: "Hoy quiero cenar hamburguesa",
    });

    expect(repository.offers).toEqual([]);
    expect(repository.events.map((event) => event.kind)).toEqual([
      "unresolved",
      "accepted_correction",
    ]);
    expect(repository.events[1]).toMatchObject({
      variant: "hamburguezas",
      canonical: "hamburguesa",
      createdAt: new Date("2026-12-15T12:01:00Z"),
    });
  });

  it("clears pending offers without recording acceptance for a different next turn", async () => {
    const { feedback, repository } = setup();

    await feedback.recordLowConfidence({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
      conversationId: "conv-1",
    });

    await feedback.recordAccepted({
      conversationId: "conv-1",
      message: "quiero ver planes",
    });

    expect(repository.offers).toEqual([]);
    expect(repository.events.map((event) => event.kind)).toEqual(["unresolved"]);
  });

  it("reports repository failures without breaking the chat flow", async () => {
    const { feedback, errors } = setup({ failOnRecord: true });

    await expect(
      feedback.recordLowConfidence({
        message: "hoy quiero cenar hamburguezas",
        suggestions: [suggestion("corrected_query", "Sugerencia", "hoy quiero cenar hamburguesa")],
      }),
    ).resolves.toBeUndefined();
    expect(errors).toHaveLength(1);
  });

  it("builds learned variants only from frequent, confident, visible mappings", async () => {
    const now = new Date("2026-12-15T12:00:00Z");

    const { feedback, repository } = setup({ now: () => now });

    repository.aggregates = [
      { variant: "hamburguezas", canonical: "hamburguesa", unresolvedCount: 3, acceptedCount: 2 },
      { variant: "chocolatte", canonical: "chocolate", unresolvedCount: 3, acceptedCount: 1 },
      { variant: "hamburgueza", canonical: "hamburguesa", unresolvedCount: 2, acceptedCount: 2 },
      { variant: "tortilla", canonical: "focaccia", unresolvedCount: 5, acceptedCount: 5 },
      { variant: "hamburguesa", canonical: "hamburguesa", unresolvedCount: 5, acceptedCount: 5 },
    ];

    const result = await feedback.maintain();

    expect(result).toMatchObject({ enabled: true, learned: 1 });
    expect(repository.learned).toEqual([
      {
        variant: "hamburguezas",
        canonical: "hamburguesa",
        frequency: 3,
        acceptedCount: 2,
        confidence: 2 / 3,
        updatedAt: now,
        expiresAt: new Date(
          now.getTime() + DEFAULT_SUPPORT_FEEDBACK_POLICY.learnedVariantRetentionSeconds * 1000,
        ),
      },
    ]);
    expect(repository.purgeCalls).toEqual([now]);
  });

  it("skips ambiguous mappings for the same variant", async () => {
    const { feedback, repository } = setup();

    repository.aggregates = [
      { variant: "chokolatte", canonical: "chocolate", unresolvedCount: 3, acceptedCount: 3 },
      { variant: "chokolatte", canonical: "postres", unresolvedCount: 3, acceptedCount: 3 },
    ];

    await feedback.maintain();

    expect(repository.learned).toEqual([]);
  });

  it("accepts calibrated policy overrides and purges stale entries with fake timers", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));

    const { feedback, repository } = setup({
      now: () => new Date(),
      policy: {
        minFrequency: 2,
        minConfidence: 0.5,
        learnedVariantRetentionSeconds: 60,
      },
    });

    repository.aggregates = [
      { variant: "hamburguezas", canonical: "hamburguesa", unresolvedCount: 2, acceptedCount: 1 },
    ];

    await feedback.maintain();
    expect(repository.learned).toHaveLength(1);

    vi.setSystemTime(new Date("2026-12-15T12:02:00Z"));
    repository.aggregates = [];
    const result = await feedback.maintain();

    expect(result.purged.variants).toBe(1);
    expect(repository.learned).toEqual([]);
  });

  it("purges expired data even when vocabulary validation fails", async () => {
    const { feedback, repository, errors } = setup({
      vocabulary: {
        get terms(): never {
          throw new Error("vocabulary down");
        },
        businessNames: [],
      } as never,
    });

    repository.events = [
      {
        id: "old",
        kind: "unresolved",
        variant: "hamburguezas",
        canonical: "hamburguesa",
        createdAt: new Date("2026-12-13T12:00:00Z"),
        expiresAt: new Date("2026-12-14T12:00:00Z"),
      },
    ];

    repository.aggregates = [
      { variant: "hamburguezas", canonical: "hamburguesa", unresolvedCount: 3, acceptedCount: 3 },
    ];

    await feedback.maintain();

    expect(repository.purgeCalls).toHaveLength(1);
    expect(repository.events).toEqual([]);
    expect(errors.length).toBeGreaterThan(0);
  });
});
