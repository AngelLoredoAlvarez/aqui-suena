import type { ScopeReason } from "@aqui-suena/api/domain/support/scope/support-scope-gate";

export interface SupportScopeMetrics {
  record(reason: ScopeReason): Promise<void>;
}
