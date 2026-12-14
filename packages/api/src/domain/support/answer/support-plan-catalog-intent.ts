import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";

const PLAN_CATALOG_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.planCatalog,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.planCatalog,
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
