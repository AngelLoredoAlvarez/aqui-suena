import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import {
  EnvFeatureFlags,
  type FeatureFlagEnv,
} from "@aqui-suena/api/infrastructure/flags/env-feature-flags";
import { FlagshipFeatureFlags } from "@aqui-suena/api/infrastructure/flags/flagship-feature-flags";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export function createFeatureFlags(env: WorkerEnv): FeatureFlags {
  const envFlags = new EnvFeatureFlags(env as unknown as FeatureFlagEnv);

  return env.FLAGS === undefined ? envFlags : new FlagshipFeatureFlags(env.FLAGS, envFlags);
}
