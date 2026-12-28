import { animations } from "@aqui-suena/config/animations";
import {
  BREAKPOINT_LG,
  BREAKPOINT_MD,
  BREAKPOINT_XL,
  BREAKPOINT_XXL,
} from "@aqui-suena/config/breakpoints";
import { baseDarkTheme, baseLightTheme } from "@aqui-suena/config/tamagui-base-themes";
import { fonts } from "@aqui-suena/config/tamagui-fonts";
import { media } from "@aqui-suena/config/tamagui-media";
import { defaultSizing } from "@aqui-suena/config/tamagui-sizing";
import { settings } from "@tamagui/config/settings";
import { shorthands } from "@tamagui/shorthands/v4";
import { tokens } from "@tamagui/themes/v5-tokens";
import { createTamagui } from "tamagui";

// Canonical Tamagui configuration for Aquí Suena.
// Preset tokens, shorthands, fonts, media, settings and sizing are imported
// piecewise so the bundle skips the preset's 390 generated themes; only the
// base tokens still read by the app and Tamagui settings remain in
// tamagui-base-themes. Extend here (never in apps). The animation driver is
// platform-split: CSS on web, RN Animated on native.
//
// Brand palette (additive only: no preset token is edited). The default
// preset ships no color token group, so `brand` adds one, following the
// preset's numeric-ramp pattern (ascending lightness, like space/size):
// night-plum surfaces brand1 (deepest) to brand6 (lightest), a warm amber
// accent with hover/press states, and cream text with a muted variant.
// brandSuccess/brandDanger are the player status-dot colors (green playing,
// red error); they live here because Tamagui style props only accept tokens,
// not arbitrary hex values under strict TS.
const brand = {
  brand1: "#150e22",
  brand2: "#1e1430",
  brand3: "#2a1c42",
  brand4: "#3a2857",
  brand5: "#4e3a6e",
  brand6: "#665085",
  brandAccent: "#e9a13b",
  brandAccentHover: "#f2b45c",
  brandAccentPress: "#c77f22",
  brandCream: "#f8f1de",
  brandCreamMuted: "#cdbfa4",
  brandSuccess: "#3dd68c",
  brandDanger: "#e5484d",
} as const;

const nocheBrasa = {
  nocheBg: "#0F1720",
  nocheSurface: "#172230",
  nocheSurface2: "#1F2D3E",
  nocheBorder: "#2C3E52",
  nocheText: "#F2F5F7",
  nocheMuted: "#A3B3C2",
  nocheAccent: "#FF8A65",
  nocheOnAccent: "#1A1008",
  nocheOk: "#3CCFA8",
  nocheError: "#FF6B6B",
  brasaBg: "#F6F3EE",
  brasaSurface: "#FFFFFF",
  brasaSurface2: "#EDE8E0",
  brasaBorder: "#DDD5C9",
  brasaText: "#1B2430",
  brasaMuted: "#566170",
  brasaAccent: "#C8431D",
  brasaOnAccent: "#FFFFFF",
  brasaOk: "#0B7A63",
  brasaError: "#C62F3A",
  // One hue per business category so the sidebar chip identifies the type
  // by color: bright shades for the dark Noche surface, deep shades for the
  // light Brasa surface. "Other" deliberately stays on `muted`.
  nocheCategoryFood: "#F2B84B",
  nocheCategoryHealth: "#4ED8A6",
  nocheCategoryRetail: "#5CA8FF",
  nocheCategoryServices: "#B18AFF",
  nocheCategoryComputing: "#4EC9E8",
  brasaCategoryFood: "#B3730E",
  brasaCategoryHealth: "#0E7A52",
  brasaCategoryRetail: "#1D5FC2",
  brasaCategoryServices: "#6C3FB5",
  brasaCategoryComputing: "#0E7490",
} as const;

// Theme alias layer (additive: default preset themes stay untouched).
// Components will speak generic names ($surface, $text…); each theme
// decides what those mean. Hexes live once in nocheBrasa — these objects
// only reference them, never copy them.
const nocheTheme = {
  bg: nocheBrasa.nocheBg,
  surface: nocheBrasa.nocheSurface,
  surface2: nocheBrasa.nocheSurface2,
  borderColor: nocheBrasa.nocheBorder,
  text: nocheBrasa.nocheText,
  muted: nocheBrasa.nocheMuted,
  accent: nocheBrasa.nocheAccent,
  onAccent: nocheBrasa.nocheOnAccent,
  ok: nocheBrasa.nocheOk,
  error: nocheBrasa.nocheError,
  categoryFood: nocheBrasa.nocheCategoryFood,
  categoryHealth: nocheBrasa.nocheCategoryHealth,
  categoryRetail: nocheBrasa.nocheCategoryRetail,
  categoryServices: nocheBrasa.nocheCategoryServices,
  categoryComputing: nocheBrasa.nocheCategoryComputing,
} as const;

const brasaTheme = {
  bg: nocheBrasa.brasaBg,
  surface: nocheBrasa.brasaSurface,
  surface2: nocheBrasa.brasaSurface2,
  borderColor: nocheBrasa.brasaBorder,
  text: nocheBrasa.brasaText,
  muted: nocheBrasa.brasaMuted,
  accent: nocheBrasa.brasaAccent,
  onAccent: nocheBrasa.brasaOnAccent,
  ok: nocheBrasa.brasaOk,
  error: nocheBrasa.brasaError,
  categoryFood: nocheBrasa.brasaCategoryFood,
  categoryHealth: nocheBrasa.brasaCategoryHealth,
  categoryRetail: nocheBrasa.brasaCategoryRetail,
  categoryServices: nocheBrasa.brasaCategoryServices,
  categoryComputing: nocheBrasa.brasaCategoryComputing,
} as const;

const mediaQueryForceNonOverlap = 0.02;

const appMedia = {
  ...media,
  md: { minWidth: BREAKPOINT_MD },
  lg: { minWidth: BREAKPOINT_LG },
  xl: { minWidth: BREAKPOINT_XL },
  xxl: { minWidth: BREAKPOINT_XXL },
  "max-md": { maxWidth: BREAKPOINT_MD - mediaQueryForceNonOverlap },
  "max-lg": { maxWidth: BREAKPOINT_LG - mediaQueryForceNonOverlap },
  "max-xl": { maxWidth: BREAKPOINT_XL - mediaQueryForceNonOverlap },
  "max-xxl": { maxWidth: BREAKPOINT_XXL - mediaQueryForceNonOverlap },
} as const;

const tamaguiConfig = createTamagui({
  animations,
  fonts,
  media: appMedia,
  settings,
  shorthands,
  sizing: defaultSizing,
  tokens: {
    ...tokens,
    color: {
      ...brand,
      ...nocheBrasa,
    },
  },
  themes: {
    light: { ...baseLightTheme, ...brasaTheme },
    dark: { ...baseDarkTheme, ...nocheTheme },
    noche: {
      ...baseDarkTheme,
      ...nocheTheme,
    },
    brasa: {
      ...baseLightTheme,
      ...brasaTheme,
    },
  },
});

export type AppConfig = typeof tamaguiConfig;

declare module "tamagui" {
  interface TamaguiCustomConfig extends AppConfig {}
}

export default tamaguiConfig;
