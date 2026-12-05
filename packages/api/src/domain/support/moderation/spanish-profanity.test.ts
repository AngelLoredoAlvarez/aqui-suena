import {
  detectSpanishProfanity,
  detectSpanishSexualContent,
  normalizeProfanityText,
} from "@aqui-suena/api/domain/support/moderation/spanish-profanity";
import { describe, expect, it } from "vitest";

describe("spanish profanity lexicon", () => {
  it("normalizes accents and case", () => {
    expect(normalizeProfanityText("PINCHÉ Cabrón")).toBe("pinche cabron");
  });

  it("detects common es-MX insults as whole words", () => {
    expect(detectSpanishProfanity("eres un pendejo")).toContain("profanity");
    expect(detectSpanishProfanity("qué pinche servicio")).toContain("profanity");
    expect(detectSpanishProfanity("Eres una cabrona")).toContain("profanity");
    expect(detectSpanishProfanity("vete a la mierda")).toContain("profanity");
  });

  it("does not match a lexicon word inside a longer word", () => {
    expect(detectSpanishProfanity("la cosos y los soses")).toEqual([]);
    expect(detectSpanishProfanity("pendejada")).toEqual([]);
  });

  it("detects sexual content as a whole word", () => {
    expect(detectSpanishSexualContent("quiero contenido sexual explícito")).toContain("sexual");
    expect(detectSpanishSexualContent("busco porno")).toContain("sexual");
    expect(detectSpanishSexualContent("mándame desnudos")).toContain("sexual");
  });

  it("does not match a sexual word inside a longer word", () => {
    expect(detectSpanishSexualContent("sexualidad")).toEqual([]);
  });

  it("returns no categories for clean text", () => {
    expect(detectSpanishProfanity("¿qué ferreterías abren ahora?")).toEqual([]);
  });
});
