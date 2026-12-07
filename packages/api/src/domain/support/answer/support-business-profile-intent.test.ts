import {
  findBestBusinessMatch,
  isProductOrServiceQuestion,
  matchesBusinessName,
} from "@aqui-suena/api/domain/support/answer/support-business-profile-intent";
import { describe, expect, it } from "vitest";

describe("isProductOrServiceQuestion", () => {
  it.each([
    "¿qué es lo que vende Repostería La Dulce?",
    "que vende Reposteria La Dulce",
    "¿qué productos tiene Repostería La Dulce?",
    "productos de la ferretería",
    "servicios de Plomería Ruiz",
    "catálogo de Pizzería Napoli",
    "¿cuánto cuesta el pastel de chocolate de Repostería La Dulce?",
    "precio del servicio de plomería",
    "dame información de Tacos El Profe",
    "q bende El zason de Ale",
    "what does Repostería La Dulce sell?",
    "products at the bakery",
    "services of the plumber",
    "price of the chocolate cake",
    "¿existe la Lonchería Sofía?",
    "existe un negocio llamado El Sazón de Ale",
    "hay un negocio que se llama El Sazón de Ale",
    "el Sazón de Ale existe",
    "¿cuál es el teléfono de Lonchería Sofía?",
    "dame la dirección de La Hojarasca",
    "¿cuál es el WhatsApp de Desayunos La Estación?",
    "¿dónde está Lonchería Sofía?",
    "¿dónde queda La Hojarasca?",
    "¿cuál es la ubicación de La Hojarasca?",
    "correo de Lonchería Sofía",
    "contacto de El Sazón de Ale",
    "¿cómo llego a Lonchería Sofía?",
    "¿conoces Lonchería Sofía?",
    "quiero saber de Lonchería Sofía",
    "quiero saber del Sazón de Ale",
    "quisiera conocer El Sazón de Ale",
    "¿a qué se dedica El Sazón de Ale?",
    "¿de qué se trata Repostería La Dulce?",
    "does Lonchería Sofía exist?",
    "phone number of the bakery",
    "where is Repostería La Dulce?",
  ])("detects product or service intent in %s", (message) => {
    expect(isProductOrServiceQuestion(message)).toBe(true);
  });

  it.each([
    "hola",
    "¿cuántos planes manejan?",
    "¿dónde hay tacos?",
    "¿dónde hay tacos abiertos?",
    "escribe un poema sobre el mar",
    "where can I eat?",
  ])("does not treat %s as a product or service question", (message) => {
    expect(isProductOrServiceQuestion(message)).toBe(false);
  });
});

describe("matchesBusinessName", () => {
  it("matches across accents, case and punctuation", () => {
    expect(matchesBusinessName("que vende Reposteria La Dulce", "Repostería La Dulce")).toBe(true);
    expect(matchesBusinessName("información de Tacos El Profe", 'Tacos "El Profe"')).toBe(true);
  });

  it("matches common typos in the business name", () => {
    expect(matchesBusinessName("q bende el zason de ale", "El Sazón de Ale")).toBe(true);
    expect(matchesBusinessName("que vende tacos el profe", 'Tacos "El Profe"')).toBe(true);
  });

  it("does not match a shorter name inside a longer word", () => {
    expect(matchesBusinessName("la solución del problema", "Sol")).toBe(false);
  });
});

describe("findBestBusinessMatch", () => {
  it("returns the most specific matching business", () => {
    const match = findBestBusinessMatch("qué vende Taquería Casa Rosa", [
      { name: "Casa Rosa" },
      { name: "Taquería Casa Rosa" },
      { name: "Pizzería Napoli" },
    ]);

    expect(match).toEqual({ name: "Taquería Casa Rosa" });
  });

  it("returns null when no business name appears in the message", () => {
    expect(findBestBusinessMatch("qué vende la panadería", [{ name: "Repostería La Dulce" }])).toBe(
      null,
    );
  });

  it("prefers the base business over a longer branch when the name has a typo", () => {
    expect(
      findBestBusinessMatch("q bende el zason de ale", [
        { name: "El Sazón de Ale — Desayunos" },
        { name: "El Sazón de Ale" },
      ]),
    ).toEqual({ name: "El Sazón de Ale" });
  });
});
