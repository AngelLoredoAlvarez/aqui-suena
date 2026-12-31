import {
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import {
  type BusinessCatalogKind,
  businessCatalogKind,
} from "@aqui-suena/api/client/business-catalog";
import {
  businessDetailsPath,
  businessRegistrationCatalogRootPath,
  businessRegistrationRoutes,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration/routes";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export type BusinessRegistrationStepId =
  "category" | "subcategory" | "details" | "plan" | "flyer" | "catalog" | "publish";

export type BusinessRegistrationStepTab = {
  readonly id: BusinessRegistrationStepId;
  readonly target: string;
  readonly enabled: boolean;
  readonly current: boolean;
  readonly completed: boolean;
  readonly subcategoryCategory?: "trades" | "professional";
  readonly catalogKind?: BusinessCatalogKind;
};

export function businessRegistrationCategoryComplete(
  classification: BusinessClassificationDraft,
): boolean {
  if (classification.category === null) {
    return false;
  }

  return isRegistrationBusinessCategory(classification.category);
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
    isRegistrationBusinessSubcategory(subcategory) &&
    isSubcategoryOf(classification.category, subcategory)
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

export function businessRegistrationCatalogKind({
  classification,
  plan,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly plan: BusinessPlanDraft | undefined;
}): BusinessCatalogKind | null {
  return businessCatalogKind({
    category: classification.category,
    planId: plan?.planId ?? null,
  });
}

export function businessRegistrationStepTabs({
  classification,
  details,
  plan,
  flyer,
  activeStep,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details?: BusinessDetailsDraft;
  readonly plan?: BusinessPlanDraft;
  readonly flyer?: BusinessFlyerDraft;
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

  const flyerEnabled = detailsComplete && businessRegistrationPlanComplete(plan);
  const catalogKind = businessRegistrationCatalogKind({ classification, plan });
  const catalogEnabled = flyerEnabled && catalogKind !== null;

  tabs.push(
    {
      id: "plan",
      target: detailsComplete ? businessRegistrationRoutes.plan : "",
      enabled: detailsComplete,
      current: activeStep === "plan",
      completed: detailsComplete && businessRegistrationPlanComplete(plan),
    },
    {
      id: "flyer",
      target: flyerEnabled ? businessRegistrationRoutes.flyer : "",
      enabled: flyerEnabled,
      current: activeStep === "flyer",
      completed: flyer?.ownsMedia === true,
    },
  );

  if (catalogKind !== null) {
    tabs.push({
      id: "catalog",
      target: catalogEnabled ? businessRegistrationCatalogRootPath(catalogKind) : "",
      enabled: catalogEnabled,
      current: activeStep === "catalog",
      completed: false,
      catalogKind,
    });
  }

  tabs.push({
    id: "publish",
    target: "",
    enabled: false,
    current: activeStep === "publish",
    completed: false,
  });

  return tabs;
}
