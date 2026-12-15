import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import {
  type SupportCatalogBusinessInput,
  type SupportCatalogEmbeddingIndex,
  type SupportCatalogEntryDocument,
  type SupportCatalogEntryKey,
  type SupportCatalogSource,
  type SupportCatalogStoredEntry,
  supportCatalogEntryContentHash,
  supportCatalogEntryDocuments,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import type { MediaEmbeddingModel } from "@aqui-suena/api/domain/support/media/media-embedding";

export const SUPPORT_CATALOG_BACKFILL_DEFAULT_LIMIT = 10;
export const SUPPORT_CATALOG_BACKFILL_MAX_LIMIT = 25;

export type BackfillSupportCatalogDeps = {
  readonly source: SupportCatalogSource;
  readonly index: SupportCatalogEmbeddingIndex;
  readonly embedding: MediaEmbeddingModel;
  readonly onError?: (message: string, error: unknown) => void;
};

export type BackfillSupportCatalogInput = {
  readonly limit?: number;
  readonly cursor?: string;
};

export type BackfillSupportCatalogResult = {
  readonly businesses: number;
  readonly entries: number;
  readonly embedded: number;
  readonly unchanged: number;
  readonly failed: number;
  readonly removed: number;
  readonly budgetExhausted: boolean;
  readonly nextCursor: string | null;
};

type Summary = {
  businesses: number;
  entries: number;
  embedded: number;
  unchanged: number;
  failed: number;
  removed: number;
  budgetExhausted: boolean;
};

function entryKey(kind: SupportCatalogEntryKey["kind"], targetId: string): string {
  return `${kind}:${targetId}`;
}

function normalizeLimit(value: number): number {
  if (!Number.isFinite(value)) {
    return SUPPORT_CATALOG_BACKFILL_DEFAULT_LIMIT;
  }

  return Math.min(Math.max(Math.trunc(value), 1), SUPPORT_CATALOG_BACKFILL_MAX_LIMIT);
}

export class BackfillSupportCatalog {
  constructor(private readonly deps: BackfillSupportCatalogDeps) {}

  async execute(input: BackfillSupportCatalogInput = {}): Promise<BackfillSupportCatalogResult> {
    const limit = normalizeLimit(input.limit ?? SUPPORT_CATALOG_BACKFILL_DEFAULT_LIMIT);

    const page = await this.deps.source.listVisibleBusinesses({
      limit,
      ...(input.cursor === undefined || input.cursor.length === 0 ? {} : { cursor: input.cursor }),
    });

    const summary: Summary = {
      businesses: 0,
      entries: 0,
      embedded: 0,
      unchanged: 0,
      failed: 0,
      removed: 0,
      budgetExhausted: false,
    };

    let lastCompletedId = input.cursor;

    for (const business of page.businesses) {
      summary.businesses += 1;

      const completed = await this.processBusiness(business, summary);

      if (!completed) {
        return {
          ...summary,
          nextCursor:
            lastCompletedId === undefined || lastCompletedId.length === 0 ? null : lastCompletedId,
        };
      }

      lastCompletedId = business.id;
    }

    return { ...summary, nextCursor: page.nextCursor };
  }

  private async processBusiness(
    business: SupportCatalogBusinessInput,
    summary: Summary,
  ): Promise<boolean> {
    const documents = supportCatalogEntryDocuments(business);
    const existing = await this.deps.index.listByBusiness(business.id);

    const existingByKey = new Map(
      existing.map((entry) => [entryKey(entry.kind, entry.targetId), entry] as const),
    );

    const desiredKeys = new Set<string>();
    const upsert: SupportCatalogStoredEntry[] = [];
    const remove = new Map<string, SupportCatalogEntryKey>();

    const markRemove = (key: SupportCatalogEntryKey): void => {
      remove.set(entryKey(key.kind, key.targetId), key);
    };

    for (const document of documents) {
      summary.entries += 1;

      const key = entryKey(document.kind, document.targetId);
      desiredKeys.add(key);

      const existingEntry = existingByKey.get(key);

      const contentHash = await supportCatalogEntryContentHash({
        kind: document.kind,
        targetId: document.targetId,
        businessId: document.businessId,
        document: document.document,
        embeddingModel: this.deps.embedding.model,
      });

      if (
        existingEntry !== undefined &&
        existingEntry.contentHash === contentHash &&
        existingEntry.embeddingModel === this.deps.embedding.model &&
        existingEntry.embedding.length > 0
      ) {
        summary.unchanged += 1;
        continue;
      }

      try {
        const embedding = await this.deps.embedding.embedDocument({
          title: document.title,
          text: document.document,
        });

        upsert.push({
          kind: document.kind,
          targetId: document.targetId,
          businessId: document.businessId,
          document: document.document,
          embedding,
          embeddingModel: this.deps.embedding.model,
          contentHash,
        });

        summary.embedded += 1;
      } catch (error) {
        if (existingEntry !== undefined) {
          markRemove(this.keyOf(document));
        }

        if (error instanceof AiBudgetExceededError) {
          await this.persist(upsert, remove, summary);
          summary.budgetExhausted = true;

          return false;
        }

        summary.failed += 1;
        this.report(
          `support-catalog-backfill: embedding failed for ${document.kind}:${document.targetId}`,
          error,
        );
      }
    }

    for (const entry of existing) {
      const key = entryKey(entry.kind, entry.targetId);

      if (!desiredKeys.has(key)) {
        markRemove(this.keyOf(entry));
      }
    }

    await this.persist(upsert, remove, summary);

    return true;
  }

  private async persist(
    upsert: readonly SupportCatalogStoredEntry[],
    remove: ReadonlyMap<string, SupportCatalogEntryKey>,
    summary: Summary,
  ): Promise<void> {
    if (upsert.length === 0 && remove.size === 0) {
      return;
    }

    await this.deps.index.saveChanges({
      upsert,
      remove: [...remove.values()],
    });

    summary.removed += remove.size;
  }

  private keyOf(
    entry: SupportCatalogEntryDocument | SupportCatalogEntryKey,
  ): SupportCatalogEntryKey {
    return { kind: entry.kind, targetId: entry.targetId };
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
