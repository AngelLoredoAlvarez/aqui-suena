import { layoutVariantForMedia, type ResponsiveLayout } from "@aqui-suena/config/breakpoints";
import { useEffect, useState } from "react";
import { useMedia } from "tamagui";

export type WebResponsiveState = ResponsiveLayout & {
  readonly ready: boolean;
};

export function useResponsive(): WebResponsiveState {
  const media = useMedia();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  return {
    ready,
    isCompact: !media.md,
    isTablet: media.md && !media.xl,
    isWide: media.md,
    isDesktop: media.xl,
    variant: layoutVariantForMedia({ md: media.md, xl: media.xl }),
  };
}
