import {
  isSupportCategoryGuideQuestion,
  SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT,
  supportCategoryGuideReply,
} from "@aqui-suena/api/domain/support/answer/support-category-guide";
import {
  findSupportDirectoryClassification,
  type SupportDirectoryClassification,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import { describe, expect, it } from "vitest";

function classification(query: string): SupportDirectoryClassification {
  const found = findSupportDirectoryClassification(query);

  if (found === null) {
    throw new Error(`no classification for ${query}`);
  }

  return found;
}

const FOOD = classification("Busca comida");
const HARDWARE = classification("Busca ferretería");
const DENTIST = classification("dentistas");

describe("isSupportCategoryGuideQuestion", () => {
  it.each([
    "que comida hay",
    "que negocios de comida hay",
    "cuales negocios existen",
    "quienes negocios estan registrados",
    "quienes tiendas estan registrado",
    "what restaurants are there",
    "which stores exist",
    "what services is there",
  ])("recognizes %s as a category guide question", (message) => {
    expect(isSupportCategoryGuideQuestion(message)).toBe(true);
  });

  it.each([
    "",
    "hola",
    "que hay",
    "dame la lista de negocios que vendan tacos",
    "cuanto cuesta un pastel",
    "que comida hay abierta",
    "what restaurants are open",
  ])("does not treat %s as a category guide question", (message) => {
    expect(isSupportCategoryGuideQuestion(message)).toBe(false);
  });

  it("ignores surrounding whitespace", () => {
    expect(isSupportCategoryGuideQuestion("  que comida hay  ")).toBe(true);
  });
});

describe("supportCategoryGuideReply", () => {
  it("uses the generic copy when there are no offerings", () => {
    const reply = supportCategoryGuideReply({
      classification: FOOD,
      locale: "es",
      offerings: [],
    });

    expect(reply).toBe(
      "Actualmente hay negocios de comida registrados. Si me dices qué se te antoja, puedo darte información más específica.",
    );
  });

  it("uses the generic copy when every offering is blank", () => {
    const reply = supportCategoryGuideReply({
      classification: FOOD,
      locale: "en",
      offerings: [" ", ""],
    });

    expect(reply).toBe(
      "There are currently food businesses registered. If you tell me what you're craving, I can give you more specific information.",
    );
  });

  it("names one offering", () => {
    const reply = supportCategoryGuideReply({
      classification: FOOD,
      locale: "es",
      offerings: ["Tacos"],
    });

    expect(reply).toBe(
      "Actualmente hay registrados negocios que venden tacos. Si me dices qué se te antoja, puedo darte información más específica.",
    );
  });

  it("joins two offerings with the locale conjunction", () => {
    expect(
      supportCategoryGuideReply({
        classification: FOOD,
        locale: "es",
        offerings: ["Tacos", "Pasteles"],
      }),
    ).toBe(
      "Actualmente hay registrados negocios que venden tacos y pasteles. Si me dices qué se te antoja, puedo darte información más específica.",
    );

    expect(
      supportCategoryGuideReply({
        classification: HARDWARE,
        locale: "en",
        offerings: ["Nails", "Tools"],
      }),
    ).toBe(
      "There are currently registered businesses selling nails and tools. If you tell me what you need, I can give you more specific information.",
    );
  });

  it("joins three or more offerings and announces the overflow", () => {
    const reply = supportCategoryGuideReply({
      classification: DENTIST,
      locale: "es",
      offerings: ["Limpieza", "Endodoncia", "Ortodoncia", "Blanqueamiento"],
    });

    expect(reply).toBe(
      "Actualmente hay registrados negocios que ofrecen limpieza, endodoncia, ortodoncia y más. Si me dices qué servicio buscas, puedo darte información más específica.",
    );
  });

  it("announces the overflow for three and for two visible offerings", () => {
    expect(
      supportCategoryGuideReply({
        classification: HARDWARE,
        locale: "es",
        offerings: ["Acero", "Cemento", "Pintura", "Herramientas"],
      }),
    ).toContain("acero, cemento, pintura y más");

    expect(
      supportCategoryGuideReply({
        classification: HARDWARE,
        locale: "en",
        offerings: ["Steel", "Paint", "Tools", "Glue"],
      }),
    ).toContain("steel, paint, tools and more");

    expect(
      supportCategoryGuideReply({
        classification: HARDWARE,
        locale: "en",
        offerings: ["Steel", "Paint"],
      }),
    ).toBe(
      "There are currently registered businesses selling steel and paint. If you tell me what you need, I can give you more specific information.",
    );
  });

  it("deduplicates offerings case-insensitively and trims them", () => {
    const reply = supportCategoryGuideReply({
      classification: FOOD,
      locale: "es",
      offerings: [" Tacos ", "tacos", "TACOS", "Pozole"],
    });

    expect(reply).toContain("tacos y pozole");
  });

  it("keeps the limit of visible offerings aligned with the shared contract", () => {
    expect(SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT).toBe(4);

    const reply = supportCategoryGuideReply({
      classification: FOOD,
      locale: "es",
      offerings: Array.from(
        { length: SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT + 1 },
        (_, index) => `Platillo ${index}`,
      ),
    });

    expect(reply).toContain("platillo 0, platillo 1, platillo 2 y más");
  });

  it.each<[string, "es" | "en", string]>([
    ["Busca autopartes", "es", "Actualmente hay registrados negocios que venden"],
    ["Busca cómputo", "es", "Actualmente hay registrados negocios que venden"],
    ["Busca belleza", "es", "Actualmente hay registrados negocios que ofrecen"],
    ["Busca salud", "es", "Actualmente hay registrados negocios que ofrecen"],
    ["Busca oficios", "es", "Actualmente hay registrados negocios que ofrecen"],
    ["Busca asesorías", "es", "Actualmente hay registrados negocios que ofrecen"],
    ["Find hardware", "en", "There are currently registered businesses selling"],
    ["Find health", "en", "There are currently registered businesses offering"],
  ])("selects the guide copy for %s", (query, locale, prefix) => {
    const reply = supportCategoryGuideReply({
      classification: classification(query),
      locale,
      offerings: ["Cableado"],
    });

    expect(reply.startsWith(prefix)).toBe(true);
  });

  it("falls back to the professional guide for an unclassified category", () => {
    const reply = supportCategoryGuideReply({
      classification: {
        category: "other",
        subcategory: null,
        labelEs: "otros",
        labelEn: "other",
      },
      locale: "es",
      offerings: [],
    });

    expect(reply).toBe(
      "Actualmente hay negocios de asesorías registrados. Si me dices qué servicio buscas, puedo darte información más específica.",
    );
  });
});
