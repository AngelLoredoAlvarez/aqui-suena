import type { BusinessCatalogKind } from "@aqui-suena/api/client/business-catalog";
import {
  businessRegistrationCatalogRootPath,
  businessRegistrationResumePath,
} from "@aqui-suena/ui/business-registration/routes";
import {
  businessRegistrationCatalogComplete,
  businessRegistrationCatalogKind,
  businessRegistrationFlyerComplete,
  businessRegistrationPlanAvailable,
  businessRegistrationPlanComplete,
} from "@aqui-suena/ui/business-registration/step-navigation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessDraftCatalog,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export function businessRegistrationCatalogRouteGuard({
  classification,
  details,
  plan,
  flyer,
  catalog,
  allowed,
  requireCatalogComplete = false,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft | undefined;
  readonly plan: BusinessPlanDraft | undefined;
  readonly flyer: BusinessFlyerDraft | undefined;
  readonly catalog?: BusinessDraftCatalog | undefined;
  readonly allowed: readonly BusinessCatalogKind[];
  readonly requireCatalogComplete?: boolean;
}): string | null {
  if (
    !businessRegistrationPlanAvailable(classification, details) ||
    !businessRegistrationPlanComplete(plan) ||
    !businessRegistrationFlyerComplete(flyer)
  ) {
    return businessRegistrationResumePath(classification, details, plan);
  }

  const kind = businessRegistrationCatalogKind({ classification, plan });

  if (kind === null) {
    return businessRegistrationResumePath(classification, details, plan);
  }

  if (
    requireCatalogComplete &&
    !businessRegistrationCatalogComplete({ classification, plan, catalog })
  ) {
    return businessRegistrationCatalogRootPath(kind);
  }

  return allowed.includes(kind) ? null : businessRegistrationCatalogRootPath(kind);
}
