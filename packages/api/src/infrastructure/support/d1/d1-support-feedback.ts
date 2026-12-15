import {
  DEFAULT_SUPPORT_FEEDBACK_POLICY,
  type SupportFeedbackAggregate,
  type SupportFeedbackEvent,
  type SupportFeedbackPurgeCounts,
  type SupportFeedbackRepository,
  type SupportLearnedVariant,
  type SupportSuggestionOffer,
} from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";

const EVENT_COLUMNS = "id, kind, variant, canonical, created_at, expires_at";
const OFFER_COLUMNS = "id, conversation_id, variant, canonical, query, created_at, expires_at";
const EVENT_CHUNK_SIZE = 16;
const OFFER_CHUNK_SIZE = 8;

type OfferRow = {
  id: string;
  conversation_id: string;
  variant: string;
  canonical: string;
  query: string;
  created_at: number;
  expires_at: number;
};

type AggregateRow = {
  variant: string;
  canonical: string;
  unresolved_count: number;
  accepted_count: number;
};

type LearnedRow = {
  variant: string;
  canonical: string;
  frequency: number;
  accepted_count: number;
  confidence: number;
  updated_at: number;
  expires_at: number;
};

function boundedLimit(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_SUPPORT_FEEDBACK_POLICY.maxLearnedVariants;
  }

  return Math.max(
    1,
    Math.min(Math.trunc(value), DEFAULT_SUPPORT_FEEDBACK_POLICY.maxLearnedVariants),
  );
}

function recordStatements(
  db: D1Database,
  events: readonly SupportFeedbackEvent[],
): D1PreparedStatement[] {
  const statements: D1PreparedStatement[] = [];

  for (let offset = 0; offset < events.length; offset += EVENT_CHUNK_SIZE) {
    const chunk = events.slice(offset, offset + EVENT_CHUNK_SIZE);

    const placeholders = chunk.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");

    const params = chunk.flatMap((event) => [
      event.id,
      event.kind,
      event.variant,
      event.canonical,
      toEpoch(event.createdAt),
      toEpoch(event.expiresAt),
    ]);

    statements.push(
      db
        .prepare(
          `INSERT INTO support_feedback_events (${EVENT_COLUMNS})
          VALUES ${placeholders}`,
        )
        .bind(...params),
    );
  }

  return statements;
}

function offerStatements(
  db: D1Database,
  offers: readonly SupportSuggestionOffer[],
): D1PreparedStatement[] {
  const statements: D1PreparedStatement[] = [];

  for (let offset = 0; offset < offers.length; offset += OFFER_CHUNK_SIZE) {
    const chunk = offers.slice(offset, offset + OFFER_CHUNK_SIZE);

    const placeholders = chunk.map(() => "(?, ?, ?, ?, ?, ?, ?)").join(", ");

    const params = chunk.flatMap((offer) => [
      offer.id,
      offer.conversationId,
      offer.variant,
      offer.canonical,
      offer.query,
      toEpoch(offer.createdAt),
      toEpoch(offer.expiresAt),
    ]);

    statements.push(
      db
        .prepare(
          `INSERT INTO support_suggestion_offers (${OFFER_COLUMNS})
          VALUES ${placeholders}`,
        )
        .bind(...params),
    );
  }

  return statements;
}

export class D1SupportFeedbackRepository implements SupportFeedbackRepository {
  constructor(private readonly db: D1Database) {}

  async recordEvents(events: readonly SupportFeedbackEvent[]): Promise<void> {
    if (events.length === 0) {
      return;
    }

    await this.db.batch(recordStatements(this.db, events));
  }

  async replacePendingOffers(input: {
    readonly conversationId: string;
    readonly offers: readonly SupportSuggestionOffer[];
  }): Promise<void> {
    const deleteOffers = this.db
      .prepare("DELETE FROM support_suggestion_offers WHERE conversation_id = ?")
      .bind(input.conversationId);

    await this.db.batch([deleteOffers, ...offerStatements(this.db, input.offers)]);
  }

  async takePendingOffers(input: {
    readonly conversationId: string;
    readonly now: Date;
  }): Promise<readonly SupportSuggestionOffer[]> {
    const result = await this.db
      .prepare(
        `SELECT ${OFFER_COLUMNS}
        FROM support_suggestion_offers
        WHERE conversation_id = ? AND expires_at > ?
        ORDER BY created_at ASC, id ASC`,
      )
      .bind(input.conversationId, toEpoch(input.now))
      .all();

    await this.db
      .prepare("DELETE FROM support_suggestion_offers WHERE conversation_id = ?")
      .bind(input.conversationId)
      .run();

    return result.results.map((raw) => this.mapOffer(raw as OfferRow));
  }

  async listAggregates(input: {
    readonly now: Date;
    readonly limit: number;
  }): Promise<readonly SupportFeedbackAggregate[]> {
    const limit = Number.isFinite(input.limit) ? Math.max(1, Math.trunc(input.limit)) : 500;

    const result = await this.db
      .prepare(
        `SELECT variant, canonical,
          SUM(CASE WHEN kind = 'unresolved' THEN 1 ELSE 0 END) AS unresolved_count,
          SUM(CASE WHEN kind = 'accepted_correction' THEN 1 ELSE 0 END) AS accepted_count
        FROM support_feedback_events
        WHERE expires_at > ?
        GROUP BY variant, canonical
        ORDER BY variant, canonical
        LIMIT ?`,
      )
      .bind(toEpoch(input.now), limit)
      .all();

    return result.results.map((raw) => {
      const row = raw as AggregateRow;

      return {
        variant: row.variant,
        canonical: row.canonical,
        unresolvedCount: Number(row.unresolved_count ?? 0),
        acceptedCount: Number(row.accepted_count ?? 0),
      };
    });
  }

  async upsertLearnedVariants(input: {
    readonly now: Date;
    readonly entries: readonly SupportLearnedVariant[];
    readonly limit: number;
  }): Promise<void> {
    if (input.entries.length === 0) {
      return;
    }

    const limit = boundedLimit(input.limit);

    const upserts = input.entries.map((entry) =>
      this.db
        .prepare(
          `INSERT INTO support_learned_variants
            (variant, canonical, frequency, accepted_count, confidence, updated_at, expires_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(variant) DO UPDATE SET
            canonical = excluded.canonical,
            frequency = excluded.frequency,
            accepted_count = excluded.accepted_count,
            confidence = excluded.confidence,
            updated_at = excluded.updated_at,
            expires_at = excluded.expires_at`,
        )
        .bind(
          entry.variant,
          entry.canonical,
          entry.frequency,
          entry.acceptedCount,
          entry.confidence,
          toEpoch(entry.updatedAt),
          toEpoch(entry.expiresAt),
        ),
    );

    const trim = this.db
      .prepare(
        `DELETE FROM support_learned_variants
        WHERE variant NOT IN (
          SELECT variant FROM support_learned_variants
          ORDER BY updated_at DESC, variant ASC
          LIMIT ?
        )`,
      )
      .bind(limit);

    await this.db.batch([...upserts, trim]);
  }

  async loadLearnedVariants(input: {
    readonly now: Date;
    readonly limit: number;
  }): Promise<readonly SupportLearnedVariant[]> {
    const result = await this.db
      .prepare(
        `SELECT variant, canonical, frequency, accepted_count, confidence, updated_at, expires_at
        FROM support_learned_variants
        WHERE expires_at > ?
        ORDER BY variant
        LIMIT ?`,
      )
      .bind(toEpoch(input.now), boundedLimit(input.limit))
      .all();

    return result.results.map((raw) => this.mapLearned(raw as LearnedRow));
  }

  async deleteExpired(now: Date): Promise<SupportFeedbackPurgeCounts> {
    const epoch = toEpoch(now);

    const events = await this.db
      .prepare("DELETE FROM support_feedback_events WHERE expires_at <= ?")
      .bind(epoch)
      .run();

    const offers = await this.db
      .prepare("DELETE FROM support_suggestion_offers WHERE expires_at <= ?")
      .bind(epoch)
      .run();

    const variants = await this.db
      .prepare("DELETE FROM support_learned_variants WHERE expires_at <= ?")
      .bind(epoch)
      .run();

    return {
      events: events.meta.changes,
      offers: offers.meta.changes,
      variants: variants.meta.changes,
    };
  }

  private mapOffer(row: OfferRow): SupportSuggestionOffer {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      variant: row.variant,
      canonical: row.canonical,
      query: row.query,
      createdAt: fromEpoch(row.created_at) ?? new Date(0),
      expiresAt: fromEpoch(row.expires_at) ?? new Date(0),
    };
  }

  private mapLearned(row: LearnedRow): SupportLearnedVariant {
    return {
      variant: row.variant,
      canonical: row.canonical,
      frequency: Number(row.frequency),
      acceptedCount: Number(row.accepted_count),
      confidence: Number(row.confidence),
      updatedAt: fromEpoch(row.updated_at) ?? new Date(0),
      expiresAt: fromEpoch(row.expires_at) ?? new Date(0),
    };
  }
}
