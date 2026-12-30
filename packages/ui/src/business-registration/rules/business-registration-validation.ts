import {
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import {
  BUSINESS_PHONE_MAX_DIGITS,
  isValidBusinessName,
} from "@aqui-suena/ui/business-registration/rules/input-masks";
import {
  isValidBusinessDate,
  isValidBusinessTimeRange,
} from "@aqui-suena/ui/business-registration/rules/schedule";
import {
  BUSINESS_DELIVERY_CONDITIONS,
  type BusinessCategorySelection,
  type BusinessCategoryStepErrors,
  type BusinessDeliveryCondition,
  type BusinessDetailsDraft,
  type BusinessDetailsFieldErrors,
} from "@aqui-suena/ui/business-registration/types";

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
    digits.length > BUSINESS_PHONE_MAX_DIGITS
  ) {
    return "invalid";
  }

  return null;
}

function validWeeklyHours(details: BusinessDetailsDraft): boolean {
  return details.weeklyHours.every(
    (entry) =>
      Number.isInteger(entry.day) &&
      entry.day >= 0 &&
      entry.day <= 6 &&
      isValidBusinessTimeRange(entry.open, entry.close),
  );
}

function validSpecialHours(details: BusinessDetailsDraft): boolean {
  const seenDates = new Set<string>();

  return details.specialHours.every((entry) => {
    if (!hasText(entry.label) || !isValidBusinessDate(entry.date)) {
      return false;
    }

    if (seenDates.has(entry.date)) {
      return false;
    }

    seenDates.add(entry.date);

    return (
      entry.closed ||
      (entry.ranges.length > 0 &&
        entry.ranges.every((range) => isValidBusinessTimeRange(range.open, range.close)))
    );
  });
}

function isDeliveryCondition(value: string): value is BusinessDeliveryCondition {
  return (BUSINESS_DELIVERY_CONDITIONS as readonly string[]).includes(value);
}

function deliveryConditionsProblem(details: BusinessDetailsDraft): "required" | "invalid" | null {
  if (!details.delivery || details.deliveryPricing !== "paid") {
    return null;
  }

  if (details.deliveryConditions.length === 0) {
    return "required";
  }

  if (!details.deliveryConditions.every(isDeliveryCondition)) {
    return "invalid";
  }

  if (details.deliveryConditions.includes("other") && !hasText(details.deliveryConditionOther)) {
    return "invalid";
  }

  return null;
}

export function validateBusinessCategorySelection(
  selection: BusinessCategorySelection,
): BusinessCategoryStepErrors {
  const errors: BusinessCategoryStepErrors = {};

  if (selection.category === null || !isRegistrationBusinessCategory(selection.category)) {
    errors.category = "required";
    return errors;
  }

  if (selection.category === "trades" || selection.category === "professional") {
    if (
      selection.subcategory === null ||
      !isRegistrationBusinessSubcategory(selection.subcategory) ||
      !isSubcategoryOf(selection.category, selection.subcategory)
    ) {
      errors.subcategory = "required";

      return errors;
    }
  }

  return errors;
}

export function validateBusinessDetails(details: BusinessDetailsDraft): BusinessDetailsFieldErrors {
  const errors: BusinessDetailsFieldErrors = {};

  if (!hasText(details.name)) {
    errors.name = "required";
  } else if (!isValidBusinessName(details.name)) {
    errors.name = "invalid";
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

  if (!validWeeklyHours(details)) {
    errors.weeklyHours = "invalid";
  }

  if (!validSpecialHours(details)) {
    errors.specialHours = "invalid";
  }

  const deliveryConditions = deliveryConditionsProblem(details);

  if (deliveryConditions !== null) {
    errors.deliveryConditions = deliveryConditions;
  }

  if (!details.ownsMedia) {
    errors.ownsMedia = "required";
  }

  return errors;
}
