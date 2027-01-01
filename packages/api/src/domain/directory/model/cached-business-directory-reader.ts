import type {
  BusinessDirectoryEntry,
  BusinessDirectoryReader,
} from "@aqui-suena/api/domain/directory/model/business-directory";
import { TtlCache } from "@aqui-suena/api/shared/ttl-cache";

export const DIRECTORY_VISIBLE_CACHE_TTL_MS = 30_000;

export class CachedBusinessDirectoryReader implements BusinessDirectoryReader {
  private readonly cache: TtlCache<BusinessDirectoryEntry[]>;

  constructor(
    private readonly inner: BusinessDirectoryReader,
    options: { readonly ttlMs?: number; readonly now?: () => number } = {},
  ) {
    this.cache = new TtlCache({
      ttlMs: options.ttlMs ?? DIRECTORY_VISIBLE_CACHE_TTL_MS,
      ...(options.now === undefined ? {} : { now: options.now }),
    });
  }

  listVisible(): Promise<BusinessDirectoryEntry[]> {
    return this.cache.getOrLoad("visible", () => this.inner.listVisible());
  }
}
