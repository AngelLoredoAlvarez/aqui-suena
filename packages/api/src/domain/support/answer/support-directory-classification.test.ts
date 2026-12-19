import {
  findSupportDirectoryClassification,
  resolveSupportDirectoryClassification,
  supportDirectoryClassificationLabel,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import { describe, expect, it } from "vitest";

describe("findSupportDirectoryClassification", () => {
  it.each([
    ["dame la lista de plomeros de rio verde", "trades", "plumber", "plomeros", "plumbers"],
    ["servicios de plomería", "trades", "plumber", "plomeros", "plumbers"],
    ["electricistas abiertos", "trades", "electrician", "electricistas", "electricians"],
    ["lista de carpinteros", "trades", "carpenter", "carpinteros", "carpenters"],
    ["abogados en ciudad fernandez", "professional", "lawyer", "abogados", "lawyers"],
  ])(
    "maps %s to its directory classification",
    (message, category, subcategory, labelEs, labelEn) => {
      const classification = findSupportDirectoryClassification(message);

      expect(classification).toMatchObject({ category, subcategory, labelEs, labelEn });
    },
  );

  it.each([
    ["negocios de comida abiertos ahora", "food", null, "negocios de comida", "food businesses"],
    [
      "lista de negocios de ferreteria",
      "hardware",
      null,
      "negocios de ferretería",
      "hardware stores",
    ],
  ])(
    "maps %s to its category classification",
    (message, category, subcategory, labelEs, labelEn) => {
      const classification = findSupportDirectoryClassification(message);

      expect(classification).toMatchObject({ category, subcategory, labelEs, labelEn });
    },
  );

  it("does not treat product phrases as category classifications", () => {
    expect(
      findSupportDirectoryClassification(
        "el viernes quiero desayunar comida corrida con agua fresca",
      ),
    ).toBeNull();
    expect(findSupportDirectoryClassification("¿dónde hay comida?")).toBeNull();
    expect(findSupportDirectoryClassification("productos de la ferretería")).toBeNull();
  });

  it.each([
    ["dame la lista de ploremos de rioverde", "trades", "plumber", "plomeros", "plumbers"],
    ["plomerps abiertos", "trades", "plumber", "plomeros", "plumbers"],
    ["plomros en rioverde", "trades", "plumber", "plomeros", "plumbers"],
    ["electricidtas abiertos", "trades", "electrician", "electricistas", "electricians"],
    ["carpineteros", "trades", "carpenter", "carpinteros", "carpenters"],
    ["list of plumberz", "trades", "plumber", "plomeros", "plumbers"],
    ["carpentres", "trades", "carpenter", "carpinteros", "carpenters"],
  ])(
    "resolves the conservative typo in %s to its directory classification",
    (message, category, subcategory, labelEs, labelEn) => {
      const classification = findSupportDirectoryClassification(message);

      expect(classification).toMatchObject({ category, subcategory, labelEs, labelEn });
    },
  );

  it("does not guess when the message has conflicting classification typos", () => {
    expect(
      findSupportDirectoryClassification("dame la lista de ploremos y electricidtas abiertos"),
    ).toBeNull();

    const resolution = resolveSupportDirectoryClassification(
      "dame la lista de ploremos y electricidtas abiertos",
    );

    expect(resolution.classification).toBeNull();
    expect(resolution.unresolved).toBe(true);
  });

  it("returns the corrected text for a safe classification typo", () => {
    expect(
      resolveSupportDirectoryClassification("dame la lista de ploremos de rioverde"),
    ).toMatchObject({
      classification: {
        category: "trades",
        subcategory: "plumber",
        labelEs: "plomeros",
        labelEn: "plumbers",
      },
      correctedText: "dame la lista de plomeros de rioverde",
      unresolved: false,
    });
  });

  it("returns null when the message does not name a directory classification", () => {
    expect(findSupportDirectoryClassification("dame la lista de negocios")).toBeNull();
    expect(findSupportDirectoryClassification("venden tacos")).toBeNull();
    expect(findSupportDirectoryClassification("hola")).toBeNull();
  });

  it("does not force unrelated product words into a classification", () => {
    expect(findSupportDirectoryClassification("busco pintura")).toBeNull();
    expect(findSupportDirectoryClassification("dame la lista de pinturas")).toBeNull();
  });

  it("returns the locale-specific label", () => {
    const classification = findSupportDirectoryClassification("plomeros");

    expect(classification).not.toBeNull();

    if (classification === null) return;

    expect(supportDirectoryClassificationLabel(classification, "es")).toBe("plomeros");
    expect(supportDirectoryClassificationLabel(classification, "en")).toBe("plumbers");
  });
});
