import {
  isDirectoryOrHoursQuestion,
  requestedDirectoryDay,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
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

describe("requestedDirectoryDay", () => {
  it.each([
    ["¿qué tacos abren los domingos?", 0],
    ["¿qué negocios abren el domingo?", 0],
    ["¿qué ferreterías abren los lunes?", 1],
    ["horario de los martes", 2],
    ["¿qué abre los miércoles?", 3],
    ["¿qué abre los jueves?", 4],
    ["¿qué abre los viernes?", 5],
    ["¿qué abre los sábados?", 6],
    ["which businesses are open on Sunday?", 0],
    ["which businesses are open on Mondays?", 1],
    ["which businesses are open on Saturdays?", 6],
  ])("extracts the day from %s", (message, day) => {
    expect(requestedDirectoryDay(message)).toBe(day);
  });

  it("returns null when the question is about the current state", () => {
    expect(requestedDirectoryDay("¿qué negocios están abiertos ahora?")).toBeNull();
    expect(requestedDirectoryDay("¿a qué hora cierran?")).toBeNull();
  });

  describe("relative days", () => {
    const sundayNoon = new Date("2026-12-06T18:00:00Z");

    it.each([
      ["¿qué tacos abren mañana?", 1],
      ["¿qué negocios abren hoy?", 0],
      ["¿qué negocios abren pasado mañana?", 2],
      ["which businesses are open tomorrow?", 1],
      ["which businesses are open today?", 0],
    ])("resolves %s to day %i", (message, day) => {
      expect(requestedDirectoryDay(message, sundayNoon)).toBe(day);
    });

    it("treats morning phrasing as today, not tomorrow", () => {
      expect(requestedDirectoryDay("¿qué tacos abren en la mañana?", sundayNoon)).toBe(0);
      expect(requestedDirectoryDay("¿qué tacos abren esta mañana?", sundayNoon)).toBe(0);
      expect(requestedDirectoryDay("¿qué tacos abren de la mañana?", sundayNoon)).toBe(0);
    });

    it("keeps an explicit weekday over a relative word", () => {
      expect(requestedDirectoryDay("¿qué abre el domingo por la mañana?", sundayNoon)).toBe(0);
    });

    it("uses the configured timezone at the day boundary", () => {
      const sundayNightInMexico = new Date("2026-12-07T02:00:00Z");

      expect(requestedDirectoryDay("hoy", sundayNightInMexico)).toBe(0);
      expect(requestedDirectoryDay("mañana", sundayNightInMexico)).toBe(1);
    });
  });
});
