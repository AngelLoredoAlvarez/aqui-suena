import type { Dictionary } from "@aqui-suena/ui/i18n";

export type SupportSuggestion = {
  readonly label: string;
  readonly prompt: string;
};

const CATEGORY_VALUES = [
  "food",
  "hardware",
  "auto-parts",
  "computing",
  "dentist",
  "beauty",
  "health",
  "trades",
  "professional",
] as const;

export function supportSuggestionChips(dictionary: Dictionary): SupportSuggestion[] {
  return [
    ...CATEGORY_VALUES.map((value) => ({
      label: dictionary.category(value),
      prompt: dictionary.assistantPromptCategory(value),
    })),
    { label: dictionary.openNowFilter, prompt: dictionary.assistantPromptOpenNow },
    { label: dictionary.deliveryFilter, prompt: dictionary.assistantPromptDelivery },
  ];
}
