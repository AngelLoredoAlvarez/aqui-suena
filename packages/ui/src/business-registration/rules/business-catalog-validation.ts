import type { BusinessCategory } from "@aqui-suena/api/categories";
import {
  BUSINESS_PRODUCT_CONDITIONS,
  BUSINESS_SERVICE_MODALITIES,
  type BusinessProductCondition,
  type BusinessProductTemplate,
  type BusinessServiceModality,
  businessProductTemplate,
} from "@aqui-suena/api/client/business-catalog";
import { parseBusinessPriceCents } from "@aqui-suena/ui/business-registration/catalog";

export type BusinessProductFieldErrors = {
  readonly name?: "required";
  readonly price?: "required" | "invalid";
  readonly condition?: "required";
  readonly ownsMedia?: "required";
};

export type BusinessServiceFieldErrors = {
  readonly name?: "required";
  readonly description?: "required";
  readonly modality?: "required";
  readonly price?: "invalid";
};

export type BusinessWorkEntryFieldErrors = {
  readonly title?: "required";
  readonly description?: "required";
};

function hasText(value: string): boolean {
  return value.trim().length > 0;
}

export function validateBusinessProductForm({
  name,
  priceCents,
  condition,
  ownsMedia,
  category,
  template: explicitTemplate,
}: {
  readonly name: string;
  readonly priceCents: number | null;
  readonly condition: BusinessProductCondition | null;
  readonly ownsMedia: boolean;
  readonly category?: BusinessCategory | null;
  readonly template?: BusinessProductTemplate;
}): BusinessProductFieldErrors {
  const errors: Record<string, string> = {};
  const template =
    explicitTemplate ?? (category !== undefined ? businessProductTemplate(category) : undefined);

  if (!hasText(name)) {
    errors.name = "required";
  }

  if (priceCents === null || priceCents <= 0) {
    errors.price = priceCents === null ? "required" : "invalid";
  }

  if (
    template === "auto-parts" &&
    (condition === null || !BUSINESS_PRODUCT_CONDITIONS.includes(condition))
  ) {
    errors.condition = "required";
  }

  if (!ownsMedia) {
    errors.ownsMedia = "required";
  }

  return errors as BusinessProductFieldErrors;
}

export function validateBusinessServiceForm({
  kind,
  name,
  description,
  modality,
  priceText,
}: {
  readonly kind: "professional" | "trade";
  readonly name: string;
  readonly description?: string;
  readonly modality?: BusinessServiceModality | null;
  readonly priceText?: string;
}): BusinessServiceFieldErrors {
  const errors: Record<string, string> = {};

  if (!hasText(name)) {
    errors.name = "required";
  }

  if (
    priceText !== undefined &&
    priceText.trim().length > 0 &&
    parseBusinessPriceCents(priceText) === null
  ) {
    errors.price = "invalid";
  }

  if (kind === "professional") {
    if (!hasText(description ?? "")) {
      errors.description = "required";
    }

    if (
      modality === undefined ||
      modality === null ||
      !BUSINESS_SERVICE_MODALITIES.includes(modality)
    ) {
      errors.modality = "required";
    }
  }

  return errors as BusinessServiceFieldErrors;
}

export function validateBusinessWorkEntryForm({
  title,
  description,
}: {
  readonly title: string;
  readonly description: string;
}): BusinessWorkEntryFieldErrors {
  const errors: Record<string, string> = {};

  if (!hasText(title)) {
    errors.title = "required";
  }

  if (!hasText(description)) {
    errors.description = "required";
  }

  return errors as BusinessWorkEntryFieldErrors;
}
