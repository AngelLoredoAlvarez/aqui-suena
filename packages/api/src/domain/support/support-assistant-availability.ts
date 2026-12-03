import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";

export class SupportAssistantAvailability {
  constructor(private readonly flags?: Pick<FeatureFlags, "isEnabled">) {}

  async isEnabled(): Promise<boolean> {
    if (this.flags === undefined) {
      return true;
    }

    try {
      return await this.flags.isEnabled("supportAssistant");
    } catch {
      return true;
    }
  }
}
