import { isDirectoryOrHoursQuestion } from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import { describe, expect, it } from "vitest";

describe("isDirectoryOrHoursQuestion", () => {
  it.each([
    "¿qué negocios están abiertos ahora?",
    "que negocios estan abiertos ahora",
    "¿qué ferreterías abren ahora?",
    "horario de la ferretería",
    "¿cuál es el horario de Tacos El Profe?",
    "¿a qué hora cierra Tacos El Profe?",
    "¿a qué hora abren?",
    "¿está abierto?",
    "¿está cerrado los domingos?",
    "which businesses are open now?",
    "what are your opening hours?",
    "what time does it close?",
    "is it open?",
  ])("detects directory or hours intent in %s", (message) => {
    expect(isDirectoryOrHoursQuestion(message)).toBe(true);
  });

  it.each([
    "hola",
    "¿cuánto cuesta el plan Comercios?",
    "¿dónde hay tacos?",
    "¿cómo se llama la app?",
    "escribe un poema sobre el mar",
    "where can I eat?",
    "¿cuál es el horario de soporte?",
    "¿a qué hora abre la app?",
    "what are the support opening hours?",
    "is the app open?",
  ])("does not treat %s as a directory or hours question", (message) => {
    expect(isDirectoryOrHoursQuestion(message)).toBe(false);
  });

  it("folds accents and case before matching", () => {
    expect(isDirectoryOrHoursQuestion("¿QUÉ NEGOCIOS ESTÁN ABIERTOS AHORA?")).toBe(true);
    expect(isDirectoryOrHoursQuestion("HORARIO")).toBe(true);
  });
});
