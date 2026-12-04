export const MODERATION_CATEGORIES = [
  "sexual",
  "sexual_minors",
  "hate",
  "hate_threatening",
  "harassment",
  "harassment_threatening",
  "self_harm",
  "self_harm_intent",
  "self_harm_instructions",
  "violence",
  "violence_graphic",
  "illicit",
  "illicit_violent",
  "profanity",
] as const;

export type ModerationCategory = (typeof MODERATION_CATEGORIES)[number];

export const BLOCKED_MODERATION_CATEGORIES: ReadonlySet<ModerationCategory> = new Set([
  "sexual",
  "sexual_minors",
  "hate",
  "hate_threatening",
  "harassment",
  "harassment_threatening",
  "self_harm",
  "self_harm_intent",
  "self_harm_instructions",
  "violence_graphic",
  "illicit_violent",
  "profanity",
]);

export type ModerationDecision =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly categories: readonly ModerationCategory[] };

export interface TextModeration {
  check(text: string): Promise<ModerationDecision>;
}

export interface ImageModeration {
  check(image: { readonly bytes: Uint8Array; readonly mime: string }): Promise<ModerationDecision>;
}

export interface ModerationAbuseCounter {
  isBlocked(scopes: readonly string[]): Promise<boolean>;
  record(scopes: readonly string[]): Promise<void>;
}

export const MODERATION_DAILY_ATTEMPT_LIMIT = 3;

export function blockedCategories(categories: readonly ModerationCategory[]): ModerationCategory[] {
  return categories.filter((category) => BLOCKED_MODERATION_CATEGORIES.has(category));
}
