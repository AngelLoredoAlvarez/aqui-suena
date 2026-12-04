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

const NORMALIZE_DIACRITICS = /\p{M}/gu;
const WORD_SPLIT = /[^\p{L}\p{N}]+/u;

export function normalizeProfanityText(value: string): string {
  return value.normalize("NFD").replace(NORMALIZE_DIACRITICS, "").toLowerCase().trim();
}

export function detectSpanishProfanity(text: string): ModerationCategory[] {
  const normalized = normalizeProfanityText(text);
  const words = new Set(normalized.split(WORD_SPLIT).filter(Boolean));

  return PROFANITY_WORDS.some((word) => words.has(normalizeProfanityText(word)))
    ? ["profanity"]
    : [];
}
