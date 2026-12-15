import {
  BUSINESS_NAME_MATCH_THRESHOLD,
  businessNameScore,
  foldForMatch,
  termVariants,
  tokenizeForMatch,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import {
  isTermGroundedInMessage,
  termMatchesToken,
} from "@aqui-suena/api/domain/support/answer/support-term-grounding";
import {
  isKnownVocabularyTerm,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  detectSpanishProfanity,
  detectSpanishSexualContent,
} from "@aqui-suena/api/domain/support/moderation/spanish-profanity";

const MAX_PROMPT_VOCABULARY_TERMS = 400;
const MAX_PROMPT_BUSINESS_NAMES = 60;
const MAX_CORRECTED_QUERY_LENGTH = 180;
const MAX_CORRECTED_QUERY_TOKENS = 24;
const MAX_PRODUCT_TERMS = 8;
const MAX_PRODUCT_TERM_LENGTH = 40;
const MAX_BUSINESS_NAME_LENGTH = 80;

const UNSAFE_QUERY_PATTERN = /(?:https?:\/\/|www\.|@|\$|€|£|<|>|\b\d{1,2}:\d{2}\b)/iu;

const NEGATION_TOKENS = new Set(["no", "sin", "nunca", "tampoco", "ni", "not", "without"]);

const SYSTEM_PROMPTS: Record<SupportLocale, string> = {
  es: [
    "Corriges errores de ortografía y normalizas consultas para un buscador de negocios locales.",
    "Conserva la intención, el producto, el negocio y el día que menciona la consulta.",
    "Usa únicamente términos de la lista de vocabulario; no inventes negocios, productos, precios, horarios, promociones ni planes.",
    "No incluyas palabras de precio, horario, día, plan o pago en productTerms.",
    "No agregues datos que no estén en la consulta.",
    'Responde con JSON estricto de comillas dobles: {"correctedQuery":"...","productTerms":["..."],"day":null,"businessName":null,"recommendation":true}.',
    "day es 0 (domingo) a 6 (sábado) o null. businessName es null o un nombre exacto de la lista de negocios. recommendation es true solo si la consulta pide una recomendación o dónde comprar.",
    "No uses Markdown ni texto fuera del JSON.",
  ].join(" "),
  en: [
    "You correct spelling and normalize queries for a local business search.",
    "Preserve the intent, product, business and day mentioned in the query.",
    "Use only terms from the vocabulary list; do not invent businesses, products, prices, hours, promotions or plans.",
    "Do not include price, time, day, plan or payment words in productTerms.",
    "Do not add facts that are not in the query.",
    'Answer with strict double-quoted JSON: {"correctedQuery":"...","productTerms":["..."],"day":null,"businessName":null,"recommendation":true}.',
    "day is 0 (Sunday) to 6 (Saturday) or null. businessName is null or an exact name from the business list. recommendation is true only when the query asks for a recommendation or where to buy.",
    "Do not use Markdown or text outside the JSON.",
  ].join(" "),
};

export type SupportQueryRewritePrompt = {
  readonly system: string;
  readonly user: string;
};

export type SupportQueryRewrite = {
  readonly correctedQuery: string;
  readonly productTerms: readonly string[];
  readonly day: number | null;
  readonly businessName: string | null;
  readonly recommendation: boolean;
};

export type SupportQueryRewriteParseInput = {
  readonly vocabulary: SupportVocabulary;
  readonly originalMessage: string;
  readonly originalDay: number | null;
};

function promptVocabulary(vocabulary: SupportVocabulary): string[] {
  return [...vocabulary.terms].sort().slice(0, MAX_PROMPT_VOCABULARY_TERMS);
}

export function buildSupportQueryRewritePrompt(
  message: string,
  locale: SupportLocale,
  vocabulary: SupportVocabulary,
): SupportQueryRewritePrompt {
  return {
    system: SYSTEM_PROMPTS[locale],
    user: JSON.stringify({
      locale,
      query: message,
      vocabulary: promptVocabulary(vocabulary),
      businesses: [...vocabulary.businessNames].sort().slice(0, MAX_PROMPT_BUSINESS_NAMES),
    }),
  };
}

function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end <= start) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(text.slice(start, end + 1));

    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function digitCounts(value: string): Map<string, number> {
  const counts = new Map<string, number>();

  for (const digit of value.replace(/\D/gu, "")) {
    counts.set(digit, (counts.get(digit) ?? 0) + 1);
  }

  return counts;
}

function addsUnknownDigits(corrected: string, original: string): boolean {
  const allowed = digitCounts(original);
  const used = new Map<string, number>();

  for (const digit of corrected.replace(/\D/gu, "")) {
    const next = (used.get(digit) ?? 0) + 1;

    if (next > (allowed.get(digit) ?? 0)) {
      return true;
    }

    used.set(digit, next);
  }

  return false;
}

function isSpellingCorrection(token: string, originalTokens: ReadonlySet<string>): boolean {
  for (const original of originalTokens) {
    if (termMatchesToken(token, original)) {
      return true;
    }
  }

  return false;
}

function addsUnknownToken(
  correctedTokens: readonly string[],
  originalTokens: ReadonlySet<string>,
): boolean {
  for (const token of correctedTokens) {
    if (originalTokens.has(token)) {
      continue;
    }

    if (!isSpellingCorrection(token, originalTokens)) {
      return true;
    }
  }

  return false;
}

function dropsNegation(
  correctedTokens: readonly string[],
  originalTokens: ReadonlySet<string>,
): boolean {
  const originalNegated = [...originalTokens].some((token) =>
    termVariants(token).some((variant) => NEGATION_TOKENS.has(variant)),
  );

  if (!originalNegated) {
    return false;
  }

  return !correctedTokens.some((token) =>
    termVariants(token).some((variant) => NEGATION_TOKENS.has(variant)),
  );
}

function parseProductTerms(
  value: unknown,
  vocabulary: SupportVocabulary,
  originalMessage: string,
): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_PRODUCT_TERMS) {
    return null;
  }

  const terms: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") {
      return null;
    }

    const normalized = foldForMatch(item);

    if (
      normalized.length < 2 ||
      normalized.length > MAX_PRODUCT_TERM_LENGTH ||
      !isKnownVocabularyTerm(normalized, vocabulary) ||
      !isTermGroundedInMessage(normalized, originalMessage)
    ) {
      return null;
    }

    if (!terms.includes(normalized)) {
      terms.push(normalized);
    }
  }

  return terms;
}

function parseBusinessName(
  value: unknown,
  vocabulary: SupportVocabulary,
  originalMessage: string,
): string | null | undefined {
  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = foldForMatch(value);

  if (
    normalized.length < 2 ||
    normalized.length > MAX_BUSINESS_NAME_LENGTH ||
    !vocabulary.businessNames.includes(normalized)
  ) {
    return undefined;
  }

  if (businessNameScore(normalized, originalMessage) < BUSINESS_NAME_MATCH_THRESHOLD) {
    return undefined;
  }

  return normalized;
}

function parseDay(value: unknown, originalDay: number | null): number | null | undefined {
  if (value === null) {
    return null;
  }

  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 6) {
    return undefined;
  }

  return value === originalDay ? value : undefined;
}

export function parseSupportQueryRewrite(
  text: string,
  input: SupportQueryRewriteParseInput,
): SupportQueryRewrite | null {
  const parsed = parseJsonObject(text);

  if (parsed === null) {
    return null;
  }

  const rawQuery = parsed.correctedQuery;

  if (typeof rawQuery !== "string" || rawQuery.length === 0) {
    return null;
  }

  if (UNSAFE_QUERY_PATTERN.test(rawQuery)) {
    return null;
  }

  if (
    detectSpanishProfanity(rawQuery).length > 0 ||
    detectSpanishSexualContent(rawQuery).length > 0
  ) {
    return null;
  }

  const correctedQuery = foldForMatch(rawQuery);
  const correctedTokens = tokenizeForMatch(correctedQuery);
  const originalTokens = new Set(tokenizeForMatch(input.originalMessage));

  if (
    correctedQuery.length === 0 ||
    correctedQuery.length > MAX_CORRECTED_QUERY_LENGTH ||
    correctedTokens.length === 0 ||
    correctedTokens.length > MAX_CORRECTED_QUERY_TOKENS
  ) {
    return null;
  }

  if (addsUnknownDigits(correctedQuery, input.originalMessage)) {
    return null;
  }

  if (addsUnknownToken(correctedTokens, originalTokens)) {
    return null;
  }

  if (dropsNegation(correctedTokens, originalTokens)) {
    return null;
  }

  const productTerms = parseProductTerms(
    parsed.productTerms,
    input.vocabulary,
    input.originalMessage,
  );

  if (productTerms === null) {
    return null;
  }

  const businessName = parseBusinessName(
    parsed.businessName,
    input.vocabulary,
    input.originalMessage,
  );

  if (businessName === undefined) {
    return null;
  }

  const day = parseDay(parsed.day, input.originalDay);

  if (day === undefined) {
    return null;
  }

  if (typeof parsed.recommendation !== "boolean") {
    return null;
  }

  return {
    correctedQuery,
    productTerms,
    day,
    businessName,
    recommendation: parsed.recommendation,
  };
}
