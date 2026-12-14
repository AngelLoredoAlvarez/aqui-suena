import {
  BUSINESS_NAME_MATCH_THRESHOLD,
  businessNameScore,
  foldForMatch,
  normalizeSupportText,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";

const PRODUCT_SERVICE_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.productService,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.productService,
];

export function isProductOrServiceQuestion(message: string): boolean {
  const text = normalizeSupportText(message);

  return PRODUCT_SERVICE_PATTERNS.some((pattern) => pattern.test(text));
}

export function matchesBusinessName(message: string, businessName: string): boolean {
  return businessNameScore(message, businessName) >= BUSINESS_NAME_MATCH_THRESHOLD;
}

export function findBestBusinessMatch<T extends { name: string }>(
  message: string,
  businesses: readonly T[],
): T | null {
  let best: { business: T; score: number; nameLength: number } | null = null;

  for (const business of businesses) {
    const score = businessNameScore(message, business.name);

    if (score < BUSINESS_NAME_MATCH_THRESHOLD) {
      continue;
    }

    const nameLength = foldForMatch(business.name).length;

    if (
      best === null ||
      score > best.score ||
      (score === best.score && nameLength < best.nameLength)
    ) {
      best = { business, score, nameLength };
    }
  }

  return best?.business ?? null;
}
