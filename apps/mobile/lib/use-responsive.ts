import {
  BREAKPOINT_MD,
  BREAKPOINT_XL,
  layoutVariantForWidth,
  type ResponsiveLayout,
} from "@aqui-suena/config/breakpoints";
import { useWindowDimensions } from "react-native";

export function useResponsive(): ResponsiveLayout {
  const { width } = useWindowDimensions();

  return {
    isCompact: width < BREAKPOINT_MD,
    isTablet: width >= BREAKPOINT_MD && width < BREAKPOINT_XL,
    isWide: width >= BREAKPOINT_MD,
    isDesktop: width >= BREAKPOINT_XL,
    variant: layoutVariantForWidth(width),
  };
}
