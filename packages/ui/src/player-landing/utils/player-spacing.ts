import type { PlayerCardPosition } from "@aqui-suena/ui/state";

export type PlayerInsets = {
  readonly top: number;
  readonly bottom: number;
};

export function contentTopPadding(isDesktopLayout: boolean): number {
  return isDesktopLayout ? 20 : 12;
}

export function landingTopPadding(position: PlayerCardPosition, isDesktopLayout: boolean): number {
  return position === "top" ? 12 : contentTopPadding(isDesktopLayout);
}

export function landingShellTopPadding(insetsTop: number, isDesktopLayout: boolean): number {
  return insetsTop + (isDesktopLayout ? 0 : 8);
}

export function playerSpacing(isWide: boolean, insets: PlayerInsets) {
  return {
    paddingTop: (isWide ? 24 : 20) + insets.top,
    paddingBottom: (isWide ? 24 : 8) + insets.bottom,
  };
}
