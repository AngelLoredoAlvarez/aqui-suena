const PLAN_CATALOG_PATTERNS: readonly RegExp[] = [
  /\bplanes?\b/u,
  /\bmembresias?\b/u,
  /\bsuscripcion(?:es)?\b/u,
  /\bplans?\b/u,
  /\bmemberships?\b/u,
  /\bsubscriptions?\b/u,
];

function fold(message: string): string {
  return message
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function isPlanCatalogQuestion(message: string): boolean {
  const text = fold(message);

  return PLAN_CATALOG_PATTERNS.some((pattern) => pattern.test(text));
}
