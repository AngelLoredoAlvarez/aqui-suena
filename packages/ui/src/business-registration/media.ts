import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { businessLogoSize } from "@aqui-suena/ui/business-detail/components/business-logo";
import {
  BUSINESS_MEDIA_MAX_BYTES,
  BUSINESS_MEDIA_MAX_EDGE,
} from "@aqui-suena/ui/business-registration/media-constraints";

export { BUSINESS_MEDIA_MAX_BYTES, BUSINESS_MEDIA_MAX_EDGE };

export type BusinessMediaKind = "logo" | "cover" | "flyer";

export type BusinessFlyerMediaLayout = {
  readonly width: number | "100%";
  readonly height: number;
  readonly rounded: number;
};

export const BUSINESS_FLYER_LAYOUT: Readonly<Record<AuthVariant, BusinessFlyerMediaLayout>> = {
  mobile: { width: "100%", height: 480, rounded: 24 },
  tablet: { width: 260, height: 420, rounded: 24 },
  web: { width: 347, height: 560, rounded: 24 },
};

export function businessFlyerMediaLayout(variant: AuthVariant): BusinessFlyerMediaLayout {
  return BUSINESS_FLYER_LAYOUT[variant];
}

export type BusinessMediaSelection = {
  readonly uri: string;
  readonly mimeType: string;
};

export type BusinessMediaPicker = () => Promise<BusinessMediaSelection | null>;

export type BusinessRegistrationMediaLayout = {
  readonly logoSize: number;
  readonly logoRounded: number;
  readonly coverHeight: number;
};

const REGISTRATION_COVER_HEIGHT: Readonly<Record<AuthVariant, number>> = {
  mobile: 84,
  tablet: 108,
  web: 156,
};

export function businessRegistrationMediaLayout(
  variant: AuthVariant,
): BusinessRegistrationMediaLayout {
  const detailVariant = variant === "mobile" ? "mobile" : "web";
  const spacious = variant === "web";
  const logoSize = businessLogoSize({ variant: detailVariant, spacious });

  return {
    logoSize,
    logoRounded: logoSize >= 88 ? 24 : 20,
    coverHeight: REGISTRATION_COVER_HEIGHT[variant],
  };
}
