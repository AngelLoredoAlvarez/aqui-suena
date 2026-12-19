import {
  productQueryDisplayLabel,
  productQueryPluralDisplayLabel,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  type SupportProductCategoryGroup,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  isSpecificProductQuery,
  productQuery,
  requestsCheapestProduct,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import { correctProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-correction";
import { matchesProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import { buildSupportVocabulary } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it } from "vitest";

const dessert = {
  name: "dessert" as const,
  alternatives: expect.arrayContaining(["pastel", "flan", "chocoflan", "carlota", "pay"]),
};

describe("productQuery", () => {
  it("removes list and sell wording", () => {
    expect(productQuery("dame la lista de negocios que vendan tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
  });

  it("keeps the full product phrase", () => {
    expect(productQuery("¿Dónde hay tacos de bistek?")).toMatchObject({
      terms: ["taco", "bistek"],
      categories: [],
    });
  });

  it("folds accents and plural forms", () => {
    expect(productQuery("¿Cuánto cuestan los pasteles de chocolate?")).toMatchObject({
      terms: ["pastel", "chocolate"],
      categories: [],
    });
  });

  it("deduplicates singular and plural forms", () => {
    expect(productQuery("taco tacos")).toMatchObject({ terms: ["taco"], categories: [] });
  });

  it("detects the dessert category", () => {
    const query = productQuery("dame los negocios que vendan postres");

    expect(query.terms).toEqual([]);
    expect(query.categories).toHaveLength(1);
    expect(query.categories[0]).toMatchObject(dessert);
  });

  it("detects the dessert category in English", () => {
    expect(productQuery("which businesses sell desserts").categories).toHaveLength(1);
  });

  it("detects the dessert category with a spelling error", () => {
    expect(productQuery("postrez").categories).toHaveLength(1);
    expect(productQuery("postrez").terms).toEqual([]);
  });

  it("detects a category group supplied as data", () => {
    const groups: readonly SupportProductCategoryGroup[] = [
      ...DEFAULT_PRODUCT_CATEGORY_GROUPS,
      {
        name: "breakfast",
        labelEs: "desayunos",
        labelEn: "breakfast",
        keywords: ["desayuno", "desayunos"],
        alternatives: ["hotcakes", "huevos", "chilaquiles"],
      },
    ];

    const query = productQuery("busco desayunos", groups);

    expect(query.terms).toEqual([]);
    expect(query.categories).toHaveLength(1);
    expect(query.categories[0]).toMatchObject({
      name: "breakfast",
      alternatives: ["hotcakes", "huevos", "chilaquiles"],
    });
    expect(productQueryDisplayLabel(query, "es")).toBe("desayunos");
    expect(productQueryDisplayLabel(query, "en")).toBe("breakfast");
    expect(isSpecificProductQuery("busco desayunos", groups)).toBe(true);
  });

  it("filters price qualifiers and dedupes a missing leading letter", () => {
    expect(
      productQuery("quiero cenar amburguesas, ¿cuales son las hamburguesas más baratas?"),
    ).toMatchObject({ terms: ["hamburguesa"], categories: [] });
    expect(productQuery("hamburguesas baratas")).toMatchObject({
      terms: ["hamburguesa"],
      categories: [],
    });
  });

  it("filters English price qualifiers", () => {
    expect(productQuery("cheapest hamburgers")).toMatchObject({
      terms: ["hamburger"],
      categories: [],
    });
  });

  it("keeps original surface words separate from canonical matching terms", () => {
    const split = productQuery("hoy quiero cenar hot cakes");
    const joined = productQuery("hotcakes");

    expect(split.terms).toEqual(["hot", "cake"]);
    expect(split.displayTerms).toEqual(["hot", "cakes"]);
    expect(joined.terms).toEqual(["hotcake"]);
    expect(joined.displayTerms).toEqual(["hotcakes"]);
  });

  it("ignores generic category words", () => {
    expect(productQuery("¿Dónde hay comida?")).toMatchObject({ terms: [], categories: [] });
  });

  it("keeps a generic-looking word when it is part of a product phrase", () => {
    const query = productQuery("el viernes quiero desayunar comida corrida con agua fresca");

    expect(query.terms).toEqual(["comida", "corrida", "agua", "fresca"]);
    expect(query.displayTerms).toEqual(["comida", "corrida", "agua", "fresca"]);
    expect(query.segments).toHaveLength(2);
    expect(query.segments?.[0]?.terms).toEqual(["comida", "corrida"]);
    expect(query.segments?.[1]?.terms).toEqual(["agua", "fresca"]);
    expect(productQueryDisplayLabel(query, "es")).toBe("comida corrida y agua fresca");
    expect(productQueryDisplayLabel(query, "en")).toBe("comida corrida and agua fresca");
  });

  it("keeps only correctly normalized tokens covered by rewrite hint terms", () => {
    const query = productQuery(
      "el viernes quiero desayunar comida corrida con agua fresca",
      DEFAULT_PRODUCT_CATEGORY_GROUPS,
      {
        allowedTerms: ["comida", "agua", "aguafresca", "corrida"],
      },
    );

    expect(query.terms).toEqual(["comida", "corrida", "agua", "fresca"]);
    expect(query.displayTerms).toEqual(["comida", "corrida", "agua", "fresca"]);
    expect(query.segments).toHaveLength(2);

    const single = productQuery(
      "quiero algo rico de hamburguesas",
      DEFAULT_PRODUCT_CATEGORY_GROUPS,
      {
        allowedTerms: ["hamburguesas"],
      },
    );

    expect(single).toMatchObject({ terms: ["hamburguesa"], displayTerms: ["hamburguesas"] });
  });

  it("keeps connector words in the visible phrase while matching content terms", () => {
    const query = productQuery("Que negocios venden agua de horchata");

    expect(query.terms).toEqual(["agua", "horchata"]);
    expect(query.displayTerms).toEqual(["agua", "horchata"]);
    expect(query.displayPhrase).toBe("agua de horchata");
    expect(productQueryDisplayLabel(query, "es")).toBe("agua de horchata");
    expect(productQueryPluralDisplayLabel(query, "es")).toBe("aguas de horchata");

    const torta = productQuery("quiero una torta de milanesa");

    expect(productQueryDisplayLabel(torta, "es")).toBe("torta de milanesa");
    expect(productQueryPluralDisplayLabel(torta, "es")).toBe("tortas de milanesa");
  });

  it("pluralizes Spanish reply labels without changing query labels", () => {
    const query = productQuery("Necesito un aire acondicionado");

    expect(productQueryDisplayLabel(query, "es")).toBe("aire acondicionado");
    expect(productQueryPluralDisplayLabel(query, "es")).toBe("aires acondicionados");
    expect(productQueryPluralDisplayLabel(query, "en")).toBe("aire acondicionado");

    const compound = productQuery("quiero comida corrida con agua fresca");

    expect(productQueryPluralDisplayLabel(compound, "es")).toBe("comidas corridas y aguas frescas");

    const plural = productQuery("hoy quiero cenar hot cakes");

    expect(productQueryPluralDisplayLabel(plural, "es")).toBe("hot cakes");
  });

  it("ignores messages without product content", () => {
    expect(productQuery("hola")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("¿Dónde hay negocios abiertos?")).toMatchObject({
      terms: [],
      categories: [],
    });
  });

  it("removes desire and recommendation wording", () => {
    expect(productQuery("quiero una torta de milanesa")).toMatchObject({
      terms: ["torta", "milanesa"],
      categories: [],
    });
    expect(productQuery("quisiera una torta de milanesa")).toMatchObject({
      terms: ["torta", "milanesa"],
      categories: [],
    });
    expect(productQuery("se me antoja una torta de milanesa")).toMatchObject({
      terms: ["torta", "milanesa"],
      categories: [],
    });
    expect(productQuery("me gustaria una torta de milanesa")).toMatchObject({
      terms: ["torta", "milanesa"],
      categories: [],
    });
    expect(productQuery("recomiendame una torta de milanesa")).toMatchObject({
      terms: ["torta", "milanesa"],
      categories: [],
    });
  });

  it("treats Mexican open-now and delivery wording as filters", () => {
    expect(productQuery("que tacos estan abiertos ahorita y mandan a domicilio")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(
      productQuery("que negocios de tacos estan abiertos ahora y tienen servicio a domicilio"),
    ).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(productQuery("que tacos estan abiertos orita y envian a domicilio")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
  });

  it("removes dining wording", () => {
    expect(productQuery("quiero cenar tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(productQuery("vamos a comer tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(productQuery("quiero una cena")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("quiero desayunar tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(productQuery("quiero un desayuno")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("quiero almorzar tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
    expect(productQuery("quiero un almuerzo")).toMatchObject({ terms: [], categories: [] });
  });

  it("ignores billing wording", () => {
    expect(productQuery("quiero mi factura")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("quisiera un recibo")).toMatchObject({ terms: [], categories: [] });
  });

  it("ignores listing and calendar wording", () => {
    expect(productQuery("¿qué negocios existen?")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("lista de negocios")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("directorio de negocios")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("todos los negocios")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("¿cuáles son los negocios?")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("¿qué negocios hay el 24 de diciembre?")).toMatchObject({
      terms: [],
      categories: [],
    });
    expect(productQuery("which businesses are there?")).toMatchObject({
      terms: [],
      categories: [],
    });
    expect(productQuery("which businesses are open on December 24?")).toMatchObject({
      terms: [],
      categories: [],
    });
  });
});

describe("isSpecificProductQuery", () => {
  it("detects list questions about a product", () => {
    expect(isSpecificProductQuery("dame la lista de negocios que vendan tacos")).toBe(true);
    expect(isSpecificProductQuery("negocios con tacos")).toBe(true);
    expect(isSpecificProductQuery("lista de tacos")).toBe(true);
  });

  it("detects category questions", () => {
    expect(isSpecificProductQuery("dame los negocios que vendan postres")).toBe(true);
    expect(isSpecificProductQuery("postres")).toBe(true);
  });

  it("detects where questions and price questions", () => {
    expect(isSpecificProductQuery("¿Dónde hay tacos de bistek?")).toBe(true);
    expect(isSpecificProductQuery("¿Cuánto cuesta el pastel de chocolate?")).toBe(true);
  });

  it("detects cheapest product questions", () => {
    expect(isSpecificProductQuery("¿cuáles son las hamburguesas más baratas?")).toBe(true);
    expect(isSpecificProductQuery("hamburguesas económicas")).toBe(true);
  });

  it("detects short product queries", () => {
    expect(isSpecificProductQuery("tacos")).toBe(true);
  });

  it("detects desire and recommendation phrasing", () => {
    expect(isSpecificProductQuery("quiero una torta de milanesa")).toBe(true);
    expect(isSpecificProductQuery("quisiera una torta de milanesa")).toBe(true);
    expect(isSpecificProductQuery("se me antoja una torta de milanesa")).toBe(true);
    expect(isSpecificProductQuery("me gustaria una torta de milanesa")).toBe(true);
    expect(isSpecificProductQuery("recomiendame una torta de milanesa")).toBe(true);
  });

  it("keeps billing questions out of product search", () => {
    expect(isSpecificProductQuery("quiero mi factura")).toBe(false);
    expect(isSpecificProductQuery("quiero pagar mi suscripcion")).toBe(false);
    expect(isSpecificProductQuery("quisiera un recibo")).toBe(false);
    expect(isSpecificProductQuery("quiero mi reembolso")).toBe(false);
    expect(isSpecificProductQuery("quiero cancelar mi cuenta")).toBe(false);
  });

  it("ignores generic, operational and empty messages", () => {
    expect(isSpecificProductQuery("¿Dónde hay comida?")).toBe(false);
    expect(isSpecificProductQuery("¿Dónde hay negocios abiertos?")).toBe(false);
    expect(isSpecificProductQuery("hola")).toBe(false);
  });
});

describe("matchesProductQuery", () => {
  it("requires every specific product term", () => {
    expect(matchesProductQuery("Tacos de bistek con salsa", productQuery("tacos de bistek"))).toBe(
      true,
    );
    expect(matchesProductQuery("Taco de pastor", productQuery("tacos de bistek"))).toBe(false);
  });

  it("distinguishes the main product noun from complement mentions", () => {
    expect(matchesProductQuery("Manzanas", productQuery("manzanas"))).toBe(true);
    expect(matchesProductQuery("Pay de manzana", productQuery("manzanas"))).toBe(false);
    expect(matchesProductQuery("Pay de manzana", productQuery("pay de manzana"))).toBe(true);
    expect(matchesProductQuery("Manzanas", productQuery("pay de manzana"))).toBe(false);
  });

  it("matches singular queries against plural catalog names", () => {
    expect(matchesProductQuery("Tacos dorados", productQuery("taco"))).toBe(true);
    expect(matchesProductQuery("Galletas de nuez", productQuery("galleta de nuez"))).toBe(true);
  });

  it("folds accents and case", () => {
    expect(matchesProductQuery("PASTELES DE CHOCOLATE", productQuery("pastel de chocolate"))).toBe(
      true,
    );
  });

  it("matches joined and split product names", () => {
    expect(matchesProductQuery("Menú DESAYUNO HOT CAKES (3PZ) $30", productQuery("hotcakes"))).toBe(
      true,
    );
    expect(matchesProductQuery("HOT-DOGS", productQuery("hot dogs"))).toBe(true);
  });

  it("matches joined and split product names in both directions", () => {
    expect(matchesProductQuery("HOTCAKES", productQuery("hot cakes"))).toBe(true);
    expect(matchesProductQuery("HOT CAKES", productQuery("hotcakes"))).toBe(true);
  });

  it("matches conservative four-character typos", () => {
    expect(matchesProductQuery("Tacos de bistec", productQuery("tako"))).toBe(true);
    expect(matchesProductQuery("Café americano", productQuery("kafe"))).toBe(true);
  });

  it("matches product spelling errors", () => {
    expect(matchesProductQuery("Hamburguesa clásica", productQuery("hamburguezas"))).toBe(true);
    expect(matchesProductQuery("Menú DESAYUNO HOT CAKES (3PZ) $30", productQuery("hotkeks"))).toBe(
      true,
    );
    expect(matchesProductQuery("Milanesa napolitana", productQuery("milaneza"))).toBe(true);
  });

  it("matches a missing leading letter with price qualifiers", () => {
    expect(
      matchesProductQuery(
        "Hamburguesa clásica",
        productQuery("quiero cenar amburguesas, ¿cuales son las hamburguesas más baratas?"),
      ),
    ).toBe(true);
  });

  it("does not fuzzy-match short or unrelated terms", () => {
    expect(matchesProductQuery("Salsa verde", productQuery("sala"))).toBe(false);
    expect(matchesProductQuery("Tostadas de pollo", productQuery("torta"))).toBe(false);
    expect(matchesProductQuery("Pizza napolitana", productQuery("piza"))).toBe(false);
  });

  it("matches any dessert alternative for a category query", () => {
    const query = productQuery("postres");

    expect(
      matchesProductQuery(
        "Repostería La Dulce · Carlota Tamaño Individual · Chocoflan · Pay de Elote · Pastel de chocolate",
        query,
      ),
    ).toBe(true);
    expect(matchesProductQuery("Pollos Camperos El Gordo · Flan Napolitano", query)).toBe(true);
    expect(
      matchesProductQuery(
        "Tacos El Profe · Bistec · Barbacoa · Pastor · Chorizo · Volcanes",
        query,
      ),
    ).toBe(false);
  });

  it("combines category and specific terms", () => {
    const query = productQuery("postres de chocolate");

    expect(matchesProductQuery("Pastel de chocolate", query)).toBe(true);
    expect(matchesProductQuery("Flan Napolitano", query)).toBe(false);
  });

  it("matches a desire-phrased query against a real catalog product", () => {
    expect(
      matchesProductQuery("Torta de milanesa", productQuery("quiero una torta de milanesa")),
    ).toBe(true);
  });

  it("returns false without a product query", () => {
    expect(matchesProductQuery("Tacos de bistek", productQuery("hola"))).toBe(false);
  });

  it("matches every segment of a compound product query", () => {
    const query = productQuery("comida corrida con agua fresca");

    expect(matchesProductQuery("Comida corrida · Agua fresca del día", query)).toBe(true);
    expect(matchesProductQuery("Comida corrida", query)).toBe(false);
    expect(matchesProductQuery("Agua fresca del día", query)).toBe(false);

    const joined = productQuery("hot cakes con agua fresca");

    expect(matchesProductQuery("Hotcakes · Agua fresca", joined)).toBe(true);
    expect(matchesProductQuery("Hotcakes", joined)).toBe(false);
  });
});

describe("correctProductQuery", () => {
  const vocabulary = buildSupportVocabulary({
    productNames: ["Hamburguesa clásica", "Hot cakes"],
    categoryNames: ["postres"],
    businessNames: ["Monchis Food"],
  });

  it("corrects product terms against the catalog vocabulary", () => {
    expect(correctProductQuery(productQuery("hamburguezas"), vocabulary).terms).toEqual([
      "hamburguesa",
    ]);
    expect(correctProductQuery(productQuery("hotkeks"), vocabulary).terms).toEqual(["hotcakes"]);
  });

  it("keeps known and unmatched terms unchanged", () => {
    expect(correctProductQuery(productQuery("hamburguesas"), vocabulary).terms).toEqual([
      "hamburguesa",
    ]);
    expect(correctProductQuery(productQuery("pizza"), vocabulary).terms).toEqual(["pizza"]);
  });

  it("keeps category queries intact", () => {
    expect(correctProductQuery(productQuery("postrez"), vocabulary).categories).toHaveLength(1);
  });
});

describe("requestsCheapestProduct", () => {
  it("detects Spanish price qualifiers", () => {
    expect(requestsCheapestProduct("hamburguesas baratas")).toBe(true);
    expect(requestsCheapestProduct("las más económicas")).toBe(true);
    expect(requestsCheapestProduct("algo barato")).toBe(true);
  });

  it("detects English price qualifiers", () => {
    expect(requestsCheapestProduct("cheapest hamburgers")).toBe(true);
    expect(requestsCheapestProduct("affordable tacos")).toBe(true);
    expect(requestsCheapestProduct("cheaper options")).toBe(true);
  });

  it("ignores messages without a price preference", () => {
    expect(requestsCheapestProduct("hamburguesas")).toBe(false);
    expect(requestsCheapestProduct("postres de chocolate")).toBe(false);
  });
});
