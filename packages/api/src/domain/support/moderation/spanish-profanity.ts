import type { ModerationCategory } from "@aqui-suena/api/domain/support/moderation/support-moderation";

const PROFANITY_WORDS = [
  "pendejo",
  "pendeja",
  "pendejos",
  "pendejas",
  "culero",
  "culera",
  "culeros",
  "culeras",
  "mierda",
  "mierdas",
  "joder",
  "jodido",
  "jodida",
  "pinche",
  "pinches",
  "chinga",
  "chingas",
  "chingada",
  "chingadera",
  "cabrón",
  "cabron",
  "cabrona",
  "cabrones",
  "puto",
  "puta",
  "putos",
  "putas",
  "perra",
  "perras",
  "zorra",
  "zorras",
  "verga",
  "vergas",
  "mamón",
  "mamon",
  "mamona",
  "maricón",
  "maricon",
  "ojete",
  "culiao",
  "culiada",
  "pito",
  "panocha",
  "imbécil",
  "imbecil",
] as const;

const SEXUAL_WORDS = [
  "sexo",
  "sexual",
  "sexuales",
  "porno",
  "pornografia",
  "pornografico",
  "pornografica",
  "desnudo",
  "desnuda",
  "desnudos",
  "desnudas",
  "erotico",
  "erotica",
  "eroticos",
  "eroticas",
] as const;

const NORMALIZE_DIACRITICS = /\p{M}/gu;
const WORD_SPLIT = /[^\p{L}\p{N}]+/u;

export function normalizeProfanityText(value: string): string {
  return value.normalize("NFD").replace(NORMALIZE_DIACRITICS, "").toLowerCase().trim();
}

function matchesLexicon(text: string, lexicon: readonly string[]): boolean {
  const words = new Set(normalizeProfanityText(text).split(WORD_SPLIT).filter(Boolean));

  return lexicon.some((word) => words.has(normalizeProfanityText(word)));
}

export function detectSpanishProfanity(text: string): ModerationCategory[] {
  return matchesLexicon(text, PROFANITY_WORDS) ? ["profanity"] : [];
}

export function detectSpanishSexualContent(text: string): ModerationCategory[] {
  return matchesLexicon(text, SEXUAL_WORDS) ? ["sexual"] : [];
}
