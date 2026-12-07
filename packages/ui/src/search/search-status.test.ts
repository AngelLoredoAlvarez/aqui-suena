import type { BusinessSearchItem } from "@aqui-suena/api/client";
import { en } from "@aqui-suena/ui/i18n/locales";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import { describe, expect, it } from "vitest";

function item(match: BusinessSearchItem["match"]): BusinessSearchItem {
  return { match } as BusinessSearchItem;
}

describe("buildSearchStatus", () => {
  it("shows the error state", () => {
    expect(
      buildSearchStatus({
        dictionary: en,
        results: [],
        isError: true,
      }),
    ).toBe("Search failed. Try again.");
  });

  it("shows the empty state", () => {
    expect(
      buildSearchStatus({
        dictionary: en,
        results: [],
        isError: false,
      }),
    ).toBe("0 businesses found");
  });

  it("shows the count and the source", () => {
    expect(
      buildSearchStatus({
        dictionary: en,
        results: [item("name")],
        isError: false,
      }),
    ).toBe("1 business · name matches · paid plans first");
  });

  it("shows the category label when a filter is active", () => {
    expect(
      buildSearchStatus({
        dictionary: en,
        results: [item("category")],
        categoryLabel: "Hardware",
        isError: false,
      }),
    ).toBe("1 business · category Hardware · paid plans first");
  });

  it("shows a mixed source", () => {
    expect(
      buildSearchStatus({
        dictionary: en,
        results: [item("name"), item("product")],
        isError: false,
      }),
    ).toBe("2 businesses · matches · paid plans first");
  });
});
