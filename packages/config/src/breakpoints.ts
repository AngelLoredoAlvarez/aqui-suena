export const BREAKPOINT_MD = 768;
export const BREAKPOINT_LG = 1024;
export const BREAKPOINT_XL = 1280;
export const BREAKPOINT_XXL = 1536;

export const CANVAS_PHONE = 390;
export const CANVAS_TABLET = 1024;
export const CANVAS_WIDE = 1440;

export type LayoutVariant = "mobile" | "tablet" | "web";

export type ResponsiveLayout = {
  readonly isCompact: boolean;
  readonly isTablet: boolean;
  readonly isWide: boolean;
  readonly isDesktop: boolean;
  readonly variant: LayoutVariant;
};

export function layoutVariantForWidth(width: number): LayoutVariant {
  if (width >= BREAKPOINT_XL) {
    return "web";
  }

  return width >= BREAKPOINT_MD ? "tablet" : "mobile";
}

export function layoutVariantForMedia(media: {
  readonly md?: boolean;
  readonly xl?: boolean;
}): LayoutVariant {
  if (media.xl === true) {
    return "web";
  }

  return media.md === true ? "tablet" : "mobile";
}

export function pageCanvasWidth(isWide: boolean): number {
  return isWide ? CANVAS_WIDE : CANVAS_PHONE;
}
