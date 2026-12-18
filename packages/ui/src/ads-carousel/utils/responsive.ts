import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";

export type ResponsiveMedia = {
  readonly md: boolean;
  readonly lg: boolean;
  readonly xl: boolean;
};

// The card fills its column from the wide layout up; below it keeps the phone canvas.
export function getResponsiveCarouselMaxW(media: ResponsiveMedia): number {
  return pageCanvasWidth(media.md);
}

export function getResponsiveFlyerWidth(media: ResponsiveMedia): number | undefined {
  if (media.xl) {
    return 480;
  }
  if (media.lg || media.md) {
    return 330;
  }
  return undefined;
}

export function getViewBusinessFontSize(media: ResponsiveMedia): number {
  if (media.xl) {
    return 17;
  }
  if (media.lg || media.md) {
    return 16;
  }
  return 15;
}

export function getNameFontSize(media: ResponsiveMedia): number {
  if (media.xl) {
    return 26;
  }

  if (media.lg || media.md) {
    return 24;
  }

  return 22;
}

export function getViewBusinessLabelWidth(
  detailsWidth: number | undefined,
  isWide: boolean,
): number | undefined {
  if (detailsWidth === undefined || detailsWidth <= 0) {
    return undefined;
  }

  const reserved = isWide ? 48 + 36 + 18 + 8 : 32 + 44 + 18 + 8;

  return Math.max(1, detailsWidth - reserved);
}
