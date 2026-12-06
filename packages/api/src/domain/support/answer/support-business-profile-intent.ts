const PRODUCT_SERVICE_PATTERNS: readonly RegExp[] = [
  /\b(vende|venden|producto|productos|servicio|servicios|catalogo|menu|precio|precios|cuesta|informacion)\b/u,
  /\b(sells?|products?|services?|catalog|menu|price|prices|cost|information|info)\b/u,
  /\bhow much\b/u,
];

export function foldForMatch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function isProductOrServiceQuestion(message: string): boolean {
  const text = foldForMatch(message);

  return PRODUCT_SERVICE_PATTERNS.some((pattern) => pattern.test(text));
}

export function matchesBusinessName(message: string, businessName: string): boolean {
  const text = foldForMatch(message);
  const name = foldForMatch(businessName);

  if (name.length === 0) return false;

  return ` ${text} `.includes(` ${name} `);
}

export function findBestBusinessMatch<T extends { name: string }>(
  message: string,
  businesses: readonly T[],
): T | null {
  const matches = businesses.filter((business) => matchesBusinessName(message, business.name));

  if (matches.length === 0) return null;

  return matches.reduce((best, candidate) =>
    foldForMatch(candidate.name).length > foldForMatch(best.name).length ? candidate : best,
  );
}
