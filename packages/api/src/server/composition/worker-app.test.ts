import { R2ObjectStorage } from "@aqui-suena/api/infrastructure/media/r2-object-storage";
import { createWorkerApp, createWorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { describe, expect, it } from "vitest";

function env(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  return { aqui_suena_db: new FakeD1Database().db, ...overrides } as unknown as WorkerEnv;
}

const AI_BUDGET_VARS = {
  AI_ENABLED: "true",
  AI_DAILY_NEURON_BUDGET: "10000",
  AI_MONTHLY_NEURON_BUDGET: "310000",
  AI_OVERAGE_MODE: "block",
} as const;

describe("createWorkerCore", () => {
  it("omits the embedding model, vector index and media storage without bindings", () => {
    const core = createWorkerCore(env());

    expect(core.embeddingModel).toBeUndefined();
    expect(core.vectorIndex).toBeUndefined();
    expect(core.mediaStorage).toBeUndefined();
  });

  it("always wires the plan and directory repositories", () => {
    const core = createWorkerCore(env());

    expect(core.planRepository).toBeDefined();
    expect(core.directoryRepositories).toBeDefined();
  });

  it("wires media storage when R2 credentials are present", () => {
    const core = createWorkerCore(
      env({
        R2_ACCOUNT_ID: "acc",
        R2_ACCESS_KEY_ID: "key",
        R2_SECRET_ACCESS_KEY: "secret",
      }),
    );

    expect(core.mediaStorage).toBeInstanceOf(R2ObjectStorage);
  });

  it("wires the media ingest graph when AI and R2 are configured", () => {
    const core = createWorkerCore(
      env({
        AI: {} as never,
        R2_ACCOUNT_ID: "acc",
        R2_ACCESS_KEY_ID: "key",
        R2_SECRET_ACCESS_KEY: "secret",
        ...AI_BUDGET_VARS,
      }),
    );

    expect(core.featureFlags).toBeDefined();
    expect(core.mediaIngest).toBeDefined();
    expect(core.mediaBackfill).toBeDefined();
    expect(core.mediaReingest).toBeDefined();
  });

  it("wires the AI budget policy only when the AI binding is present", () => {
    expect(createWorkerCore(env()).aiBudget).toBeUndefined();

    const core = createWorkerCore(env({ AI: {} as never, ...AI_BUDGET_VARS }));

    expect(core.aiBudget).toBeDefined();
  });

  it("wires the on-demand image describer when AI, budget and R2 are configured", () => {
    const core = createWorkerCore(
      env({
        AI: {} as never,
        R2_ACCOUNT_ID: "acc",
        R2_ACCESS_KEY_ID: "key",
        R2_SECRET_ACCESS_KEY: "secret",
        ...AI_BUDGET_VARS,
      }),
    );

    expect(core.describeMediaImage).toBeDefined();
  });

  it("omits the image describer without media storage", () => {
    const core = createWorkerCore(env({ AI: {} as never, ...AI_BUDGET_VARS }));

    expect(core.describeMediaImage).toBeUndefined();
  });

  it("wires the listener image query when AI and budget are configured", () => {
    const core = createWorkerCore(env({ AI: {} as never, ...AI_BUDGET_VARS }));

    expect(core.answerImage).toBeDefined();
    expect(core.supportEvidence).toBeDefined();
  });

  it("omits the listener image query without AI", () => {
    expect(createWorkerCore(env()).answerImage).toBeUndefined();
  });

  it("fails closed by omitting AI when the budget configuration is missing", () => {
    const core = createWorkerCore(
      env({
        AI: {} as never,
        R2_ACCOUNT_ID: "acc",
        R2_ACCESS_KEY_ID: "key",
        R2_SECRET_ACCESS_KEY: "secret",
      }),
    );

    expect(core.aiBudget).toBeUndefined();
    expect(core.mediaIngest).toBeUndefined();
    expect(core.mediaBackfill).toBeUndefined();
    expect(core.mediaReingest).toBeUndefined();
  });

  it("omits AI when the master switch is off", () => {
    const core = createWorkerCore(env({ AI: {} as never, ...AI_BUDGET_VARS, AI_ENABLED: "false" }));

    expect(core.aiBudget).toBeUndefined();
  });

  it("wires semantic catalog retrieval and backfill when AI and budget are configured", () => {
    const core = createWorkerCore(env({ AI: {} as never, ...AI_BUDGET_VARS }));

    expect(core.catalogRetriever).toBeDefined();
    expect(core.catalogBackfill).toBeDefined();
  });

  it("omits semantic catalog retrieval and backfill without AI", () => {
    const withoutAi = createWorkerCore(env());

    expect(withoutAi.catalogRetriever).toBeUndefined();
    expect(withoutAi.catalogBackfill).toBeUndefined();

    const disabled = createWorkerCore(
      env({ AI: {} as never, ...AI_BUDGET_VARS, AI_ENABLED: "false" }),
    );

    expect(disabled.catalogRetriever).toBeUndefined();
    expect(disabled.catalogBackfill).toBeUndefined();
  });

  it("reads the media context flag from the environment fallback", async () => {
    const core = createWorkerCore(env({ MEDIA_CONTEXT_ENABLED: "true" }));

    expect(await core.featureFlags.isEnabled("mediaContext")).toBe(true);
  });
});

describe("createWorkerApp", () => {
  it("composes an app that reports media as unconfigured without R2", async () => {
    const workerEnv = env();
    const app = createWorkerApp(workerEnv, createWorkerCore(workerEnv));

    const response = await app.request("/health");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", media: "unconfigured" });
  });

  it("wires the Supabase send email hook when the secret and Resend key are configured", async () => {
    const workerEnv = env({
      SUPABASE_SEND_EMAIL_HOOK_SECRET: "v1,whsec_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      RESEND_API_KEY: "re_test_key",
    });

    const app = createWorkerApp(workerEnv, createWorkerCore(workerEnv));

    const response = await app.request("https://api.test/webhooks/supabase/send-email", {
      method: "POST",
      body: "{}",
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { http_code: 401, message: "Invalid signature" },
    });
  });
});
