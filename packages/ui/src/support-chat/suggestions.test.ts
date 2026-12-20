import { en, es } from "@aqui-suena/ui/i18n/locales";
import { supportSuggestionChips } from "@aqui-suena/ui/support-chat/suggestions";
import { describe, expect, it } from "vitest";

describe("supportSuggestionChips", () => {
  it("returns the category and filter chip list without the all chip", () => {
    expect(supportSuggestionChips(es).map((chip) => chip.label)).toEqual([
      "Comida",
      "Ferretería",
      "Autopartes",
      "Cómputo",
      "Dentistas",
      "Belleza",
      "Salud",
      "Oficios",
      "Asesorías",
      "Abierto ahora",
      "A domicilio",
    ]);
    expect(supportSuggestionChips(es).some((chip) => chip.label === "Todos")).toBe(false);
  });

  it("generates natural question prompts for each chip", () => {
    const chips = supportSuggestionChips(es);

    expect(chips.find((chip) => chip.label === "Comida")?.prompt).toBe(
      "¿Qué negocios de comida hay?",
    );
    expect(chips.find((chip) => chip.label === "Ferretería")?.prompt).toBe(
      "¿Qué negocios de ferretería hay?",
    );
    expect(chips.find((chip) => chip.label === "Dentistas")?.prompt).toBe("¿Qué dentistas hay?");
    expect(chips.find((chip) => chip.label === "Oficios")?.prompt).toBe(
      "¿Qué oficios y servicios hay?",
    );
    expect(chips.find((chip) => chip.label === "Asesorías")?.prompt).toBe(
      "¿Qué servicios profesionales hay?",
    );
    expect(chips.find((chip) => chip.label === "Abierto ahora")?.prompt).toBe(
      "¿Qué negocios están abiertos ahora?",
    );
    expect(chips.find((chip) => chip.label === "A domicilio")?.prompt).toBe(
      "¿Qué negocios ofrecen servicio a domicilio?",
    );
  });

  it("localizes the prompts", () => {
    const chips = supportSuggestionChips(en);

    expect(chips.find((chip) => chip.label === "Food")?.prompt).toBe(
      "What food businesses are there?",
    );
    expect(chips.find((chip) => chip.label === "Dentists")?.prompt).toBe(
      "What dentists are there?",
    );
    expect(chips.find((chip) => chip.label === "Open now")?.prompt).toBe(
      "What businesses are open now?",
    );
    expect(chips.find((chip) => chip.label === "Delivery")?.prompt).toBe(
      "What businesses offer delivery?",
    );
  });
});
