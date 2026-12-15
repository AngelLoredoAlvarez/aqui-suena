import {
  contextualQuery,
  isFollowUpMessage,
  MAX_CONTEXTUAL_QUERY_CHARACTERS,
} from "@aqui-suena/api/domain/support/conversation/follow-up";
import { describe, expect, it } from "vitest";

describe("isFollowUpMessage", () => {
  it.each([
    "¿Y los que están a domicilio?",
    "y los de tacos",
    "¿Cuál de esos cierra más tarde?",
    "esos abren el domingo",
    "de esos, ¿cuál es más barato?",
    "también quiero tacos",
    "el primero",
    "el de tacos",
    "la que está a domicilio",
    "¿Y a qué hora cierran?",
    "muéstrame otro",
    "¿Alguno tiene envío?",
  ])("detects the follow-up %s", (message) => {
    expect(isFollowUpMessage(message)).toBe(true);
  });

  it.each([
    "¿Qué tacos abren los domingos?",
    "dame los negocios que vendan postres",
    "¿Dónde hay tacos?",
    "hola",
    "¿Cuánto cuesta el plan de pago?",
    "¿Qué negocios abren ahora?",
    "el viernes quiero desayunar comida corrida con agua fresca",
    "los tacos abren los domingos",
  ])("does not treat the standalone question %s as a follow-up", (message) => {
    expect(isFollowUpMessage(message)).toBe(false);
  });

  it("does not treat a long paragraph as a follow-up", () => {
    expect(isFollowUpMessage(`Y ${"palabra ".repeat(20)}`)).toBe(false);
  });
});

describe("contextualQuery", () => {
  it("prefixes the previous user turn when the message is a follow-up", () => {
    expect(contextualQuery("¿Y los que están a domicilio?", "Busco tacos abiertos")).toBe(
      "Busco tacos abiertos ¿Y los que están a domicilio?",
    );
  });

  it("keeps the current message when there is no previous turn", () => {
    expect(contextualQuery("¿Y los que están a domicilio?", undefined)).toBe(
      "¿Y los que están a domicilio?",
    );
  });

  it("does not carry the previous turn for a standalone question", () => {
    expect(contextualQuery("¿Qué tacos abren los domingos?", "Busco tacos abiertos")).toBe(
      "¿Qué tacos abren los domingos?",
    );
  });

  it("does not carry the previous day into a standalone dated question", () => {
    const current = "el viernes quiero desayunar comida corrida con agua fresca";

    expect(
      contextualQuery(current, "el miércoles quiero desayunar comida corrida con agua fresca"),
    ).toBe(current);
  });

  it("bounds the combined query and keeps the current message visible", () => {
    const previous = "a".repeat(MAX_CONTEXTUAL_QUERY_CHARACTERS * 2);
    const current = "¿Y los que están a domicilio?";
    const query = contextualQuery(current, previous);

    expect(query.length).toBeLessThanOrEqual(MAX_CONTEXTUAL_QUERY_CHARACTERS);
    expect(query.endsWith(current)).toBe(true);
  });
});
