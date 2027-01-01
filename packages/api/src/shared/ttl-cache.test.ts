import { TtlCache } from "@aqui-suena/api/shared/ttl-cache";
import { describe, expect, it } from "vitest";

describe("TtlCache", () => {
  it("returns the cached value while the entry is fresh", async () => {
    let now = 1_000;
    const cache = new TtlCache<number>({ ttlMs: 500, now: () => now });
    let loads = 0;
    const load = async () => {
      loads += 1;
      return loads;
    };

    expect(await cache.getOrLoad("key", load)).toBe(1);
    now = 1_200;
    expect(await cache.getOrLoad("key", load)).toBe(1);
    expect(loads).toBe(1);
  });

  it("reloads once the entry expires", async () => {
    let now = 1_000;
    const cache = new TtlCache<number>({ ttlMs: 500, now: () => now });
    let loads = 0;
    const load = async () => {
      loads += 1;
      return loads;
    };

    await cache.getOrLoad("key", load);
    now = 1_500;
    expect(await cache.getOrLoad("key", load)).toBe(2);
  });

  it("shares one in-flight load between concurrent callers", async () => {
    const cache = new TtlCache<number>({ ttlMs: 500 });
    let loads = 0;
    let release: (value: number) => void = () => {};
    const load = () => {
      loads += 1;
      return new Promise<number>((resolve) => {
        release = resolve;
      });
    };

    const first = cache.getOrLoad("key", load);
    const second = cache.getOrLoad("key", load);

    release(7);

    expect(await Promise.all([first, second])).toEqual([7, 7]);
    expect(loads).toBe(1);
  });

  it("drops a rejected load so the next caller retries", async () => {
    const cache = new TtlCache<number>({ ttlMs: 500 });
    let attempts = 0;

    await expect(
      cache.getOrLoad("key", async () => {
        attempts += 1;
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");

    await expect(
      cache.getOrLoad("key", async () => {
        attempts += 1;
        return 42;
      }),
    ).resolves.toBe(42);
    expect(attempts).toBe(2);
  });
});
