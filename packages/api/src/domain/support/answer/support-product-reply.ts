import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import {
  businessDetails,
  productQueryLabel,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import type { SupportProductMatchEvidence } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";

export type RenderProductReplyInput = {
  readonly locale: SupportLocale;
  readonly evidence: SupportProductMatchEvidence;
  readonly productQuery?: ProductQuery | null;
  readonly hoursByBusinessId?: ReadonlyMap<string, readonly Hour[]>;
};

function pluralizeSpanish(term: string): string {
  if (term.endsWith("s")) return term;
  if (term.endsWith("z")) return `${term.slice(0, -1)}ces`;
  if (/[aeiou]$/u.test(term)) return `${term}s`;
  return `${term}es`;
}

function productSearchLabel(
  query: ProductQuery | null | undefined,
  locale: SupportLocale,
): string | null {
  if (locale === "en") {
    return null;
  }

  if (query === null || query === undefined) {
    return "productos";
  }

  if (query.terms.length > 0) {
    const [first = "", ...rest] = query.terms;

    return [pluralizeSpanish(first), ...rest].filter((term) => term.length > 0).join(" ");
  }

  if (query.categories.length > 0) {
    return productQueryLabel({ terms: [], categories: query.categories }, locale) ?? "productos";
  }

  return "productos";
}

function intro(
  locale: SupportLocale,
  evidence: SupportProductMatchEvidence,
  productQuery: ProductQuery | null | undefined,
): string {
  const label = productSearchLabel(productQuery, locale);

  if (evidence.entries.length === 0) {
    return locale === "es"
      ? `No encontré negocios que vendan ${label ?? "productos"}.`
      : "I couldn't find businesses selling products matching your search.";
  }

  return locale === "es"
    ? `Estos negocios venden ${label ?? "productos"}:`
    : "These businesses sell products matching your search:";
}

function entryLine(
  entry: SupportProductMatchEvidence["entries"][number],
  locale: SupportLocale,
  hoursByBusinessId: ReadonlyMap<string, readonly Hour[]> | undefined,
): string {
  const details = businessDetails(
    {
      businessAddress: entry.businessAddress,
      businessPhone: entry.businessPhone,
      hours: hoursByBusinessId?.get(entry.businessId) ?? [],
    },
    locale,
    "listing",
  );

  return `‣ ${entry.businessName} | ${details.join(" | ")}`;
}

function overflowNote(evidence: SupportProductMatchEvidence, locale: SupportLocale): string | null {
  const omitted = Math.max(0, evidence.totalBusinesses - evidence.entries.length);

  if (omitted === 0) {
    return null;
  }

  if (locale === "es") {
    return omitted === 1
      ? "Hay 1 negocio más con ese producto."
      : `Hay ${omitted} negocios más con ese producto.`;
  }

  return omitted === 1
    ? "There is 1 more business with that product."
    : `There are ${omitted} more businesses with that product.`;
}

export function renderProductReply(input: RenderProductReplyInput): string {
  const { evidence, locale } = input;
  const lines = [intro(locale, evidence, input.productQuery)];

  if (evidence.entries.length > 0) {
    lines.push(
      "",
      ...evidence.entries.map((entry) => entryLine(entry, locale, input.hoursByBusinessId)),
    );

    const overflow = overflowNote(evidence, locale);

    if (overflow !== null) {
      lines.push("", overflow);
    }
  }

  return lines.join("\n");
}
