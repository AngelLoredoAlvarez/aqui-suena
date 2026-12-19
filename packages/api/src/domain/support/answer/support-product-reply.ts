import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import { planPriority } from "@aqui-suena/api/domain/support/answer/plan-priority";
import {
  businessDetails,
  formatSupportPrice,
  productQueryPluralDisplayLabel,
  SUPPORT_PRODUCT_LABELS,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import type {
  SupportBusinessProduct,
  SupportProductMatchEntry,
  SupportProductMatchEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";

export type RenderProductReplyInput = {
  readonly locale: SupportLocale;
  readonly evidence: SupportProductMatchEvidence;
  readonly productQuery?: ProductQuery | null;
  readonly hoursByBusinessId?: ReadonlyMap<string, readonly Hour[]>;
  readonly featuredLines?: readonly string[];
  readonly pricePreference?: boolean;
};

const PRODUCT_LABELS = SUPPORT_PRODUCT_LABELS;

function cheapestProduct(entry: SupportProductMatchEntry): SupportBusinessProduct | null {
  let best: SupportBusinessProduct | null = null;

  for (const product of entry.products) {
    if (best === null || product.price < best.price) {
      best = product;
    }
  }

  return best;
}

function productPrice(entry: SupportProductMatchEntry): number {
  return cheapestProduct(entry)?.price ?? Number.POSITIVE_INFINITY;
}

function paidRank(entry: SupportProductMatchEntry): number {
  return entry.planId === undefined ? 0 : planPriority(entry.planId);
}

function paidGroup(entry: SupportProductMatchEntry): number {
  return paidRank(entry) > 0 ? 0 : 1;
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

  return productQueryPluralDisplayLabel(query, locale) ?? "productos";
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
  pricePreference: boolean,
): string {
  const offer = pricePreference ? cheapestProduct(entry) : null;

  const labels = PRODUCT_LABELS[locale];

  const details = [
    ...(offer === null
      ? []
      : [
          `${labels.product}: ${offer.name}`,
          `${labels.price}: ${formatSupportPrice(offer.price)}`,
        ]),
    ...businessDetails(
      {
        businessAddress: entry.businessAddress,
        businessPhone: entry.businessPhone,
        hours: hoursByBusinessId?.get(entry.businessId) ?? [],
      },
      locale,
      "listing",
    ),
  ];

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

  const pricePreference = input.pricePreference === true;

  const entries = pricePreference
    ? [...evidence.entries].sort((left, right) => {
        const byGroup = paidGroup(left) - paidGroup(right);

        if (byGroup !== 0) {
          return byGroup;
        }

        const byPrice = productPrice(left) - productPrice(right);

        if (byPrice !== 0) {
          return byPrice;
        }

        return paidRank(right) - paidRank(left);
      })
    : evidence.entries;

  const lines = [intro(locale, evidence, input.productQuery)];

  const featuredLines = input.featuredLines ?? [];

  const businessLines = entries.map((entry) =>
    entryLine(entry, locale, input.hoursByBusinessId, pricePreference),
  );

  const listLines = pricePreference
    ? [...businessLines, ...featuredLines]
    : [...featuredLines, ...businessLines];

  if (listLines.length > 0) {
    lines.push("", ...listLines);

    const overflow = overflowNote(evidence, locale);

    if (overflow !== null) {
      lines.push("", overflow);
    }
  }

  return lines.join("\n");
}
