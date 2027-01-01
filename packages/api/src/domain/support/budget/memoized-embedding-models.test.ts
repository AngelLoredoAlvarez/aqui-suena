import type { EmbeddingModel } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import {
  EMBEDDING_CACHE_TTL_MS,
  EmbeddingVectorCache,
  MemoizedEmbeddingModel,
  MemoizedMediaEmbeddingModel,
  MemoizedScopeEmbedding,
} from "@aqui-suena/api/domain/support/budget/memoized-embedding-models";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { ScopeEmbedding } from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import { describe, expect, it, vi } from "vitest";

function vectorFor(text: string): number[] {
  return [text.length, text.charCodeAt(0) ?? 0];
}

describe("MemoizedEmbeddingModel", () => {
  it("reuses a vector for the same text without calling the inner model again", async () => {
    const inner: EmbeddingModel = {
      model: "bge",
      embed: vi.fn(async (texts: string[]) => texts.map(vectorFor)),
    };
    const model = new MemoizedEmbeddingModel(inner);

    expect(await model.embed(["hola"])).toEqual([vectorFor("hola")]);
    expect(await model.embed(["hola"])).toEqual([vectorFor("hola")]);
    expect(inner.embed).toHaveBeenCalledTimes(1);
  });

  it("embeds only the missing texts of a mixed batch and keeps the order", async () => {
    const inner: EmbeddingStub = {
      model: "bge",
      embed: vi.fn(async (texts: string[]) => texts.map(vectorFor)),
    };
    const model = new MemoizedEmbeddingModel(inner);

    await model.embed(["uno"]);
    const result = await model.embed(["uno", "dos"]);

    expect(result).toEqual([vectorFor("uno"), vectorFor("dos")]);
    expect(inner.embed).toHaveBeenLastCalledWith(["dos"]);
  });

  it("embeds a duplicated text within one batch only once", async () => {
    const inner: EmbeddingModel = {
      model: "bge",
      embed: vi.fn(async (texts: string[]) => texts.map(vectorFor)),
    };
    const model = new MemoizedEmbeddingModel(inner);

    const result = await model.embed(["igual", "igual"]);

    expect(result).toEqual([vectorFor("igual"), vectorFor("igual")]);
    expect(inner.embed).toHaveBeenCalledWith(["igual"]);
  });

  it("reloads after the cache window", async () => {
    let now = 1_000;
    const cache = new EmbeddingVectorCache({ now: () => now });
    const inner: EmbeddingModel = {
      model: "bge",
      embed: vi.fn(async (texts: string[]) => texts.map(vectorFor)),
    };
    const model = new MemoizedEmbeddingModel(inner, cache);

    await model.embed(["hola"]);
    now += EMBEDDING_CACHE_TTL_MS;
    await model.embed(["hola"]);

    expect(inner.embed).toHaveBeenCalledTimes(2);
  });
});

describe("MemoizedMediaEmbeddingModel", () => {
  it("reuses the query vector and never caches documents or images", async () => {
    const inner: MediaEmbeddingModel = {
      model: "media-embed",
      embedDocument: vi.fn(async (_input: MediaDocumentEmbeddingInput) => [1]),
      embedQuery: vi.fn(async (text: string) => vectorFor(text)),
      embedImage: vi.fn(async (_image: MediaEmbeddingImage) => [2]),
    };
    const model = new MemoizedMediaEmbeddingModel(inner);

    expect(await model.embedQuery("horario")).toEqual(vectorFor("horario"));
    expect(await model.embedQuery("horario")).toEqual(vectorFor("horario"));
    expect(inner.embedQuery).toHaveBeenCalledTimes(1);

    await model.embedDocument({ title: "t", text: "doc" });
    await model.embedDocument({ title: "t", text: "doc" });

    expect(inner.embedDocument).toHaveBeenCalledTimes(2);
  });
});

describe("MemoizedScopeEmbedding", () => {
  it("shares the query cache with the media query embedding", async () => {
    const cache = new EmbeddingVectorCache();
    const scopeInner: ScopeEmbedding = {
      embed: vi.fn(async (texts: string[]) => texts.map(vectorFor)),
    };
    const mediaInner: MediaEmbeddingModel = {
      model: "media-embed",
      embedDocument: vi.fn(async () => [1]),
      embedQuery: vi.fn(async (text: string) => vectorFor(text)),
      embedImage: vi.fn(async () => [2]),
    };
    const scope = new MemoizedScopeEmbedding(scopeInner, "media-embed", cache);
    const media = new MemoizedMediaEmbeddingModel(mediaInner, cache);

    await scope.embed(["hola"]);
    await media.embedQuery("hola");

    expect(scopeInner.embed).toHaveBeenCalledTimes(1);
    expect(mediaInner.embedQuery).not.toHaveBeenCalled();
  });
});

type EmbeddingStub = EmbeddingModel;
