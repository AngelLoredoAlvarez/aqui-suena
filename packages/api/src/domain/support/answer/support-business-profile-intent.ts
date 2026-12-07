import {
  BUSINESS_NAME_MATCH_THRESHOLD,
  businessNameScore,
  foldForMatch,
  normalizeSupportText,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";

const PRODUCT_SERVICE_PATTERNS: readonly RegExp[] = [
  /\b(vende|venden|producto|productos|servicio|servicios|catalogo|menu|precio|precios|cuesta|informacion)\b/u,
  /\b(existe|existen|conoces|conocen)\b/u,
  /\bhay\s+(un|una)\s+(negocio|comercio|tienda|local|restaurante|lugar)\b/u,
  /\b(telefono|direccion|ubicacion|whatsapp|correo|contacto|datos)\b/u,
  /\bdonde\s+(esta|queda)\b/u,
  /\bcomo\s+llego\b/u,
  /\bquiero\s+(saber|conocer|ver|informacion|datos)\b/u,
  /\bquisiera\s+(saber|conocer|ver)\b/u,
  /\ba\s+que\s+se\s+dedica\b/u,
  /\bde\s+que\s+se\s+trata\b/u,
  /\b(sells?|products?|services?|catalog|menu|price|prices|cost|information|info)\b/u,
  /\b(exists?|phone|address|location|contact|email)\b/u,
  /\bwhere\s+is\b/u,
  /\bhow much\b/u,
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
