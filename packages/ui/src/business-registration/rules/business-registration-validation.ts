import { isOtherSubcategory } from "@aqui-suena/api/categories";
import type {
  BusinessCategorySelection,
  BusinessCategoryStepErrors,
  BusinessDetailsDraft,
  BusinessDetailsFieldErrors,
} from "@aqui-suena/ui/business-registration/types";

const PHONE_MAX_DIGITS = 15;
const PHONE_MIN_DIGITS = 7;
const PHONE_ALLOWED = /^[+\d\s().-]+$/;

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function phoneProblem(value: string): "required" | "invalid" | null {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return "required";
  }

  const digits = trimmed.replace(/\D/g, "");

  if (
    !PHONE_ALLOWED.test(trimmed) ||
    digits.length < PHONE_MIN_DIGITS ||
    digits.length > PHONE_MAX_DIGITS
  ) {
    return "invalid";
  }

  return null;
}

export function validateBusinessCategorySelection(
  selection: BusinessCategorySelection,
): BusinessCategoryStepErrors {
  const errors: BusinessCategoryStepErrors = {};

  if (selection.category === null) {
    errors.category = "required";
    return errors;
  }

  if (selection.category === "other" && !hasText(selection.categoryOther)) {
    errors.categoryOther = "required";
  }

  if (selection.category === "trades" || selection.category === "professional") {
    if (selection.subcategory === null) {
      errors.subcategory = "required";
      return errors;
    }

    if (isOtherSubcategory(selection.subcategory) && !hasText(selection.subcategoryOther)) {
      errors.subcategoryOther = "required";
    }
  }

  return errors;
}

export function validateBusinessDetails(details: BusinessDetailsDraft): BusinessDetailsFieldErrors {
  const errors: BusinessDetailsFieldErrors = {};

  if (!hasText(details.name)) {
    errors.name = "required";
  }

  const phone = phoneProblem(details.phone);
  if (phone !== null) {
    errors.phone = phone;
  }

  if (details.whatsapp.trim().length > 0 && phoneProblem(details.whatsapp) !== null) {
    errors.whatsapp = "invalid";
  }

  if (!hasText(details.address)) {
    errors.address = "required";
  }

  if (!details.ownsMedia) {
    errors.ownsMedia = "required";
  }

  return errors;
}
