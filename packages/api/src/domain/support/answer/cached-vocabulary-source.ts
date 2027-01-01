import type {
  SupportVocabulary,
  SupportVocabularySource,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { TtlCache } from "@aqui-suena/api/shared/ttl-cache";

export const VOCABULARY_CACHE_TTL_MS = 30_000;

export class CachedSupportVocabularySource implements SupportVocabularySource {
  private readonly cache: TtlCache<SupportVocabulary>;

  constructor(
    private readonly inner: SupportVocabularySource,
    options: { readonly ttlMs?: number; readonly now?: () => number } = {},
  ) {
    this.cache = new TtlCache({
      ttlMs: options.ttlMs ?? VOCABULARY_CACHE_TTL_MS,
      ...(options.now === undefined ? {} : { now: options.now }),
    });
  }

  load(): Promise<SupportVocabulary> {
    return this.cache.getOrLoad("vocabulary", () => this.inner.load());
  }
}
