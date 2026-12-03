export const FEATURE_FLAG_DEFAULTS = {
  mediaContext: false,
  supportAssistant: true,
} as const;

export type FeatureFlagKey = keyof typeof FEATURE_FLAG_DEFAULTS;

export type FeatureFlagContext = {
  readonly accountId?: string;
  readonly businessId?: string;
  readonly planId?: string;
};

export interface FeatureFlags {
  isEnabled(key: FeatureFlagKey, context?: FeatureFlagContext): Promise<boolean>;
}
