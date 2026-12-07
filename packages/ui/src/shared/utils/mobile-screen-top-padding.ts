const MOBILE_SCREEN_TOP_PADDING = 8;

export function mobileScreenTopPadding(insetsTop: number, isMobile: boolean): number {
  return MOBILE_SCREEN_TOP_PADDING + (isMobile ? insetsTop : 0);
}
