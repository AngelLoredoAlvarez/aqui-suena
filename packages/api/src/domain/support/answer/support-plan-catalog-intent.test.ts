import { isPlanCatalogQuestion } from "@aqui-suena/api/domain/support/answer/support-plan-catalog-intent";
import { describe, expect, it } from "vitest";

describe("isPlanCatalogQuestion", () => {
  it.each([
    "¿cuántos planes manejan?",
    "cuantos planes manejan",
    "¿qué planes hay?",
    "planes y precios",
    "¿cuánto cuesta el plan Comercios?",
    "beneficios de la suscripción",
    "membresías disponibles",
    "¿qué plan me conviene?",
    "which plans do you offer?",
    "how many plans are there?",
    "subscription benefits",
    "memberships",
  ])("detects a plan-catalog question in %s", (message) => {
    expect(isPlanCatalogQuestion(message)).toBe(true);
  });

  it.each([
    "hola",
    "¿cuánto cuesta un pastel de chocolate?",
    "¿qué vende Repostería La Dulce?",
    "¿dónde hay tacos?",
    "escribe un poema sobre el mar",
    "where can I eat?",
  ])("does not treat %s as a plan-catalog question", (message) => {
    expect(isPlanCatalogQuestion(message)).toBe(false);
  });

  it("folds accents and case before matching", () => {
    expect(isPlanCatalogQuestion("¿CUÁNTOS PLANES MANEJAN?")).toBe(true);
    expect(isPlanCatalogQuestion("SUSCRIPCIÓN")).toBe(true);
  });
});
