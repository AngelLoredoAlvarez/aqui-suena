import { en, es } from "@aqui-suena/ui/i18n/locales";
import { supportSuggestionChips } from "@aqui-suena/ui/support-chat/suggestions";
import { describe, expect, it } from "vitest";

describe("supportSuggestionChips", () => {
  it("returns the full search chip list in the designed order", () => {
    expect(supportSuggestionChips(es).map((chip) => chip.label)).toEqual([
      "Todos",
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
  });

  it("generates imperative prompts", () => {
    const chips = supportSuggestionChips(es);

    expect(chips.find((chip) => chip.label === "Dentistas")?.prompt).toBe("Busca dentistas");
    expect(chips.find((chip) => chip.label === "Todos")?.prompt).toBe("Busca negocios");
    expect(chips.find((chip) => chip.label === "Abierto ahora")?.prompt).toBe(
      "Busca negocios abiertos ahora",
    );
  });

  it("localizes the prompts", () => {
    const chips = supportSuggestionChips(en);

    expect(chips.find((chip) => chip.label === "Dentists")?.prompt).toBe("Find dentists");
  });
});
