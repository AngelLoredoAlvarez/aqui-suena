import { DatabaseSync } from "node:sqlite";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import {
  correctTermWithVocabulary,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { DEFAULT_SUPPORT_FEEDBACK_POLICY } from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { SupportFeedback } from "@aqui-suena/api/domain/support/lexicon/use-cases/support-feedback";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { D1SupportCategoryGroupRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-category-groups";
import { D1SupportFeedbackRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-feedback";
import { createD1Repositories } from "@aqui-suena/api/server/composition/repositories";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function featureFlags(enabled: boolean) {
  return {
    async isEnabled(key: string) {
      return key === "supportLearnedVariants" ? enabled : false;
    },
  };
}

async function fixture(enabled = true) {
  const database = new DatabaseSync(":memory:");

  database.exec("PRAGMA foreign_keys = ON");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1700000000, 1700000000);
  `);

  const d1 = createNodeSqliteD1(database);

  const repositories = createD1Repositories(d1);

  const business = await repositories.business.create({
    accountId: "acc-1",
    name: "Repostería La Dulce",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "America/Mexico_City",
    delivery: false,
  });

  const product = await repositories.product.create({
    businessId: business.id,
    name: "Pastel de chocolate",
    description: "Rebanada de pastel de chocolate",
    price: 4500,
  });

  const repository = new D1SupportFeedbackRepository(d1);

  const flags = featureFlags(enabled);

  const search = new D1ProductCatalogSearch(d1, new D1SupportCategoryGroupRepository(d1), {
    learnedVariants: repository,
    flags,
    now: () => new Date(),
  });

  let nextId = 0;

  const feedback = new SupportFeedback({
    repository,
    vocabulary: search,
    flags,
    now: () => new Date(),
    generateId: () => {
      nextId += 1;

      return `id-${nextId}`;
    },
  });

  // Fixed conversation clock: every test that records feedback freezes time at
  // 2026-12-15T12:00:00Z, so the row is deterministic instead of following the
  // machine clock.
  const nowEpoch = Math.floor(Date.parse("2026-12-15T12:00:00Z") / 1000);

  database
    .prepare(
      `INSERT INTO support_conversations
        (id, account_id, token_hash, locale, status, created_at, updated_at, last_message_at, expires_at)
      VALUES ('conv-1', NULL, 'hash-1', 'es', 'active', ?, ?, ?, ?)`,
    )
    .run(nowEpoch, nowEpoch, nowEpoch, nowEpoch + 86_400);

  return { database, repositories, business, product, repository, search, feedback };
}

async function observeLowConfidenceAndAcceptance(
  feedback: SupportFeedback,
  message = "quiero pastel de choco",
  query = "quiero pastel de chocolate",
) {
  const suggestions = [{ kind: "corrected_query" as const, label: "Sugerencia", query }];

  await feedback.recordLowConfidence({
    message,
    suggestions,
    conversationId: "conv-1",
  });

  await feedback.recordAccepted({ conversationId: "conv-1", message: query });
}

describe("learned variant lexicon on local SQLite", () => {
  it("learns a frequent accepted correction and applies it only while the catalog row is visible", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));

    const { database, repositories, business, product, repository, search, feedback } =
      await fixture();

    expect(
      (await search.searchVisible(productQuery("quiero pastel de choco"))).map(
        (item) => item.productId,
      ),
    ).toEqual([]);

    for (let index = 0; index < DEFAULT_SUPPORT_FEEDBACK_POLICY.minFrequency; index += 1) {
      await observeLowConfidenceAndAcceptance(feedback);
    }

    const maintenance = await feedback.maintain();

    expect(maintenance).toMatchObject({ enabled: true, learned: 1 });

    const learnedRows = database
      .prepare(
        "SELECT variant, canonical, frequency, accepted_count, confidence FROM support_learned_variants",
      )
      .all();

    expect(learnedRows).toEqual([
      {
        variant: "choco",
        canonical: "chocolate",
        frequency: 3,
        accepted_count: 3,
        confidence: 1,
      },
    ]);
    expect(
      (await search.searchVisible(productQuery("quiero pastel de choco"))).map(
        (item) => item.productId,
      ),
    ).toEqual([product.id]);

    const vocabulary = await search.load();

    expect(vocabulary.variants?.get("choco")).toBe("chocolate");
    expect(correctTermWithVocabulary("choco", vocabulary)).toBe("chocolate");

    await repositories.business.update(business.id, {
      hiddenAt: new Date("2026-12-15T12:05:00Z"),
    });

    const hiddenVocabulary: SupportVocabulary = await search.load();

    expect(hiddenVocabulary.variants?.has("choco") ?? false).toBe(false);
    expect(
      (await search.searchVisible(productQuery("quiero pastel de choco"))).map(
        (item) => item.productId,
      ),
    ).toEqual([]);
    expect(await repository.loadLearnedVariants({ now: new Date(), limit: 500 })).toHaveLength(1);
  });

  it("keeps learned variants disabled when the flag is off", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));

    const { feedback, search, repository } = await fixture(false);

    for (let index = 0; index < DEFAULT_SUPPORT_FEEDBACK_POLICY.minFrequency; index += 1) {
      await observeLowConfidenceAndAcceptance(feedback);
    }

    await feedback.maintain();

    expect(await repository.loadLearnedVariants({ now: new Date(), limit: 500 })).toEqual([]);
    expect((await search.load()).variants).toBeUndefined();
  });

  it("purges expired feedback, pending offers and stale learned variants with fake timers", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));

    const { database, feedback, repository } = await fixture();

    for (let index = 0; index < DEFAULT_SUPPORT_FEEDBACK_POLICY.minFrequency; index += 1) {
      await observeLowConfidenceAndAcceptance(feedback);
    }

    await feedback.recordLowConfidence({
      message: "quiero pastel de choco",
      suggestions: [
        { kind: "corrected_query", label: "Sugerencia", query: "quiero pastel de chocolate" },
      ],
      conversationId: "conv-1",
    });

    await feedback.maintain();

    expect(
      database.prepare("SELECT COUNT(*) AS count FROM support_learned_variants").get(),
    ).toEqual({ count: 1 });

    vi.setSystemTime(new Date("2026-12-16T13:00:00Z"));
    await feedback.maintain();

    expect(database.prepare("SELECT COUNT(*) AS count FROM support_feedback_events").get()).toEqual(
      { count: 0 },
    );
    expect(
      database.prepare("SELECT COUNT(*) AS count FROM support_suggestion_offers").get(),
    ).toEqual({ count: 0 });
    expect(
      database.prepare("SELECT COUNT(*) AS count FROM support_learned_variants").get(),
    ).toEqual({ count: 1 });

    // Just past the 30-day learned-variant retention.
    vi.setSystemTime(new Date("2027-01-16T13:01:00Z"));
    await feedback.maintain();

    expect(
      database.prepare("SELECT COUNT(*) AS count FROM support_learned_variants").get(),
    ).toEqual({ count: 0 });
    expect(await repository.loadLearnedVariants({ now: new Date(), limit: 500 })).toEqual([]);
  });

  it("caps the learned lexicon at its configured bound", async () => {
    const { repository } = await fixture();

    const now = new Date("2026-12-15T12:00:00Z");

    const expiresAt = new Date(now.getTime() + 86_400_000);

    const entries = Array.from({ length: 6 }, (_, index) => ({
      variant: `variant${index}`,
      canonical: "chocolate",
      frequency: 3,
      acceptedCount: 3,
      confidence: 1,
      updatedAt: new Date(now.getTime() + index * 1000),
      expiresAt,
    }));

    await repository.upsertLearnedVariants({ now, entries, limit: 3 });

    const loaded = await repository.loadLearnedVariants({ now, limit: 500 });

    expect(loaded).toHaveLength(3);
    expect(new Set(loaded.map((entry) => entry.variant))).toEqual(
      new Set(["variant3", "variant4", "variant5"]),
    );
  });
});
