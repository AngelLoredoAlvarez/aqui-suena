import {
  isDirectoryListingQuestion,
  isDirectoryOrHoursQuestion,
  requestedDirectoryAfterMinute,
  requestedDirectoryDay,
  requestsDelivery,
  stripRequestedDirectoryAfterMinute,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import { describe, expect, it } from "vitest";

describe("isDirectoryOrHoursQuestion", () => {
  it.each([
    "¿qué negocios están abiertos ahora?",
    "que negocios estan abiertos ahora",
    "que tacos estan abiertos ahorita y mandan a domicilio",
    "¿qué tacos mandan a domicilio?",
    "¿qué ferreterías abren ahora?",
    "horario de la ferretería",
    "¿cuál es el horario de Tacos El Profe?",
    "¿a qué hora cierra Tacos El Profe?",
    "¿a qué hora abren?",
    "quiero cenar tacos",
    "vamos a comer tacos",
    "quiero una cena",
    "quiero desayunar tacos",
    "quiero un desayuno",
    "quiero almorzar tacos",
    "quiero un almuerzo",
    "¿está abierto?",
    "¿está cerrado los domingos?",
    "which businesses are open now?",
    "which businesses are open on December 24?",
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

describe("requestsDelivery", () => {
  it.each([
    "que tacos estan abiertos ahorita y mandan a domicilio",
    "que negocios de tacos estan abiertos ahora y tienen servicio a domicilio",
    "¿qué tacos envían a domicilio?",
    "tacos con delivery",
    "which tacos are open now and have delivery?",
    "do these businesses deliver?",
  ])("detects a delivery request in %s", (message) => {
    expect(requestsDelivery(message)).toBe(true);
  });

  it.each([
    "quiero cenar tacos",
    "¿cuál es el domicilio de Tacos El Profe?",
    "¿qué negocios están abiertos ahora?",
    "hola",
  ])("does not treat %s as a delivery request", (message) => {
    expect(requestsDelivery(message)).toBe(false);
  });
});

describe("isDirectoryListingQuestion", () => {
  it.each([
    "¿qué negocios hay?",
    "¿qué negocios existen?",
    "lista de negocios",
    "directorio de negocios",
    "todos los negocios",
    "¿cuáles son los negocios?",
    "dame el listado de comercios",
    "which businesses are there?",
    "list of businesses",
  ])("detects a directory listing in %s", (message) => {
    expect(isDirectoryListingQuestion(message)).toBe(true);
    expect(isDirectoryOrHoursQuestion(message)).toBe(true);
  });

  it.each([
    "¿qué negocios venden tacos?",
    "negocios con tacos",
    "hay un negocio que se llama El Sazón de Ale",
    "¿cuánto cuesta el plan Comercios?",
    "¿cómo se llama la app?",
    "hola",
  ])("does not treat %s as a directory listing", (message) => {
    expect(isDirectoryListingQuestion(message)).toBe(false);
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
    expect(
      requestedDirectoryDay(
        "que tacos estan abiertos ahorita y mandan a domicilio",
        new Date("2026-12-05T18:00:00Z"),
      ),
    ).toBeNull();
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

  describe("calendar dates", () => {
    const monday = new Date("2026-12-07T18:00:00Z");

    it("resolves a month-and-day date to its weekday", () => {
      expect(requestedDirectoryDay("¿qué negocios hay el 24 de diciembre?", monday)).toBe(4);
      expect(requestedDirectoryDay("¿qué negocios hay el 24 de diciembre de 2026?", monday)).toBe(
        4,
      );
    });

    it("rolls a date that already passed to the next year", () => {
      expect(requestedDirectoryDay("¿qué negocios hay el 5 de diciembre?", monday)).toBe(0);
    });

    it("accepts a numeric day and month", () => {
      expect(requestedDirectoryDay("¿qué negocios hay el 24/12?", monday)).toBe(4);
      expect(requestedDirectoryDay("¿qué negocios hay el 24-12-2026?", monday)).toBe(4);
      expect(requestedDirectoryDay("¿qué negocios hay el 24 12?", monday)).toBe(4);
    });

    it("accepts month abbreviations and English month names", () => {
      expect(requestedDirectoryDay("¿qué negocios hay el 24 de dic?", monday)).toBe(4);
      expect(requestedDirectoryDay("which businesses are open on December 24?", monday)).toBe(4);
    });

    it("ignores an invalid calendar date", () => {
      expect(requestedDirectoryDay("¿qué negocios hay el 31 de febrero?", monday)).toBeNull();
      expect(requestedDirectoryDay("¿qué negocios hay el 45 de enero?", monday)).toBeNull();
    });

    it("prefers a calendar date over a weekday name", () => {
      expect(requestedDirectoryDay("¿qué negocios abren el viernes 24 de diciembre?", monday)).toBe(
        4,
      );
    });
  });
});

describe("requestedDirectoryAfterMinute", () => {
  it.each([
    ["que negocios de tacos abren mañana despues de las 10 am", 600],
    ["¿qué tacos abren mañana después de las 10:30 AM?", 630],
    ["¿qué tacos abren mañana después de las 3 pm?", 900],
    ["negocios abiertos after 10 am", 600],
    ["¿qué tacos abren mañana después de las 10 de la mañana?", 600],
    ["¿qué tacos abren mañana después de las 22:00?", 1320],
  ])("extracts the after time from %s", (message, minute) => {
    expect(requestedDirectoryAfterMinute(message)).toBe(minute);
  });

  it.each([
    "¿qué tacos abren mañana?",
    "¿qué tacos abren mañana después de las 13 pm?",
    "¿qué tacos abren mañana después de las 25:00?",
    "¿qué tacos abren mañana después de las 10:75 am?",
  ])("returns null when %s has no valid after time", (message) => {
    expect(requestedDirectoryAfterMinute(message)).toBeNull();
  });

  it("removes the time phrase from the product query text", () => {
    expect(
      stripRequestedDirectoryAfterMinute("que negocios de tacos abren mañana despues de las 10 am"),
    ).toBe("que negocios de tacos abren manana");
  });

  it("keeps tomorrow when the time phrase names the morning period", () => {
    const sundayNoon = new Date("2026-12-06T18:00:00Z");

    expect(
      requestedDirectoryDay("¿qué tacos abren mañana después de las 10 de la mañana?", sundayNoon),
    ).toBe(1);
  });
});
