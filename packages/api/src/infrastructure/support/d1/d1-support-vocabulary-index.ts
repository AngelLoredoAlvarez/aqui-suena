import {
  foldForMatch,
  phoneticToken,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  buildSupportVocabularyEntries,
  SUPPORT_VOCABULARY_CANDIDATE_LIMIT,
  SUPPORT_VOCABULARY_MAX_BUSINESS_NAMES,
  SUPPORT_VOCABULARY_MAX_TERMS,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

type BusinessRow = {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  category_other: string | null;
  subcategory_other: string | null;
  hidden_at: number | null;
};

type NamedRow = {
  name: string;
  description: string | null;
};

type TermRow = {
  term: string;
};

type BusinessNameRow = {
  name: string;
};

type BusinessIdRow = {
  id: string;
};

const CANDIDATE_SQL = `SELECT DISTINCT t.term
  FROM support_vocabulary_terms t
  JOIN businesses b ON b.id = t.business_id
  WHERE b.hidden_at IS NULL
    AND (
      t.term = ?
      OR t.phonetic = ?
      OR t.phonetic_tail = ?
      OR t.phonetic = ?
      OR t.phonetic_prefix = ?
    )
  ORDER BY t.term
  LIMIT ?`;

const LOAD_TERMS_SQL = `SELECT DISTINCT t.term
  FROM support_vocabulary_terms t
  JOIN businesses b ON b.id = t.business_id
  WHERE b.hidden_at IS NULL
  ORDER BY t.term
  LIMIT ?`;

const LOAD_BUSINESS_NAMES_SQL = `SELECT name
  FROM businesses
  WHERE hidden_at IS NULL
  ORDER BY name
  LIMIT ?`;

const INSERT_CHUNK_SIZE = 16;

export const SUPPORT_VOCABULARY_BACKFILL_DEFAULT_LIMIT = 25;
export const SUPPORT_VOCABULARY_BACKFILL_MAX_LIMIT = 50;

type BackfillBatchResult = {
  readonly businesses: number;
  readonly terms: number;
  readonly nextCursor: string | null;
};

function boundedCandidateLimit(limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit)) {
    return SUPPORT_VOCABULARY_CANDIDATE_LIMIT;
  }

  return Math.max(1, Math.min(Math.trunc(limit), SUPPORT_VOCABULARY_CANDIDATE_LIMIT));
}

function boundedBackfillLimit(limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit)) {
    return SUPPORT_VOCABULARY_BACKFILL_DEFAULT_LIMIT;
  }

  return Math.max(1, Math.min(Math.trunc(limit), SUPPORT_VOCABULARY_BACKFILL_MAX_LIMIT));
}

function insertStatements(
  db: D1Database,
  businessId: string,
  entries: ReturnType<typeof buildSupportVocabularyEntries>,
): D1PreparedStatement[] {
  const statements: D1PreparedStatement[] = [];

  for (let offset = 0; offset < entries.length; offset += INSERT_CHUNK_SIZE) {
    const chunk = entries.slice(offset, offset + INSERT_CHUNK_SIZE);

    const placeholders = chunk.map(() => "(?, ?, ?, ?, ?)").join(", ");

    const params = chunk.flatMap((entry) => [
      businessId,
      entry.term,
      entry.phonetic,
      entry.phoneticPrefix,
      entry.phoneticTail,
    ]);

    statements.push(
      db
        .prepare(
          `INSERT INTO support_vocabulary_terms
            (business_id, term, phonetic, phonetic_prefix, phonetic_tail)
          VALUES ${placeholders}`,
        )
        .bind(...params),
    );
  }

  return statements;
}

function textValues(values: readonly (string | null)[]): string[] {
  return values.filter((value): value is string => typeof value === "string" && value.length > 0);
}

export class D1SupportVocabularyIndex {
  constructor(private readonly db: D1Database) {}

  async hasEntries(): Promise<boolean> {
    const result = await this.db
      .prepare(
        `SELECT t.term
        FROM support_vocabulary_terms t
        JOIN businesses b ON b.id = t.business_id
        WHERE b.hidden_at IS NULL
        LIMIT 1`,
      )
      .all();

    return result.results.some((raw) => typeof (raw as TermRow).term === "string");
  }

  async candidates(term: string, limit?: number): Promise<string[]> {
    const normalized = foldForMatch(term);

    if (normalized.length === 0) {
      return [];
    }

    const phonetic = phoneticToken(normalized);
    const prefix = phonetic.slice(0, 3);
    const tail = phonetic.slice(1);

    const result = await this.db
      .prepare(CANDIDATE_SQL)
      .bind(normalized, phonetic, phonetic, tail, prefix, boundedCandidateLimit(limit))
      .all();

    return result.results
      .map((raw) => (raw as TermRow).term)
      .filter((value): value is string => typeof value === "string");
  }

  async loadVocabulary(): Promise<SupportVocabulary | null> {
    const [termResult, nameResult] = await Promise.all([
      this.db.prepare(LOAD_TERMS_SQL).bind(SUPPORT_VOCABULARY_MAX_TERMS).all(),
      this.db.prepare(LOAD_BUSINESS_NAMES_SQL).bind(SUPPORT_VOCABULARY_MAX_BUSINESS_NAMES).all(),
    ]);

    const terms = termResult.results
      .map((raw) => (raw as TermRow).term)
      .filter((value): value is string => typeof value === "string");

    if (terms.length === 0) {
      return null;
    }

    const businessNames: string[] = [];
    const seen = new Set<string>();

    for (const raw of nameResult.results) {
      const name = (raw as BusinessNameRow).name;

      if (typeof name !== "string") {
        continue;
      }

      const normalized = foldForMatch(name);

      if (normalized.length === 0 || seen.has(normalized)) {
        continue;
      }

      seen.add(normalized);
      businessNames.push(normalized);

      if (businessNames.length >= SUPPORT_VOCABULARY_MAX_BUSINESS_NAMES) {
        break;
      }
    }

    return { terms: new Set(terms), businessNames };
  }

  async syncBusiness(businessId: string): Promise<number> {
    const business = await this.db
      .prepare(
        `SELECT id, name, category, subcategory, category_other, subcategory_other, hidden_at
        FROM businesses
        WHERE id = ?`,
      )
      .bind(businessId)
      .first();

    if (business === null) {
      await this.removeBusiness(businessId);

      return 0;
    }

    const row = business as BusinessRow;

    if (row.hidden_at !== null) {
      await this.removeBusiness(businessId);

      return 0;
    }

    const [productResult, serviceResult] = await Promise.all([
      this.db
        .prepare("SELECT name, description FROM products WHERE business_id = ? ORDER BY id")
        .bind(businessId)
        .all(),
      this.db
        .prepare("SELECT name, description FROM services WHERE business_id = ? ORDER BY id")
        .bind(businessId)
        .all(),
    ]);

    const products = productResult.results as NamedRow[];
    const services = serviceResult.results as NamedRow[];

    const entries = buildSupportVocabularyEntries({
      productNames: products.map((product) => product.name),
      productDescriptions: textValues(products.map((product) => product.description)),
      serviceNames: services.map((service) => service.name),
      serviceDescriptions: textValues(services.map((service) => service.description)),
      categoryNames: textValues([
        row.category,
        row.subcategory,
        row.category_other,
        row.subcategory_other,
      ]),
      businessNames: [row.name],
    });

    await this.db.batch([
      this.db
        .prepare("DELETE FROM support_vocabulary_terms WHERE business_id = ?")
        .bind(businessId),
      ...insertStatements(this.db, businessId, entries),
    ]);

    return entries.length;
  }

  async removeBusiness(businessId: string): Promise<void> {
    await this.db
      .prepare("DELETE FROM support_vocabulary_terms WHERE business_id = ?")
      .bind(businessId)
      .run();
  }

  async rebuildBatch(
    options: { readonly limit?: number; readonly cursor?: string } = {},
  ): Promise<BackfillBatchResult> {
    const limit = boundedBackfillLimit(options.limit);

    const cursor = options.cursor;

    const result =
      cursor === undefined
        ? await this.db
            .prepare("SELECT id FROM businesses ORDER BY id LIMIT ?")
            .bind(limit + 1)
            .all()
        : await this.db
            .prepare("SELECT id FROM businesses WHERE id > ? ORDER BY id LIMIT ?")
            .bind(cursor, limit + 1)
            .all();

    const ids = result.results
      .map((raw) => (raw as BusinessIdRow).id)
      .filter((id): id is string => typeof id === "string");

    const hasMore = ids.length > limit;

    const batchIds = ids.slice(0, limit);

    let businesses = 0;
    let terms = 0;

    for (const id of batchIds) {
      const count = await this.syncBusiness(id);

      if (count > 0) {
        businesses += 1;
        terms += count;
      }
    }

    const lastId = batchIds.at(-1);

    return {
      businesses,
      terms,
      nextCursor: hasMore && lastId !== undefined ? lastId : null,
    };
  }

  async rebuildAll(): Promise<{ businesses: number; terms: number }> {
    let businesses = 0;
    let terms = 0;
    let cursor: string | undefined;

    while (true) {
      const batch = await this.rebuildBatch({
        limit: SUPPORT_VOCABULARY_BACKFILL_MAX_LIMIT,
        ...(cursor === undefined ? {} : { cursor }),
      });

      businesses += batch.businesses;
      terms += batch.terms;

      if (batch.nextCursor === null) {
        return { businesses, terms };
      }

      cursor = batch.nextCursor;
    }
  }
}
