import type { PlanId } from "@aqui-suena/api/client/plans";

export type BusinessPublishAcceptance = {
  readonly ageConfirmed: boolean;
  readonly termsAccepted: boolean;
};

export type BusinessPublishFieldErrors = {
  age?: "required";
  terms?: "required";
};

export function businessPublishRequiresPayment(planId: PlanId | null | undefined): boolean {
  return planId === "trades" || planId === "commerce";
}

export function validateBusinessPublishAcceptance(
  acceptance: BusinessPublishAcceptance,
): BusinessPublishFieldErrors {
  const errors: BusinessPublishFieldErrors = {};

  if (!acceptance.ageConfirmed) {
    errors.age = "required";
  }

  if (!acceptance.termsAccepted) {
    errors.terms = "required";
  }

  return errors;
}
