import { D1SupportFeedbackRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-feedback";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-15T12:00:00Z");
const EXPIRES = new Date("2026-12-16T12:00:00Z");
const NOW_EPOCH = Math.floor(NOW.getTime() / 1000);
const EXPIRES_EPOCH = Math.floor(EXPIRES.getTime() / 1000);

describe("D1SupportFeedbackRepository", () => {
  it("records feedback events in bounded multi-row inserts", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    const repository = new D1SupportFeedbackRepository(fake.db);

    const events = Array.from({ length: 17 }, (_, index) => ({
      id: `event-${index}`,
      kind: index === 0 ? ("accepted_correction" as const) : ("unresolved" as const),
      variant: `variant${index}`,
      canonical: "hamburguesa",
      createdAt: NOW,
      expiresAt: EXPIRES,
    }));

    await repository.recordEvents(events);

    const inserts = fake.statements.filter((entry) =>
      entry.sql.includes("INSERT INTO support_feedback_events"),
    );

    expect(inserts).toHaveLength(2);
    for (const insert of inserts) {
      expect(insert.params.length).toBeLessThanOrEqual(100);
    }
    expect(inserts[0]?.params.slice(0, 6)).toEqual([
      "event-0",
      "accepted_correction",
      "variant0",
      "hamburguesa",
      NOW_EPOCH,
      EXPIRES_EPOCH,
    ]);
    expect(normalizeSql(inserts[0]?.sql)).toContain(
      "INSERT INTO support_feedback_events (id, kind, variant, canonical, created_at, expires_at)",
    );
  });

  it("replaces pending offers for a conversation in one batch", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    const repository = new D1SupportFeedbackRepository(fake.db);

    await repository.replacePendingOffers({
      conversationId: "conv-1",
      offers: [
        {
          id: "offer-1",
          conversationId: "conv-1",
          variant: "hamburguezas",
          canonical: "hamburguesa",
          query: "hoy quiero cenar hamburguesa",
          createdAt: NOW,
          expiresAt: EXPIRES,
        },
      ],
    });

    expect(fake.statements).toHaveLength(2);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "DELETE FROM support_suggestion_offers WHERE conversation_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["conv-1"]);
    expect(normalizeSql(fake.statements[1]?.sql)).toContain(
      "INSERT INTO support_suggestion_offers",
    );
    expect(fake.statements[1]?.params).toEqual([
      "offer-1",
      "conv-1",
      "hamburguezas",
      "hamburguesa",
      "hoy quiero cenar hamburguesa",
      NOW_EPOCH,
      EXPIRES_EPOCH,
    ]);
  });

  it("takes and clears pending offers for one conversation", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("SELECT")) {
        return {
          all: [
            {
              id: "offer-1",
              conversation_id: "conv-1",
              variant: "hamburguezas",
              canonical: "hamburguesa",
              query: "hoy quiero cenar hamburguesa",
              created_at: NOW_EPOCH,
              expires_at: EXPIRES_EPOCH,
            },
          ],
        };
      }

      return { run: { success: true, changes: 1 } };
    });

    const repository = new D1SupportFeedbackRepository(fake.db);

    const offers = await repository.takePendingOffers({ conversationId: "conv-1", now: NOW });

    expect(offers).toEqual([
      {
        id: "offer-1",
        conversationId: "conv-1",
        variant: "hamburguezas",
        canonical: "hamburguesa",
        query: "hoy quiero cenar hamburguesa",
        createdAt: NOW,
        expiresAt: EXPIRES,
      },
    ]);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "FROM support_suggestion_offers WHERE conversation_id = ? AND expires_at > ?",
    );
    expect(fake.statements[0]?.params).toEqual(["conv-1", NOW_EPOCH]);
    expect(normalizeSql(fake.statements[1]?.sql)).toContain(
      "DELETE FROM support_suggestion_offers WHERE conversation_id = ?",
    );
  });

  it("groups unexpired feedback into aggregate counts", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          variant: "hamburguezas",
          canonical: "hamburguesa",
          unresolved_count: 4,
          accepted_count: 3,
        },
      ],
    }));

    const repository = new D1SupportFeedbackRepository(fake.db);

    const aggregates = await repository.listAggregates({ now: NOW, limit: 500 });

    expect(aggregates).toEqual([
      { variant: "hamburguezas", canonical: "hamburguesa", unresolvedCount: 4, acceptedCount: 3 },
    ]);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "FROM support_feedback_events WHERE expires_at > ? GROUP BY variant, canonical ORDER BY variant, canonical LIMIT ?",
    );
    expect(fake.statements[0]?.params).toEqual([NOW_EPOCH, 500]);
  });

  it("upserts learned variants and trims the lexicon to its bound", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    const repository = new D1SupportFeedbackRepository(fake.db);

    await repository.upsertLearnedVariants({
      now: NOW,
      limit: 500,
      entries: [
        {
          variant: "hamburguezas",
          canonical: "hamburguesa",
          frequency: 4,
          acceptedCount: 3,
          confidence: 0.75,
          updatedAt: NOW,
          expiresAt: EXPIRES,
        },
      ],
    });

    expect(normalizeSql(fake.statements[0]?.sql)).toContain("INSERT INTO support_learned_variants");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "ON CONFLICT(variant) DO UPDATE SET canonical = excluded.canonical",
    );
    expect(fake.statements[0]?.params).toEqual([
      "hamburguezas",
      "hamburguesa",
      4,
      3,
      0.75,
      NOW_EPOCH,
      EXPIRES_EPOCH,
    ]);
    expect(normalizeSql(fake.statements[1]?.sql)).toContain(
      "DELETE FROM support_learned_variants WHERE variant NOT IN",
    );
    expect(fake.statements[1]?.params).toEqual([500]);
  });

  it("loads active learned variants within the bounded limit", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          variant: "hamburguezas",
          canonical: "hamburguesa",
          frequency: 4,
          accepted_count: 3,
          confidence: 0.75,
          updated_at: NOW_EPOCH,
          expires_at: EXPIRES_EPOCH,
        },
      ],
    }));

    const repository = new D1SupportFeedbackRepository(fake.db);

    const learned = await repository.loadLearnedVariants({ now: NOW, limit: 9999 });

    expect(learned).toEqual([
      {
        variant: "hamburguezas",
        canonical: "hamburguesa",
        frequency: 4,
        acceptedCount: 3,
        confidence: 0.75,
        updatedAt: NOW,
        expiresAt: EXPIRES,
      },
    ]);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "FROM support_learned_variants WHERE expires_at > ? ORDER BY variant LIMIT ?",
    );
    expect(fake.statements[0]?.params).toEqual([NOW_EPOCH, 500]);
  });

  it("purges expired feedback, offers and learned variants", async () => {
    const changesByTable = new Map([
      ["support_feedback_events", 2],
      ["support_suggestion_offers", 3],
      ["support_learned_variants", 4],
    ]);

    const fake = new FakeD1Database(({ sql }) => {
      const table = [...changesByTable.keys()].find((name) => sql.includes(`FROM ${name}`));

      return {
        run: { success: true, changes: table === undefined ? 0 : changesByTable.get(table) },
      };
    });

    const repository = new D1SupportFeedbackRepository(fake.db);

    const purged = await repository.deleteExpired(NOW);

    expect(purged).toEqual({ events: 2, offers: 3, variants: 4 });
    expect(fake.statements.map((entry) => normalizeSql(entry.sql))).toEqual([
      "DELETE FROM support_feedback_events WHERE expires_at <= ?",
      "DELETE FROM support_suggestion_offers WHERE expires_at <= ?",
      "DELETE FROM support_learned_variants WHERE expires_at <= ?",
    ]);
    expect(fake.statements.every((entry) => entry.params[0] === NOW_EPOCH)).toBe(true);
  });
});
