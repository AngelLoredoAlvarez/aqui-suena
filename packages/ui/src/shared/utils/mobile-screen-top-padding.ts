const MOBILE_SCREEN_TOP_PADDING = 8;

export function mobileScreenTopPadding(insetsTop: number, isCompact: boolean): number {
  return MOBILE_SCREEN_TOP_PADDING + (isCompact ? insetsTop : 0);
}
