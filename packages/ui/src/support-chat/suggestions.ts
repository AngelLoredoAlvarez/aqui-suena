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
    { label: dictionary.allFilter, prompt: dictionary.assistantPromptAll },
    ...CATEGORY_VALUES.map((value) => {
      const label = dictionary.category(value);

      return { label, prompt: dictionary.assistantPromptCategory(label) };
    }),
    { label: dictionary.openNowFilter, prompt: dictionary.assistantPromptOpenNow },
    { label: dictionary.deliveryFilter, prompt: dictionary.assistantPromptDelivery },
  ];
}
