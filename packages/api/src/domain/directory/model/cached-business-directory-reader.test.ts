import type {
  BusinessDirectoryEntry,
  BusinessDirectoryReader,
} from "@aqui-suena/api/domain/directory/model/business-directory";
import {
  CachedBusinessDirectoryReader,
  DIRECTORY_VISIBLE_CACHE_TTL_MS,
} from "@aqui-suena/api/domain/directory/model/cached-business-directory-reader";
import { describe, expect, it, vi } from "vitest";

describe("CachedBusinessDirectoryReader", () => {
  it("reads the visible directory once while the entry is fresh", async () => {
    const entries: BusinessDirectoryEntry[] = [];
    const inner: BusinessDirectoryReader = { listVisible: vi.fn().mockResolvedValue(entries) };
    let now = 1_000;
    const reader = new CachedBusinessDirectoryReader(inner, { now: () => now });

    await reader.listVisible();
    now += DIRECTORY_VISIBLE_CACHE_TTL_MS - 1;
    await reader.listVisible();

    expect(inner.listVisible).toHaveBeenCalledTimes(1);
  });

  it("reloads after the cache window", async () => {
    const inner: BusinessDirectoryReader = { listVisible: vi.fn().mockResolvedValue([]) };
    let now = 1_000;
    const reader = new CachedBusinessDirectoryReader(inner, { now: () => now });

    await reader.listVisible();
    now += DIRECTORY_VISIBLE_CACHE_TTL_MS;
    await reader.listVisible();

    expect(inner.listVisible).toHaveBeenCalledTimes(2);
  });
});
