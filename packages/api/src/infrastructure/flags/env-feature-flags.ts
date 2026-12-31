import {
  FEATURE_FLAG_DEFAULTS,
  type FeatureFlagKey,
  type FeatureFlags,
} from "@aqui-suena/api/domain/flags/feature-flags";

const ENV_NAMES: Record<FeatureFlagKey, string> = {
  mediaContext: "MEDIA_CONTEXT_ENABLED",
  spotsUpload: "SPOTS_UPLOAD_ENABLED",
  supportAssistant: "SUPPORT_ASSISTANT_ENABLED",
  supportConversations: "SUPPORT_CONVERSATIONS_ENABLED",
  supportLearnedVariants: "SUPPORT_LEARNED_VARIANTS_ENABLED",
};

export type FeatureFlagEnv = Record<string, string | undefined>;

export function parseFeatureFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (value === "true") return true;
  if (value === "false") return false;

  return defaultValue;
}

export class EnvFeatureFlags implements FeatureFlags {
  constructor(private readonly env: FeatureFlagEnv) {}

  async isEnabled(key: FeatureFlagKey): Promise<boolean> {
    return parseFeatureFlag(this.env[ENV_NAMES[key]], FEATURE_FLAG_DEFAULTS[key]);
  }
}
