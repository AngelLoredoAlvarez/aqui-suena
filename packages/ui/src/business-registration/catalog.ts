import type { BusinessCategory } from "@aqui-suena/api/categories";
import {
  type BusinessDraftProduct,
  businessProductTemplate,
} from "@aqui-suena/api/client/business-catalog";
import { planOffer } from "@aqui-suena/api/client/plans";
import { formatMoney } from "@aqui-suena/ui/business-detail/utils/format";
import type { BusinessPlanDraft } from "@aqui-suena/ui/business-registration/types";

let catalogIdSequence = 0;

export function createBusinessCatalogId(prefix: "product" | "service" | "work"): string {
  catalogIdSequence += 1;

  return `${prefix}-${Date.now().toString(36)}-${catalogIdSequence.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyBusinessProduct(
  category: BusinessCategory | null,
): BusinessDraftProduct {
  const template = businessProductTemplate(category);

  return {
    id: createBusinessCatalogId("product"),
    name: "",
    priceCents: 0,
    description: "",
    ingredients: [],
    allergens: [],
    partCode: "",
    brand: "",
    condition: template === "auto-parts" ? "new" : null,
    warranty: "",
    compatibility: [],
    ownsMedia: false,
  };
}

export function sanitizeBusinessPriceInput(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const dotIndex = cleaned.indexOf(".");

  if (dotIndex === -1) {
    return cleaned.slice(0, 9);
  }

  const integerPart = cleaned.slice(0, dotIndex).replace(/\./g, "").slice(0, 9);

  const decimalPart = cleaned
    .slice(dotIndex + 1)
    .replace(/\./g, "")
    .slice(0, 2);

  return `${integerPart.length > 0 ? integerPart : "0"}.${decimalPart}`;
}

export function parseBusinessPriceCents(value: string): number | null {
  const sanitized = sanitizeBusinessPriceInput(value);

  if (sanitized.length === 0) {
    return null;
  }

  const amount = Number(sanitized);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return cents >= 1 && cents <= 999_999_999 ? cents : null;
}

export function formatBusinessPriceInput(cents: number): string {
  return cents > 0 ? formatMoney(cents) : "";
}

export function upsertBusinessProduct(
  products: readonly BusinessDraftProduct[],
  product: BusinessDraftProduct,
): BusinessDraftProduct[] {
  return products.some((current) => current.id === product.id)
    ? products.map((current) => (current.id === product.id ? product : current))
    : [...products, product];
}

export function removeBusinessProduct(
  products: readonly BusinessDraftProduct[],
  productId: string,
): BusinessDraftProduct[] {
  return products.filter((current) => current.id !== productId);
}

export function businessPlanQuotas(plan: BusinessPlanDraft | undefined) {
  const offer = planOffer(plan?.planId ?? "community");

  return {
    products: offer.products,
    services: offer.services,
    workEntries: offer.workEntries,
    workEntriesPerService: offer.workEntriesPerService,
    photosPerProduct: offer.photosPerProduct,
    photosPerService: offer.photosPerService,
    workPhotosPerEntry: offer.workPhotosPerEntry,
  };
}
