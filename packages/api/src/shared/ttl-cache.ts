export type TtlCacheOptions = {
  readonly ttlMs: number;
  readonly now?: () => number;
};

export class TtlCache<T> {
  private readonly entries = new Map<string, { promise: Promise<T>; expiresAt: number }>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(options: TtlCacheOptions) {
    this.ttlMs = options.ttlMs;
    this.now = options.now ?? Date.now;
  }

  getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key);

    if (entry !== undefined && entry.expiresAt > this.now()) {
      return entry.promise;
    }

    const promise = load();
    const created = { promise, expiresAt: this.now() + this.ttlMs };

    this.entries.set(key, created);

    promise.catch(() => {
      if (this.entries.get(key) === created) this.entries.delete(key);
    });

    return promise;
  }
}
