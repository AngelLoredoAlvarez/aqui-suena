// Pinned subset of the @tamagui/themes/v5 preset light and dark themes.
// Keep only the base tokens the app or Tamagui settings still read; the full
// preset palette ramps and 390 generated themes stay out of the bundle.
export const baseLightTheme = {
  background: "hsla(0, 0%, 97%, 1)",
  color: "hsla(0, 0%, 2%, 1)",
  color5: "hsla(0, 0%, 80%, 1)",
  color11: "hsla(0, 0%, 14%, 1)",
} satisfies Record<string, string>;

export const baseDarkTheme = {
  background: "hsla(0, 0%, 8%, 1)",
  color: "hsla(0, 0%, 100%, 1)",
  color5: "hsla(0, 0%, 20%, 1)",
  color11: "hsla(0, 0%, 80%, 1)",
} satisfies Record<string, string>;
