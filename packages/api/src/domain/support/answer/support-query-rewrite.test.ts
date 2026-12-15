import {
  buildSupportQueryRewritePrompt,
  parseSupportQueryRewrite,
} from "@aqui-suena/api/domain/support/answer/support-query-rewrite";
import { buildSupportVocabulary } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it } from "vitest";

const vocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Hot cakes", "Pastel de chocolate"],
  categoryNames: ["postres"],
  businessNames: ["Monchis Food", "Lonchería Sofía"],
});

function parse(text: string, originalMessage: string, originalDay: number | null = null) {
  return parseSupportQueryRewrite(text, {
    vocabulary,
    originalMessage,
    originalDay,
  });
}

function response(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    correctedQuery: "hamburguesas",
    productTerms: ["hamburguesas"],
    day: null,
    businessName: null,
    recommendation: true,
    ...overrides,
  });
}

describe("buildSupportQueryRewritePrompt", () => {
  it("requests strict JSON with the configured locale, query and vocabulary", () => {
    const prompt = buildSupportQueryRewritePrompt("hamburguezas", "es", vocabulary);

    expect(prompt.system).toContain("JSON");
    expect(prompt.system.toLowerCase()).toContain("no inventes");
    expect(prompt.system).toContain("No incluyas palabras de precio");
    expect(prompt.user).toContain("hamburguezas");
    expect(prompt.user).toContain("hamburguesa");
    expect(prompt.user).toContain("postre");
    expect(prompt.user).toContain("monchis food");
    expect(prompt.user).toContain('"locale":"es"');
  });

  it("uses the English instructions for the English locale", () => {
    const prompt = buildSupportQueryRewritePrompt("hamburguerz", "en", vocabulary);

    expect(prompt.system.toLowerCase()).toContain("do not invent");
    expect(prompt.system).toContain("Do not include price");
    expect(prompt.user).toContain('"locale":"en"');
  });
});

describe("parseSupportQueryRewrite", () => {
  it("accepts a valid strict JSON response", () => {
    expect(parse(response(), "hamburguezas por favor")).toEqual({
      correctedQuery: "hamburguesas",
      productTerms: ["hamburguesas"],
      day: null,
      businessName: null,
      recommendation: true,
    });
  });

  it("accepts JSON wrapped in text and normalizes folded values", () => {
    const parsed = parse(
      `Aquí está:\n\`\`\`json\n${response({
        correctedQuery: "Hamburguesas Clásicas",
        productTerms: ["Hamburguesa"],
      })}\n\`\`\``,
      "hamburguezas clasicas",
    );

    expect(parsed?.correctedQuery).toBe("hamburguesas clasicas");
    expect(parsed?.productTerms).toEqual(["hamburguesa"]);
  });

  it("accepts a known business name referenced by the original message", () => {
    const parsed = parse(
      response({
        correctedQuery: "monchis food hamburguesas",
        productTerms: ["hamburguesas"],
        businessName: "Monchis Food",
      }),
      "monchys food vende hamburguezas",
    );

    expect(parsed?.businessName).toBe("monchis food");
  });

  it("accepts a day that matches the original query", () => {
    const parsed = parse(
      response({ correctedQuery: "hamburguesas los domingos", day: 0 }),
      "hamburguezas los domingos",
      0,
    );

    expect(parsed?.day).toBe(0);
  });

  it("rejects malformed or incomplete JSON", () => {
    expect(parse("not-json", "hamburguezas")).toBeNull();
    expect(parse("{}", "hamburguezas")).toBeNull();
    expect(parse(response({ recommendation: "yes" }), "hamburguezas")).toBeNull();
    expect(parse(response({ productTerms: "hamburguesas" }), "hamburguezas")).toBeNull();
    expect(
      parse('{"correctedQuery":"hamburguesas"} {"correctedQuery":"tacos"}', "hamburguezas"),
    ).toBeNull();
  });

  it("rejects unknown product terms", () => {
    expect(
      parse(response({ correctedQuery: "sushi", productTerms: ["sushi"] }), "hamburguezas"),
    ).toBeNull();
  });

  it("rejects known product terms that are not grounded in the original message", () => {
    const compoundVocabulary = buildSupportVocabulary({
      productNames: ["Tacos al pastor", "Comida corrida", "Agua fresca del día"],
      categoryNames: [],
      businessNames: ["Comida Casera Riquísima"],
    });

    const originalMessage = "el viernes quiero desayunar comida corrida con agua fresca";

    const parsed = parseSupportQueryRewrite(
      JSON.stringify({
        correctedQuery: originalMessage,
        productTerms: ["tacos", "comida corrida", "agua fresca"],
        day: 5,
        businessName: null,
        recommendation: false,
      }),
      {
        vocabulary: compoundVocabulary,
        originalMessage,
        originalDay: 5,
      },
    );

    expect(parsed).toBeNull();
  });

  it("accepts grounded joined and spelling-corrected product terms", () => {
    const parsed = parse(
      response({
        correctedQuery: "hamburguesas con hot cakes",
        productTerms: ["hamburguesas", "hotcakes"],
      }),
      "hamburguezas con hot cakes",
    );

    expect(parsed?.productTerms).toEqual(["hamburguesas", "hotcakes"]);
  });

  it("rejects an invented business name", () => {
    expect(parse(response({ businessName: "Monchis Food" }), "hamburguezas")).toBeNull();
  });

  it("rejects a day that changes the original query", () => {
    expect(
      parse(response({ correctedQuery: "hamburguesas el martes", day: 2 }), "hamburguezas", 0),
    ).toBeNull();
  });

  it("rejects prices, hours, links, unsafe words and added facts", () => {
    expect(parse(response({ correctedQuery: "hamburguesas por $50" }), "hamburguezas")).toBeNull();
    expect(
      parse(response({ correctedQuery: "hamburguesas a las 3:30" }), "hamburguezas"),
    ).toBeNull();
    expect(
      parse(response({ correctedQuery: "hamburguesas https://example.test" }), "hamburguezas"),
    ).toBeNull();
    expect(
      parse(response({ correctedQuery: "hamburguesas near centro" }), "hamburguezas"),
    ).toBeNull();
    expect(parse(response({ correctedQuery: "hamburguesas mierda" }), "hamburguezas")).toBeNull();
    expect(parse(response({ correctedQuery: "hamburguesas 2x1" }), "hamburguezas")).toBeNull();
  });

  it("rejects a rewrite that drops negation", () => {
    expect(parse(response({ correctedQuery: "hamburguesas" }), "no hamburguezas")).toBeNull();

    expect(
      parse(response({ correctedQuery: "no hamburguesas" }), "no hamburguezas"),
    ).not.toBeNull();
  });

  it("rejects oversized responses", () => {
    expect(parse(response({ correctedQuery: "a".repeat(240) }), "hamburguezas")).toBeNull();
    expect(
      parse(
        response({ productTerms: Array.from({ length: 9 }, () => "hamburguesas") }),
        "hamburguezas",
      ),
    ).toBeNull();
  });
});
