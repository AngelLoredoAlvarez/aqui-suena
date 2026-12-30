import type { BusinessFlyerFieldErrors } from "@aqui-suena/ui/business-registration/types";

export function validateBusinessFlyer({
  hasFlyer,
  ownsMedia,
}: {
  readonly hasFlyer: boolean;
  readonly ownsMedia: boolean;
}): BusinessFlyerFieldErrors {
  const errors: BusinessFlyerFieldErrors = {};

  if (!hasFlyer) {
    errors.flyer = "required";
  }

  if (!ownsMedia) {
    errors.ownsMedia = "required";
  }

  return errors;
}
