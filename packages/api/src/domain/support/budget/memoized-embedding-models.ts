import type { EmbeddingModel } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { ScopeEmbedding } from "@aqui-suena/api/domain/support/scope/support-scope-gate";

export const EMBEDDING_CACHE_TTL_MS = 60_000;

export type EmbeddingCacheOptions = {
  readonly ttlMs?: number;
  readonly now?: () => number;
};

export class EmbeddingVectorCache {
  private readonly entries = new Map<string, { vector: number[]; expiresAt: number }>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(options: EmbeddingCacheOptions = {}) {
    this.ttlMs = options.ttlMs ?? EMBEDDING_CACHE_TTL_MS;
    this.now = options.now ?? Date.now;
  }

  get(model: string, text: string): number[] | undefined {
    const key = `${model}:${text}`;
    const entry = this.entries.get(key);

    if (entry === undefined) return undefined;

    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key);

      return undefined;
    }

    return entry.vector;
  }

  set(model: string, text: string, vector: number[]): void {
    this.entries.set(`${model}:${text}`, { vector, expiresAt: this.now() + this.ttlMs });
  }
}

async function embedWithCache(
  cache: EmbeddingVectorCache,
  model: string,
  texts: string[],
  embed: (missing: string[]) => Promise<number[][]>,
): Promise<number[][]> {
  const cached = texts.map((text) => cache.get(model, text));
  const missing: string[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < texts.length; index += 1) {
    const text = texts[index] as string;

    if (cached[index] !== undefined || seen.has(text)) continue;

    seen.add(text);
    missing.push(text);
  }

  if (missing.length > 0) {
    const vectors = await embed(missing);

    missing.forEach((text, index) => {
      const vector = vectors[index];

      if (vector !== undefined) cache.set(model, text, vector);
    });
  }

  return texts.map((text, index) => cached[index] ?? cache.get(model, text) ?? []);
}

export class MemoizedEmbeddingModel implements EmbeddingModel {
  constructor(
    private readonly inner: EmbeddingModel,
    private readonly cache: EmbeddingVectorCache = new EmbeddingVectorCache(),
  ) {}

  get model(): string {
    return this.inner.model;
  }

  embed(texts: string[]): Promise<number[][]> {
    return embedWithCache(this.cache, this.inner.model, texts, (missing) =>
      this.inner.embed(missing),
    );
  }
}

export class MemoizedMediaEmbeddingModel implements MediaEmbeddingModel {
  constructor(
    private readonly inner: MediaEmbeddingModel,
    private readonly cache: EmbeddingVectorCache = new EmbeddingVectorCache(),
  ) {}

  get model(): string {
    return this.inner.model;
  }

  embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    return this.inner.embedDocument(input);
  }

  async embedQuery(text: string): Promise<number[]> {
    const cached = this.cache.get(this.inner.model, text);

    if (cached !== undefined) return cached;

    const vector = await this.inner.embedQuery(text);

    this.cache.set(this.inner.model, text, vector);

    return vector;
  }

  embedImage(image: MediaEmbeddingImage): Promise<number[]> {
    return this.inner.embedImage(image);
  }
}

export class MemoizedScopeEmbedding implements ScopeEmbedding {
  constructor(
    private readonly inner: ScopeEmbedding,
    private readonly model: string,
    private readonly cache: EmbeddingVectorCache = new EmbeddingVectorCache(),
  ) {}

  embed(texts: string[]): Promise<number[][]> {
    return embedWithCache(this.cache, this.model, texts, (missing) => this.inner.embed(missing));
  }
}
