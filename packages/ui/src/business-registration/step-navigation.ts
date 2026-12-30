import { isOtherSubcategory, isSubcategoryOf } from "@aqui-suena/api/categories";
import {
  businessDetailsPath,
  businessRegistrationRoutes,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration/routes";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export type BusinessRegistrationStepId =
  "category" | "subcategory" | "details" | "plan" | "publish";

export type BusinessRegistrationStepTab = {
  readonly id: BusinessRegistrationStepId;
  readonly target: string;
  readonly enabled: boolean;
  readonly current: boolean;
  readonly completed: boolean;
  readonly subcategoryCategory?: "trades" | "professional";
};

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function businessRegistrationCategoryComplete(
  classification: BusinessClassificationDraft,
): boolean {
  if (classification.category === null) {
    return false;
  }

  return classification.category !== "other" || hasText(classification.categoryOther);
}

export function businessRegistrationClassificationComplete(
  classification: BusinessClassificationDraft,
): boolean {
  if (!businessRegistrationCategoryComplete(classification)) {
    return false;
  }

  if (classification.category !== "trades" && classification.category !== "professional") {
    return true;
  }

  const subcategory = classification.subcategory;

  return (
    subcategory !== null &&
    isSubcategoryOf(classification.category, subcategory) &&
    (!isOtherSubcategory(subcategory) || hasText(classification.subcategoryOther))
  );
}

export function businessRegistrationDetailsComplete(
  details: BusinessDetailsDraft | undefined,
): boolean {
  return details !== undefined && Object.keys(validateBusinessDetails(details)).length === 0;
}

export function businessRegistrationPlanComplete(plan: BusinessPlanDraft | undefined): boolean {
  return plan !== undefined && plan.planId !== null;
}

export function businessRegistrationPlanAvailable(
  classification: BusinessClassificationDraft,
  details: BusinessDetailsDraft | undefined,
): boolean {
  return (
    businessRegistrationClassificationComplete(classification) &&
    businessRegistrationDetailsComplete(details)
  );
}

export function businessRegistrationStepTabs({
  classification,
  details,
  plan,
  activeStep,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details?: BusinessDetailsDraft;
  readonly plan?: BusinessPlanDraft;
  readonly activeStep: BusinessRegistrationStepId;
}): readonly BusinessRegistrationStepTab[] {
  const categoryComplete = businessRegistrationCategoryComplete(classification);

  const classificationComplete = businessRegistrationClassificationComplete(classification);

  const detailsComplete = businessRegistrationPlanAvailable(classification, details);

  const tabs: BusinessRegistrationStepTab[] = [
    {
      id: "category",
      target: businessRegistrationRoutes.category,
      enabled: true,
      current: activeStep === "category",
      completed: categoryComplete,
    },
  ];

  if (classification.category === "trades" || classification.category === "professional") {
    tabs.push({
      id: "subcategory",
      target: businessSubcategoryPath(classification.category),
      enabled: true,
      current: activeStep === "subcategory",
      completed: classificationComplete,
      subcategoryCategory: classification.category,
    });
  }

  tabs.push({
    id: "details",
    target: classificationComplete
      ? businessDetailsPath(classification)
      : businessRegistrationRoutes.details,
    enabled: classificationComplete,
    current: activeStep === "details",
    completed: detailsComplete,
  });

  tabs.push(
    {
      id: "plan",
      target: detailsComplete ? businessRegistrationRoutes.plan : "",
      enabled: detailsComplete,
      current: activeStep === "plan",
      completed: detailsComplete && businessRegistrationPlanComplete(plan),
    },
    {
      id: "publish",
      target: "",
      enabled: false,
      current: false,
      completed: false,
    },
  );

  return tabs;
}
