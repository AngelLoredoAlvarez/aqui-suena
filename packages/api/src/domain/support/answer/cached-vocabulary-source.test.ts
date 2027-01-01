import {
  CachedSupportVocabularySource,
  VOCABULARY_CACHE_TTL_MS,
} from "@aqui-suena/api/domain/support/answer/cached-vocabulary-source";
import type {
  SupportVocabulary,
  SupportVocabularySource,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it, vi } from "vitest";

const EMPTY: SupportVocabulary = { terms: new Set(), businessNames: [] };

describe("CachedSupportVocabularySource", () => {
  it("loads the vocabulary once while the entry is fresh", async () => {
    const inner: SupportVocabularySource = { load: vi.fn().mockResolvedValue(EMPTY) };
    let now = 1_000;
    const source = new CachedSupportVocabularySource(inner, { now: () => now });

    await source.load();
    now += VOCABULARY_CACHE_TTL_MS - 1;
    await source.load();

    expect(inner.load).toHaveBeenCalledTimes(1);
  });

  it("reloads after the cache window", async () => {
    const inner: SupportVocabularySource = { load: vi.fn().mockResolvedValue(EMPTY) };
    let now = 1_000;
    const source = new CachedSupportVocabularySource(inner, { now: () => now });

    await source.load();
    now += VOCABULARY_CACHE_TTL_MS;
    await source.load();

    expect(inner.load).toHaveBeenCalledTimes(2);
  });
});
