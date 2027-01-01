import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import {
  businessDetails,
  businessLocationDetails,
  formatSupportPrice,
  productQueryDisplayLabel,
  productQueryLabel,
  productQueryPluralDisplayLabel,
  SUPPORT_PRODUCT_LABELS,
  weeklyHours,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import { describe, expect, it } from "vitest";

function hour(day: number, openMinute: number, closeMinute: number): Hour {
  return {
    id: `hour-${day}-${openMinute}`,
    businessId: "biz-1",
    day,
    openMinute,
    closeMinute,
  };
}

describe("weeklyHours", () => {
  it("reports missing hours in both locales", () => {
    expect(weeklyHours([], "es")).toBe("no disponible");
    expect(weeklyHours([], "en")).toBe("not available");
  });

  it("groups consecutive days with the same range and lists closed days", () => {
    const hours = [
      hour(1, 540, 1080),
      hour(2, 540, 1080),
      hour(3, 540, 1080),
      hour(4, 540, 1080),
      hour(5, 540, 1080),
      hour(6, 540, 1080),
    ];

    expect(weeklyHours(hours, "es")).toBe("lun–sáb 9:00 AM–6:00 PM; cerrado dom");
    expect(weeklyHours(hours, "en")).toBe("Mon–Sat 9:00 AM–6:00 PM; closed Sun");
  });

  it("joins two ranges with a conjunction and more than two with commas", () => {
    expect(weeklyHours([hour(1, 540, 840), hour(1, 960, 1260)], "es")).toContain(
      "lun 9:00 AM–2:00 PM y 4:00 PM–9:00 PM",
    );

    expect(
      weeklyHours([hour(1, 660, 900), hour(1, 540, 600), hour(1, 1020, 1260)], "en"),
    ).toContain("Mon 9:00 AM–10:00 AM, 11:00 AM–3:00 PM, and 5:00 PM–9:00 PM");
  });

  it("merges a single-day group", () => {
    expect(weeklyHours([hour(6, 540, 900)], "es")).toBe("sáb 9:00 AM–3:00 PM; cerrado dom–vie");
  });
});

describe("productQueryLabel", () => {
  it("returns null without a query", () => {
    expect(productQueryLabel(null, "es")).toBeNull();
    expect(productQueryLabel(undefined, "en")).toBeNull();
  });

  it("prefers the display phrase, then display terms, then raw terms", () => {
    const base = { terms: ["pastel", "chocolate"], categories: [] };

    expect(productQueryLabel({ ...base, displayPhrase: "pastel de chocolate" }, "es")).toBe(
      "pastel de chocolate",
    );
    expect(productQueryLabel({ ...base, displayTerms: ["pastel", "chocolate"] }, "es")).toBe(
      "pastel chocolate",
    );
    expect(productQueryLabel(base, "es")).toBe("pastel chocolate");
    expect(productQueryLabel({ ...base, displayPhrase: "" }, "es")).toBe("pastel chocolate");
  });

  it("labels categories from the query, the translated catalog and the raw name", () => {
    expect(
      productQueryLabel(
        {
          terms: [],
          categories: [
            {
              name: "dessert",
              alternatives: ["pastel"],
              labels: { es: "postres", en: "desserts" },
            },
          ],
        },
        "es",
      ),
    ).toBe("postres");

    expect(
      productQueryLabel(
        { terms: [], categories: [{ name: "dessert", alternatives: ["pastel"] }] },
        "en",
      ),
    ).toBe("desserts");

    expect(
      productQueryLabel({ terms: [], categories: [{ name: "unknown", alternatives: [] }] }, "es"),
    ).toBe("unknown");

    expect(productQueryLabel({ terms: [], categories: [] }, "es")).toBeNull();
  });
});

describe("productQueryDisplayLabel", () => {
  it("returns null without a query or content", () => {
    expect(productQueryDisplayLabel(null, "es")).toBeNull();
    expect(productQueryDisplayLabel(undefined, "en")).toBeNull();
    expect(productQueryDisplayLabel({ terms: [], categories: [] }, "es")).toBeNull();
  });

  it("pluralizes the first Spanish term only", () => {
    expect(productQueryDisplayLabel({ terms: ["pastel", "chocolate"], categories: [] }, "es")).toBe(
      "pasteles chocolate",
    );
    expect(productQueryDisplayLabel({ terms: ["pastel", "chocolate"], categories: [] }, "en")).toBe(
      "pastel chocolate",
    );
  });

  it("joins segment labels with the locale conjunction", () => {
    const query = {
      terms: ["pastel", "refresco"],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [] },
        { terms: ["refresco"], categories: [] },
      ],
    };

    expect(productQueryDisplayLabel(query, "es")).toBe("pasteles y refrescos");
    expect(productQueryDisplayLabel(query, "en")).toBe("pastel and refresco");
  });

  it("joins three segment labels with commas", () => {
    const query = {
      terms: [],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [] },
        { terms: ["refresco"], categories: [] },
        { terms: ["taco"], categories: [] },
      ],
    };

    expect(productQueryDisplayLabel(query, "es")).toBe("pasteles, refrescos y tacos");
  });

  it("falls back to the category label for a category-only query", () => {
    const query = {
      terms: [],
      categories: [
        { name: "dessert", alternatives: ["pastel"], labels: { es: "postres", en: "desserts" } },
      ],
    };

    expect(productQueryDisplayLabel(query, "es")).toBe("postres");
  });
});

describe("productQueryPluralDisplayLabel", () => {
  it("returns null without a query or content", () => {
    expect(productQueryPluralDisplayLabel(null, "es")).toBeNull();
    expect(productQueryPluralDisplayLabel(undefined, "en")).toBeNull();
    expect(productQueryPluralDisplayLabel({ terms: [], categories: [] }, "es")).toBeNull();
  });

  it("pluralizes the head of a phrase and keeps the complement", () => {
    const query = { terms: ["pastel"], categories: [], displayPhrase: "pastel de chocolate" };

    expect(productQueryPluralDisplayLabel(query, "es")).toBe("pasteles de chocolate");
    expect(productQueryPluralDisplayLabel(query, "en")).toBe("pastel de chocolate");
  });

  it("leaves a phrase with an already plural head untouched", () => {
    expect(
      productQueryPluralDisplayLabel(
        { terms: ["pastel"], categories: [], displayPhrase: "pasteles de chocolate" },
        "es",
      ),
    ).toBe("pasteles de chocolate");
  });

  it("pluralizes a single term using Spanish plural rules", () => {
    expect(productQueryPluralDisplayLabel({ terms: ["pastel"], categories: [] }, "es")).toBe(
      "pasteles",
    );
    expect(productQueryPluralDisplayLabel({ terms: ["luz"], categories: [] }, "es")).toBe("luces");
    expect(productQueryPluralDisplayLabel({ terms: ["taco"], categories: [] }, "es")).toBe("tacos");
    expect(productQueryPluralDisplayLabel({ terms: ["taco"], categories: [] }, "en")).toBe("taco");
  });

  it("joins plural segment labels for multi-segment queries", () => {
    const query = {
      terms: ["pastel", "refresco"],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [], displayPhrase: "pastel de chocolate" },
        { terms: ["refresco"], categories: [] },
      ],
    };

    expect(productQueryPluralDisplayLabel(query, "es")).toBe("pasteles de chocolate y refrescos");
  });

  it("falls back to the category label for a category-only query", () => {
    expect(
      productQueryPluralDisplayLabel(
        {
          terms: [],
          categories: [
            {
              name: "dessert",
              alternatives: ["pastel"],
              labels: { es: "postres", en: "desserts" },
            },
          ],
        },
        "en",
      ),
    ).toBe("desserts");
  });
});

describe("formatSupportPrice", () => {
  it("formats cents as Mexican pesos", () => {
    expect(formatSupportPrice(4000)).toBe("$40.00 MXN");
    expect(formatSupportPrice(1550)).toBe("$15.50 MXN");
  });

  it("falls back to zero for non-finite values", () => {
    expect(formatSupportPrice(Number.NaN)).toBe("$0.00 MXN");
    expect(formatSupportPrice(Number.POSITIVE_INFINITY)).toBe("$0.00 MXN");
  });
});

describe("businessDetails", () => {
  const entry = {
    businessAddress: "Calle Hidalgo 214",
    businessPhone: "+525512345678",
    hours: [hour(1, 540, 900)],
    closesAt: "15:00",
  };

  it("lists address, phone and open hours", () => {
    expect(businessDetails(entry, "es", "open")).toEqual([
      "Dirección: Calle Hidalgo 214",
      "Teléfono: +525512345678",
      "Horarios: Abre hasta las 3:00 PM",
    ]);

    expect(businessDetails(entry, "en", "open")).toEqual([
      "Address: Calle Hidalgo 214",
      "Phone: +525512345678",
      "Hours: Open until 3:00 PM",
    ]);
  });

  it("omits blank contact fields", () => {
    expect(
      businessDetails({ ...entry, businessAddress: "  ", businessPhone: null }, "es", "open"),
    ).toEqual(["Horarios: Abre hasta las 3:00 PM"]);
  });

  it("reports missing closing time", () => {
    expect(businessDetails({ ...entry, closesAt: undefined }, "es", "open")).toContain(
      "Horarios: no disponible",
    );
    expect(businessDetails({ ...entry, closesAt: null }, "en", "open")).toContain(
      "Hours: not available",
    );
  });

  it("reports the requested day ranges", () => {
    expect(businessDetails(entry, "es", "day", 1)).toContain("Horarios: 9:00 AM–3:00 PM");
    expect(businessDetails(entry, "es", "day", 2)).toContain("Horarios: no disponible");
    expect(businessDetails(entry, "en", "day")).toContain("Hours: 9:00 AM–3:00 PM");
  });

  it("reports the weekly listing mode", () => {
    expect(businessDetails(entry, "es", "listing")).toContain(
      "Horarios: lun 9:00 AM–3:00 PM; cerrado dom, mar–sáb",
    );
  });
});

describe("businessLocationDetails", () => {
  it("lists the address and weekly hours", () => {
    const entry = {
      businessAddress: " Calle Hidalgo 214 ",
      businessPhone: "+525512345678",
      hours: [hour(1, 540, 900)],
    };

    expect(businessLocationDetails(entry, "es")).toEqual([
      "Dirección: Calle Hidalgo 214",
      "Horarios: lun 9:00 AM–3:00 PM; cerrado dom, mar–sáb",
    ]);
  });

  it("skips missing address and hours", () => {
    expect(
      businessLocationDetails({ businessAddress: null, businessPhone: null, hours: [] }, "en"),
    ).toEqual([]);
  });
});

describe("SUPPORT_PRODUCT_LABELS", () => {
  it("labels product and price in both locales", () => {
    expect(SUPPORT_PRODUCT_LABELS.es).toEqual({ product: "Producto", price: "Precio" });
    expect(SUPPORT_PRODUCT_LABELS.en).toEqual({ product: "Product", price: "Price" });
  });
});
