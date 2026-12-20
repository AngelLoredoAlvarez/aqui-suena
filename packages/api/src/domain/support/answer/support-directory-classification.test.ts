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
    ["Busca comida", "food", null, "negocios de comida", "food businesses"],
    ["Busca ferretería", "hardware", null, "negocios de ferretería", "hardware stores"],
    ["Busca autopartes", "auto-parts", null, "negocios de autopartes", "auto parts stores"],
    ["Busca cómputo", "computing", null, "negocios de cómputo", "computing businesses"],
    ["Busca belleza", "beauty", null, "negocios de belleza", "beauty businesses"],
    ["Busca salud", "health", null, "negocios de salud", "health businesses"],
    ["Busca oficios", "trades", null, "negocios de oficios", "trade businesses"],
    [
      "Busca asesorías",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
    ],
    ["Find food", "food", null, "negocios de comida", "food businesses"],
    ["Find hardware", "hardware", null, "negocios de ferretería", "hardware stores"],
    ["Find auto parts", "auto-parts", null, "negocios de autopartes", "auto parts stores"],
    ["Find computing", "computing", null, "negocios de cómputo", "computing businesses"],
    ["Find beauty", "beauty", null, "negocios de belleza", "beauty businesses"],
    ["Find health", "health", null, "negocios de salud", "health businesses"],
    ["Find trades", "trades", null, "negocios de oficios", "trade businesses"],
    [
      "Find professional services",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
    ],
    ["¿Qué negocios de comida hay?", "food", null, "negocios de comida", "food businesses"],
    [
      "¿Qué negocios de ferretería hay?",
      "hardware",
      null,
      "negocios de ferretería",
      "hardware stores",
    ],
    [
      "¿Qué negocios de autopartes hay?",
      "auto-parts",
      null,
      "negocios de autopartes",
      "auto parts stores",
    ],
    [
      "¿Qué negocios de cómputo hay?",
      "computing",
      null,
      "negocios de cómputo",
      "computing businesses",
    ],
    ["¿Qué negocios de belleza hay?", "beauty", null, "negocios de belleza", "beauty businesses"],
    ["¿Qué negocios de salud hay?", "health", null, "negocios de salud", "health businesses"],
    ["¿Qué oficios y servicios hay?", "trades", null, "negocios de oficios", "trade businesses"],
    [
      "¿Qué servicios profesionales hay?",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
    ],
    ["What food businesses are there?", "food", null, "negocios de comida", "food businesses"],
    [
      "What hardware stores are there?",
      "hardware",
      null,
      "negocios de ferretería",
      "hardware stores",
    ],
    [
      "What auto parts stores are there?",
      "auto-parts",
      null,
      "negocios de autopartes",
      "auto parts stores",
    ],
    [
      "What computing businesses are there?",
      "computing",
      null,
      "negocios de cómputo",
      "computing businesses",
    ],
    [
      "What beauty businesses are there?",
      "beauty",
      null,
      "negocios de belleza",
      "beauty businesses",
    ],
    ["What health businesses are there?", "health", null, "negocios de salud", "health businesses"],
    ["What trade services are there?", "trades", null, "negocios de oficios", "trade businesses"],
    [
      "What professional services are there?",
      "professional",
      null,
      "negocios de asesorías",
      "professional service businesses",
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
    expect(findSupportDirectoryClassification("Busca comida corrida")).toBeNull();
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
