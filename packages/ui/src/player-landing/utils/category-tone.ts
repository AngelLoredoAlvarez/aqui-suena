export type CategoryTone =
  | "categoryFood"
  | "categoryHealth"
  | "categoryRetail"
  | "categoryServices"
  | "categoryComputing"
  | "muted";

const TONES: Readonly<Record<string, CategoryTone>> = {
  food: "categoryFood",
  beverages: "categoryRetail",
  health: "categoryHealth",
  "auto-parts": "categoryRetail",
  hardware: "categoryRetail",
  computing: "categoryComputing",
  clothing: "categoryRetail",
  beauty: "categoryServices",
  trades: "categoryServices",
  professional: "categoryServices",
};

/**
 * Only known categories get a hue; "other" and unknown values stay neutral.
 * The chip keeps its localized text, so the color is a second cue, never the
 * only one.
 */
export function categoryTone(category: string): CategoryTone {
  return TONES[category] ?? "muted";
}
