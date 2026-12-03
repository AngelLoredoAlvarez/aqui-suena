import {
  FEATURE_FLAG_DEFAULTS,
  type FeatureFlagContext,
  type FeatureFlagKey,
  type FeatureFlags,
} from "@aqui-suena/api/domain/flags/feature-flags";

export interface FlagshipBinding {
  getBooleanValue(
    flagKey: string,
    defaultValue: boolean,
    context?: Record<string, string>,
  ): Promise<boolean>;
}

function evaluationContext(context?: FeatureFlagContext): Record<string, string> | undefined {
  if (context === undefined) return undefined;

  const result: Record<string, string> = {};

  if (context.accountId !== undefined) result.accountId = context.accountId;
  if (context.businessId !== undefined) result.businessId = context.businessId;
  if (context.planId !== undefined) result.planId = context.planId;

  return Object.keys(result).length === 0 ? undefined : result;
}

export class FlagshipFeatureFlags implements FeatureFlags {
  constructor(
    private readonly binding: FlagshipBinding,
    private readonly fallback: FeatureFlags,
  ) {}

  async isEnabled(key: FeatureFlagKey, context?: FeatureFlagContext): Promise<boolean> {
    try {
      return await this.binding.getBooleanValue(
        key,
        FEATURE_FLAG_DEFAULTS[key],
        evaluationContext(context),
      );
    } catch {
      return this.fallback.isEnabled(key, context);
    }
  }
}
