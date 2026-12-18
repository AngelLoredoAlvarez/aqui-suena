import { fitSkeletonCount } from "@aqui-suena/ui/shared/skeleton-fit";

export const SIDEBAR_SKELETON_CARD_HEIGHT = 70;
export const SIDEBAR_SKELETON_CARD_GAP = 10;

const SIDEBAR_CHROME_HEIGHT = 152;
const SIDEBAR_DOCK_SPACE = 12 + 102;

export function sidebarSkeletonCardCount({
  viewportHeight,
  desktop,
  compact,
  insetsTop = 0,
  insetsBottom = 0,
}: {
  readonly viewportHeight: number;
  readonly desktop: boolean;
  readonly compact: boolean;
  readonly insetsTop?: number;
  readonly insetsBottom?: number;
}): number {
  const shellTop = desktop ? 0 : 8;
  const header = desktop ? 64 : 48;
  const bodyTop = desktop ? 20 : 12;
  const bottom = compact ? 16 : 12;

  const reservedHeight =
    shellTop +
    header +
    bodyTop +
    SIDEBAR_CHROME_HEIGHT +
    SIDEBAR_DOCK_SPACE +
    bottom +
    insetsTop +
    insetsBottom;

  return fitSkeletonCount({
    viewportHeight,
    reservedHeight,
    itemHeight: SIDEBAR_SKELETON_CARD_HEIGHT,
    itemGap: SIDEBAR_SKELETON_CARD_GAP,
    min: 2,
    max: 8,
    fallback: 3,
  });
}
