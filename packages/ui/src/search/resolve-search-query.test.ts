import { en, es } from "@aqui-suena/ui/i18n/locales";
import { resolveSearchQuery } from "@aqui-suena/ui/search/resolve-search-query";
import { describe, expect, it } from "vitest";

describe("resolveSearchQuery", () => {
  it("turns a giro label into a category browse without a term", () => {
    expect(resolveSearchQuery("Ferretería", "all", es)).toEqual({
      q: "",
      category: "hardware",
      subcategory: null,
    });
  });

  it("turns a subcategory label into its parent category browse", () => {
    expect(resolveSearchQuery("dentistas", "all", es)).toEqual({
      q: "",
      category: "health",
      subcategory: "dentist",
    });
  });

  it("keeps a free-text term with the selected chip filter", () => {
    expect(resolveSearchQuery("casa", "category:food", es)).toEqual({
      q: "casa",
      category: "food",
      subcategory: null,
    });
  });

  it("browses the chip filter without a term", () => {
    expect(resolveSearchQuery("", "category:hardware", es)).toEqual({
      q: "",
      category: "hardware",
      subcategory: null,
    });
  });

  it("matches labels in the active language", () => {
    expect(resolveSearchQuery("Hardware", "all", en)).toEqual({
      q: "",
      category: "hardware",
      subcategory: null,
    });
  });

  it("ignores a blank term", () => {
    expect(resolveSearchQuery("   ", "all", es)).toEqual({
      q: "",
      category: null,
      subcategory: null,
    });
  });

  it("does not treat a business name as a label", () => {
    expect(resolveSearchQuery("Casa Rosa", "all", es)).toEqual({
      q: "Casa Rosa",
      category: null,
      subcategory: null,
    });
  });
});
