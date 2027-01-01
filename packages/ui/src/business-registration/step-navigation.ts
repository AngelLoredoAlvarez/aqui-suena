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
  BusinessDraftCatalog,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export type BusinessRegistrationStepId =
  "category" | "subcategory" | "details" | "plan" | "flyer" | "catalog" | "spot" | "publish";

export type BusinessRegistrationStepTab = {
  readonly id: BusinessRegistrationStepId;
  readonly target: string;
  readonly enabled: boolean;
  readonly current: boolean;
  readonly completed: boolean;
  readonly subcategoryCategory?: "trades" | "professional";
  readonly catalogKind?: BusinessCatalogKind;
};

export function businessRegistrationResumePath(
  classification: BusinessClassificationDraft,
  details?: BusinessDetailsDraft,
  plan?: BusinessPlanDraft,
): string {
  const { category } = classification;

  if (category === null || !isRegistrationBusinessCategory(category)) {
    return businessRegistrationRoutes.category;
  }

  if (category === "trades" || category === "professional") {
    const subcategory = classification.subcategory;

    const complete =
      subcategory !== null &&
      isRegistrationBusinessSubcategory(subcategory) &&
      isSubcategoryOf(category, subcategory);

    if (!complete) {
      return businessSubcategoryPath(category);
    }
  }

  if (details !== undefined && Object.keys(validateBusinessDetails(details)).length === 0) {
    if (plan !== undefined && plan.planId !== null) {
      return businessRegistrationRoutes.flyer;
    }

    return businessRegistrationRoutes.plan;
  }

  return businessDetailsPath(classification);
}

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

export function businessRegistrationFlyerComplete(flyer: BusinessFlyerDraft | undefined): boolean {
  return flyer?.ownsMedia === true;
}

export function businessRegistrationCatalogComplete({
  classification,
  plan,
  catalog,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly plan: BusinessPlanDraft | undefined;
  readonly catalog: BusinessDraftCatalog | undefined;
}): boolean {
  const kind = businessRegistrationCatalogKind({ classification, plan });

  if (kind === null || catalog === undefined) {
    return false;
  }

  if (kind === "products") {
    return catalog.products.length > 0;
  }

  if (kind === "professional-services") {
    return catalog.services.length > 0;
  }

  return catalog.services.length > 0 || catalog.workEntries.length > 0;
}

export function businessRegistrationStepTabs({
  classification,
  details,
  plan,
  flyer,
  catalog,
  spotEnabled = false,
  activeStep,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details?: BusinessDetailsDraft;
  readonly plan?: BusinessPlanDraft;
  readonly flyer?: BusinessFlyerDraft;
  readonly catalog: BusinessDraftCatalog | undefined;
  readonly spotEnabled?: boolean;
  readonly activeStep: BusinessRegistrationStepId;
}): readonly BusinessRegistrationStepTab[] {
  const categoryComplete = businessRegistrationCategoryComplete(classification);

  const classificationComplete = businessRegistrationClassificationComplete(classification);

  const detailsComplete = businessRegistrationPlanAvailable(classification, details);

  const planComplete = detailsComplete && businessRegistrationPlanComplete(plan);

  const flyerComplete = planComplete && businessRegistrationFlyerComplete(flyer);

  const catalogKind = businessRegistrationCatalogKind({ classification, plan });

  const catalogEnabled = flyerComplete && catalogKind !== null;

  const catalogComplete =
    catalogEnabled && businessRegistrationCatalogComplete({ classification, plan, catalog });

  const publishEnabled = catalogKind !== null ? catalogComplete : flyerComplete;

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
      enabled: categoryComplete,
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
      completed: planComplete,
    },
    {
      id: "flyer",
      target: planComplete ? businessRegistrationRoutes.flyer : "",
      enabled: planComplete,
      current: activeStep === "flyer",
      completed: flyerComplete,
    },
  );

  if (catalogKind !== null) {
    tabs.push({
      id: "catalog",
      target: catalogEnabled ? businessRegistrationCatalogRootPath(catalogKind) : "",
      enabled: catalogEnabled,
      current: activeStep === "catalog",
      completed: catalogComplete,
      catalogKind,
    });
  }

  if (spotEnabled && catalogKind !== null) {
    tabs.push({
      id: "spot",
      target: catalogComplete ? businessRegistrationRoutes.spot : "",
      enabled: catalogComplete,
      current: activeStep === "spot",
      completed: false,
    });
  }

  tabs.push({
    id: "publish",
    target: publishEnabled ? businessRegistrationRoutes.publish : "",
    enabled: publishEnabled,
    current: activeStep === "publish",
    completed: false,
  });

  return tabs;
}
