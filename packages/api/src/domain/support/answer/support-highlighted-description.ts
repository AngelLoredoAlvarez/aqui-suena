import { validateSupportAnswer } from "@aqui-suena/api/domain/support/answer/support-answer-validation";
import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

export const HIGHLIGHTED_DESCRIPTION_LIMIT = 80;

export type HighlightedDescriptionPrompt = {
  readonly system: string;
  readonly user: string;
};

const SYSTEM_PROMPTS: Record<SupportLocale, string> = {
  es: [
    "Eres un redactor de fichas de negocios locales.",
    "Para cada negocio de la lista, escribe una sola frase natural de máximo 80 caracteres que describa qué vende u ofrece, usando únicamente los hechos de su evidencia.",
    "No repitas el nombre del negocio ni listes todos sus productos; resume el tipo de comida u oferta principal.",
    "No inventes precios, horarios, teléfonos, direcciones, promociones ni planes.",
    'No menciones planes, pagos, "Destacado" ni la aplicación.',
    'Responde con JSON estricto de comillas dobles: [{"businessId":"...","description":"..."}]. No uses comillas simples, objetos literales de JavaScript ni Markdown.',
  ].join(" "),
  en: [
    "You write local business directory summaries.",
    "For each business in the list, write one natural sentence of at most 80 characters describing what it sells or offers, using only the facts in its evidence.",
    "Do not repeat the business name or list every product; summarize the main food type or offer.",
    "Do not invent prices, hours, phone numbers, addresses, promotions or plans.",
    'Do not mention plans, payments, "Featured" or the app.',
    'Answer with strict double-quoted JSON: [{"businessId":"...","description":"..."}]. Do not use single quotes, JavaScript object literals or Markdown.',
  ].join(" "),
};

function compact(value: string | null, limit: number): string | null {
  if (value === null) return null;

  const clean = value.replace(/\s+/gu, " ").trim();

  return clean.length === 0 ? null : clean.slice(0, limit);
}

function contextDocument(document: string): string | null {
  const clean = document
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("plan:"))
    .join(" ")
    .replace(/\s+/gu, " ")
    .trim();

  return clean.length === 0 ? null : clean.slice(0, 600);
}

function evidenceItem(entry: SupportEvidenceEntry): Record<string, unknown> {
  return {
    businessId: entry.businessId,
    name: entry.businessName,
    category: entry.businessCategory,
    product: compact(entry.productName, 160),
    work: compact(entry.workTitle, 160),
    ocr: compact(entry.ocrText, 600),
    caption: compact(entry.caption, 300),
    context: contextDocument(entry.document),
  };
}

export function buildHighlightedDescriptionPrompt(
  entries: readonly SupportEvidenceEntry[],
  locale: SupportLocale,
): HighlightedDescriptionPrompt {
  return {
    system: SYSTEM_PROMPTS[locale],
    user: JSON.stringify(entries.map(evidenceItem)),
  };
}

function parseJavaScriptObjects(
  text: string,
): ReadonlyArray<{ readonly businessId: string; readonly description: string }> {
  const items: { businessId: string; description: string }[] = [];
  const pattern =
    /["']?businessId["']?\s*:\s*["']([^"']+)["']\s*,\s*["']?description["']?\s*:\s*["']([^"']*)["']/giu;

  for (const match of text.matchAll(pattern)) {
    const businessId = match[1];
    const description = match[2];

    if (businessId !== undefined && description !== undefined) {
      items.push({ businessId, description });
    }
  }

  return items;
}

export function parseHighlightedDescriptions(
  text: string,
  entries: readonly SupportEvidenceEntry[],
): ReadonlyMap<string, string> {
  let items: ReadonlyArray<{ readonly businessId?: unknown; readonly description?: unknown }> = [];

  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");

  if (start !== -1 && end > start) {
    try {
      const parsed: unknown = JSON.parse(text.slice(start, end + 1));

      if (Array.isArray(parsed)) {
        items = parsed;
      }
    } catch {
      items = [];
    }
  }

  if (items.length === 0) {
    items = parseJavaScriptObjects(text);
  }

  const descriptions = new Map<string, string>();

  for (const item of items) {
    if (typeof item !== "object" || item === null) continue;

    const businessId = item.businessId;
    const description = item.description;

    if (typeof businessId !== "string" || typeof description !== "string") continue;

    const entry = entries.find((candidate) => candidate.businessId === businessId);

    if (entry === undefined) continue;

    const clean = description.replace(/\s+/gu, " ").trim().slice(0, HIGHLIGHTED_DESCRIPTION_LIMIT);

    if (clean.length === 0) continue;

    const lowered = clean.toLocaleLowerCase();

    if (
      /\b(?:destacado|featured|plan)\b/u.test(lowered) ||
      lowered.includes("comercios & catálogo") ||
      lowered.includes("comercios & catalogo") ||
      lowered.includes("oficios & servicios")
    ) {
      continue;
    }

    const validation = validateSupportAnswer(clean, { evidence: { entries: [entry] }, plans: [] });

    if (!validation.valid) continue;

    descriptions.set(businessId, clean);
  }

  return descriptions;
}
