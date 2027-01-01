import { businessRegistrationCatalogRouteGuard } from "@aqui-suena/ui/business-registration/catalog-navigation";
import { businessPublishRequiresPayment } from "@aqui-suena/ui/business-registration/publish";
import {
  businessRegistrationResumePath,
  businessRegistrationRoutes,
} from "@aqui-suena/ui/business-registration/routes";
import {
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

export function businessRegistrationPublishRouteGuard({
  classification,
  details,
  plan,
  flyer,
  catalog,
}: {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft | undefined;
  readonly plan: BusinessPlanDraft | undefined;
  readonly flyer: BusinessFlyerDraft | undefined;
  readonly catalog: BusinessDraftCatalog | undefined;
}): string | null {
  if (
    !businessRegistrationPlanAvailable(classification, details) ||
    !businessRegistrationPlanComplete(plan)
  ) {
    return businessRegistrationResumePath(classification, details, plan);
  }

  if (businessRegistrationCatalogKind({ classification, plan }) === null) {
    return businessRegistrationFlyerComplete(flyer)
      ? null
      : businessRegistrationResumePath(classification, details, plan);
  }

  return businessRegistrationCatalogRouteGuard({
    classification,
    details,
    plan,
    flyer,
    catalog,
    allowed: ["products", "services", "professional-services"],
    requireCatalogComplete: true,
  });
}

export function businessRegistrationPaymentRouteGuard(input: {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft | undefined;
  readonly plan: BusinessPlanDraft | undefined;
  readonly flyer: BusinessFlyerDraft | undefined;
  readonly catalog: BusinessDraftCatalog | undefined;
}): string | null {
  const publishGuard = businessRegistrationPublishRouteGuard(input);

  if (publishGuard !== null) {
    return publishGuard;
  }

  return businessPublishRequiresPayment(input.plan?.planId)
    ? null
    : businessRegistrationRoutes.publish;
}

export function businessRegistrationPublishedRouteGuard(input: {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft | undefined;
  readonly plan: BusinessPlanDraft | undefined;
  readonly flyer: BusinessFlyerDraft | undefined;
  readonly catalog: BusinessDraftCatalog | undefined;
}): string | null {
  const publishGuard = businessRegistrationPublishRouteGuard(input);

  if (publishGuard !== null) {
    return publishGuard;
  }

  return businessPublishRequiresPayment(input.plan?.planId)
    ? businessRegistrationRoutes.payment
    : null;
}
