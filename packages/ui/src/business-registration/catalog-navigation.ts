import type { BusinessCatalogKind } from "@aqui-suena/api/client/business-catalog";
import {
  businessRegistrationCatalogRootPath,
  businessRegistrationResumePath,
} from "@aqui-suena/ui/business-registration/routes";
import {
  businessRegistrationCatalogKind,
  businessRegistrationPlanAvailable,
  businessRegistrationPlanComplete,
} from "@aqui-suena/ui/business-registration/step-navigation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export function businessRegistrationCatalogRouteGuard({
  classification,
  details,
  plan,
  allowed,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft | undefined;
  readonly plan: BusinessPlanDraft | undefined;
  readonly allowed: readonly BusinessCatalogKind[];
}): string | null {
  if (
    !businessRegistrationPlanAvailable(classification, details) ||
    !businessRegistrationPlanComplete(plan)
  ) {
    return businessRegistrationResumePath(classification, details, plan);
  }

  const kind = businessRegistrationCatalogKind({ classification, plan });

  if (kind === null) {
    return businessRegistrationResumePath(classification, details, plan);
  }

  return allowed.includes(kind) ? null : businessRegistrationCatalogRootPath(kind);
}
