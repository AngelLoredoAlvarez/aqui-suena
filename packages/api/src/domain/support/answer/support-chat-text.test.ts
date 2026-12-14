import {
  BUSINESS_NAME_MATCH_THRESHOLD,
  businessNameScore,
  normalizeSupportText,
  phoneticToken,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { describe, expect, it } from "vitest";

describe("normalizeSupportText", () => {
  it("expands common chat variants before intent matching", () => {
    expect(normalizeSupportText("q bende El zason de Ale")).toBe("que vende el zason de ale");
    expect(normalizeSupportText("¿Ke benden tacos?")).toBe("que venden tacos");
    expect(normalizeSupportText("xq no hay tacos")).toBe("porque no hay tacos");
    expect(normalizeSupportText("toy pa ir")).toBe("estoy para ir");
  });

  it("folds accents, case and punctuation", () => {
    expect(normalizeSupportText("¿QUÉ VENDE EL SAZÓN?")).toBe("que vende el sazon");
  });
});

describe("language-aware term variants", () => {
  it("keeps English plural stems whole", () => {
    expect(termVariants("cakes")).toEqual(["cakes", "cake"]);
    expect(termVariants("hotcakes")).toEqual(["hotcakes", "hotcake"]);
  });

  it("normalizes Spanish plural stems", () => {
    expect(termVariants("pasteles")).toContain("pastel");
    expect(termVariants("tacos")).toContain("taco");
  });

  it("folds English and Spanish phonetic equivalents", () => {
    expect(phoneticToken("pharmacia")).toBe(phoneticToken("farmacia"));
    expect(phoneticToken("tako")).toBe(phoneticToken("taco"));
  });
});

describe("businessNameScore", () => {
  it("matches a misspelled business name token by token", () => {
    expect(businessNameScore("q bende el zason de ale", "El Sazón de Ale")).toBeGreaterThanOrEqual(
      BUSINESS_NAME_MATCH_THRESHOLD,
    );
  });

  it("prefers the base name over a longer branch", () => {
    const base = businessNameScore("q bende el zason de ale", "El Sazón de Ale");
    const branch = businessNameScore("q bende el zason de ale", "El Sazón de Ale — Desayunos");

    expect(base).toBeGreaterThan(branch);
    expect(branch).toBeGreaterThanOrEqual(BUSINESS_NAME_MATCH_THRESHOLD);
  });

  it("does not match a product word as a business name", () => {
    expect(businessNameScore("¿dónde venden tacos?", "Tacos El Profe")).toBe(0);
  });

  it("does not match a short token against a different short token", () => {
    expect(businessNameScore("sala", "Ala")).toBe(0);
  });

  it("keeps exact full-name matching", () => {
    expect(businessNameScore("información de Tacos El Profe", 'Tacos "El Profe"')).toBe(1);
  });

  it("matches a partial name surrounded by conversational words", () => {
    expect(
      businessNameScore("quiero saber del Sazon de Ale", "El Sazón de Ale"),
    ).toBeGreaterThanOrEqual(BUSINESS_NAME_MATCH_THRESHOLD);
    expect(
      businessNameScore("existe la Loncheria Sofia", "Lonchería Sofía"),
    ).toBeGreaterThanOrEqual(BUSINESS_NAME_MATCH_THRESHOLD);
  });

  it("joins apostrophes and tolerates a token spelling error", () => {
    expect(businessNameScore("monchi's food", "Monchis Food")).toBeGreaterThanOrEqual(
      BUSINESS_NAME_MATCH_THRESHOLD,
    );
    expect(businessNameScore("monchys food", "Monchis Food")).toBeGreaterThanOrEqual(
      BUSINESS_NAME_MATCH_THRESHOLD,
    );
  });

  it("does not match an unrelated business by a product word", () => {
    expect(businessNameScore("monchis tacos", "Monchis Food")).toBe(0);
  });
});
