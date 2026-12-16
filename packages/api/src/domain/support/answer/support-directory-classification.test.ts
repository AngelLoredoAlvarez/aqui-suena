import {
  findSupportDirectoryClassification,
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

  it("returns null when the message does not name a directory classification", () => {
    expect(findSupportDirectoryClassification("dame la lista de negocios")).toBeNull();
    expect(findSupportDirectoryClassification("venden tacos")).toBeNull();
    expect(findSupportDirectoryClassification("hola")).toBeNull();
  });

  it("returns the locale-specific label", () => {
    const classification = findSupportDirectoryClassification("plomeros");

    expect(classification).not.toBeNull();

    if (classification === null) return;

    expect(supportDirectoryClassificationLabel(classification, "es")).toBe("plomeros");
    expect(supportDirectoryClassificationLabel(classification, "en")).toBe("plumbers");
  });
});
