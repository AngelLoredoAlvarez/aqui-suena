import { es } from "@aqui-suena/ui/i18n/locales";
import {
  addRecentSearch,
  foldSearchTerm,
  loadRecentSearches,
  mergeRecentSearches,
  parseRecentSearches,
  RECENT_SEARCH_LIMIT,
  RECENT_SEARCHES_STORAGE_KEY,
  recentSearchKind,
  saveRecentSearches,
} from "@aqui-suena/ui/search/recent-searches";
import { describe, expect, it, vi } from "vitest";

describe("recent searches", () => {
  it("folds accents, case and surrounding whitespace", () => {
    expect(foldSearchTerm("  Lavandería  ")).toBe("lavanderia");
  });

  it("parses legacy string entries without a kind", () => {
    expect(
      parseRecentSearches(JSON.stringify(["Ferretería", "ferreteria", 7, "", " Casa Rosa "])),
    ).toEqual([{ term: "Ferretería" }, { term: "Casa Rosa" }]);
  });

  it("parses stored entries and keeps their kind", () => {
    expect(
      parseRecentSearches(
        JSON.stringify([
          { term: "Hardware", kind: "category" },
          { term: "Casa Rosa", kind: "name" },
          { term: "Sin tipo", kind: "other" },
        ]),
      ),
    ).toEqual([
      { term: "Hardware", kind: "category" },
      { term: "Casa Rosa", kind: "name" },
      { term: "Sin tipo" },
    ]);
  });

  it("returns an empty list for missing or malformed storage", () => {
    expect(parseRecentSearches(null)).toEqual([]);
    expect(parseRecentSearches("{")).toEqual([]);
  });

  it("moves an existing term to the front without accent duplicates", () => {
    expect(addRecentSearch([{ term: "Ferretería" }, { term: "Casa Rosa" }], "ferreteria")).toEqual([
      { term: "ferreteria" },
      { term: "Casa Rosa" },
    ]);
  });

  it("records the kind when the search runs", () => {
    expect(addRecentSearch([], "Hardware", "category")).toEqual([
      { term: "Hardware", kind: "category" },
    ]);
  });

  it("keeps a kind recorded by an earlier search", () => {
    expect(
      addRecentSearch([{ term: "Ferretería", kind: "category" }], "ferreteria", "name"),
    ).toEqual([{ term: "ferreteria", kind: "category" }]);
  });

  it("replaces a shorter prefix when the typed term grows", () => {
    expect(addRecentSearch([{ term: "casa" }], "Casa Rosa")).toEqual([{ term: "Casa Rosa" }]);
  });

  it("caps the stored list", () => {
    const next = addRecentSearch(
      ["a", "b", "c", "d", "e"].map((term) => ({ term })),
      "f",
    );

    expect(next).toHaveLength(RECENT_SEARCH_LIMIT);
    expect(next[0]).toEqual({ term: "f" });
  });

  it("classifies category labels accent- and case-insensitively", () => {
    expect(recentSearchKind("ferreteria", es)).toBe("category");
    expect(recentSearchKind("Dentistas", es)).toBe("category");
    expect(recentSearchKind("Casa Rosa", es)).toBe("name");
  });

  it("keeps the recorded terms ahead of the hydrated ones", () => {
    expect(
      mergeRecentSearches(
        [{ term: "casa", kind: "name" }],
        [
          { term: "Ferretería", kind: "category" },
          { term: "casa", kind: "category" },
        ],
      ),
    ).toEqual([
      { term: "casa", kind: "name" },
      { term: "Ferretería", kind: "category" },
    ]);
  });

  it("backfills a kind from a duplicate entry", () => {
    expect(mergeRecentSearches([{ term: "casa" }], [{ term: "casa", kind: "category" }])).toEqual([
      { term: "casa", kind: "category" },
    ]);
  });

  it("loads and saves through a store", async () => {
    const store = {
      getItem: vi.fn(async () => JSON.stringify([{ term: "casa", kind: "name" }])),
      setItem: vi.fn(async () => {}),
    };

    expect(await loadRecentSearches(store)).toEqual([{ term: "casa", kind: "name" }]);

    await saveRecentSearches(store, [
      { term: "casa", kind: "name" },
      { term: "Hardware", kind: "category" },
    ]);

    expect(store.setItem).toHaveBeenCalledWith(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify([
        { term: "casa", kind: "name" },
        { term: "Hardware", kind: "category" },
      ]),
    );
  });

  it("never throws when the store is denied", async () => {
    const store = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };

    expect(await loadRecentSearches(store)).toEqual([]);
    await expect(saveRecentSearches(store, [{ term: "casa" }])).resolves.toBeUndefined();
  });
});
