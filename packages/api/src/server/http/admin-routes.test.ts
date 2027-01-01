import { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import { EmbeddingVectorCache } from "@aqui-suena/api/domain/support/budget/memoized-embedding-models";
import { EnvFeatureFlags } from "@aqui-suena/api/infrastructure/flags/env-feature-flags";
import { InMemoryPlanRepository } from "@aqui-suena/api/infrastructure/memory/plans/in-memory-plan-repository";
import { InMemoryContentReports } from "@aqui-suena/api/infrastructure/memory/support/in-memory-content-reports";
import { InMemorySupportConversations } from "@aqui-suena/api/infrastructure/memory/support/in-memory-support-conversations";
import { createInMemoryRepositories } from "@aqui-suena/api/server/composition/repositories";
import type { WorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import { handleAdminRequest } from "@aqui-suena/api/server/http/admin-routes";
import type { AiBinding } from "@aqui-suena/api/server/routers/support";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { describe, expect, it } from "vitest";

function fakeCore(overrides: Partial<WorkerCore> = {}): WorkerCore {
  const directoryRepositories = createInMemoryRepositories();

  return {
    ai: {} as AiBinding,
    gatewayId: undefined,
    embeddingModel: undefined,
    vectorIndex: undefined,
    planRepository: new InMemoryPlanRepository([]),
    directoryRepositories,
    mediaStorage: undefined,
    featureFlags: new EnvFeatureFlags({}),
    aiBudget: undefined,
    supportEvidence: new BuildSupportEvidence({
      businesses: directoryRepositories.business,
      hours: directoryRepositories.hour,
      products: directoryRepositories.product,
      workEntries: directoryRepositories.workEntry,
      photos: directoryRepositories.photo,
      flyers: directoryRepositories.flyer,
      media: directoryRepositories.media,
    }),
    mediaIngest: undefined,
    mediaBackfill: undefined,
    mediaReingest: undefined,
    mediaInsightRetriever: undefined,
    catalogRetriever: undefined,
    catalogBackfill: undefined,
    describeMediaImage: undefined,
    answerImage: undefined,
    contentReports: new InMemoryContentReports(),
    supportConversations: new InMemorySupportConversations(),
    queryVectorCache: new EmbeddingVectorCache(),
    ...overrides,
  };
}

describe("handleAdminRequest", () => {
  it("returns undefined for non-admin paths", async () => {
    const response = await handleAdminRequest(
      new Request("https://worker.test/health"),
      {} as unknown as WorkerEnv,
      fakeCore(),
    );

    expect(response).toBeUndefined();
  });

  it("rate limits /admin/ requests", async () => {
    const limiter = { limit: async () => ({ success: false }) };
    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/seed-plans"),
      { RATE_LIMITER: limiter } as unknown as WorkerEnv,
      fakeCore(),
    );

    expect(response?.status).toBe(429);
  });

  it("answers 404 for an admin path without a matching token instead of falling through", async () => {
    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/seed-stations"),
      { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv,
      fakeCore(),
    );

    expect(response).toBeDefined();
    expect(response?.status).toBe(404);
  });

  it("returns 404 for /admin/seed-vectors without a matching token", async () => {
    const core = fakeCore({
      embeddingModel: { model: "test", embed: async () => [] } as never,
      vectorIndex: { query: async () => [], upsert: async () => {} } as never,
    });

    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/seed-vectors", {
        headers: { authorization: "Bearer wrong" },
      }),
      { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv,
      core,
    );

    expect(response?.status).toBe(404);
  });

  it("skips /admin/seed-vectors when the embedding model or index is missing", async () => {
    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/seed-vectors", {
        headers: { authorization: "Bearer secret" },
      }),
      { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv,
      fakeCore(),
    );

    expect(response).toBeUndefined();
  });

  it("proceeds with /admin/seed-vectors when the vector plumbing is present", async () => {
    const core = fakeCore({
      embeddingModel: { model: "test", embed: async () => [] } as never,
      vectorIndex: { query: async () => [], upsert: async () => {} } as never,
    });

    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/seed-vectors", {
        headers: { authorization: "Bearer secret" },
      }),
      { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv,
      core,
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({ seeded: 0 });
  });
});

describe("handleAdminRequest content reports", () => {
  const ADMIN = { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv;

  function request(path: string, init: RequestInit = {}): Request {
    return new Request(`https://worker.test${path}`, {
      ...init,
      headers: {
        authorization: "Bearer secret",
        "content-type": "application/json",
        ...init.headers,
      },
    });
  }

  function report(id: string, overrides: Record<string, unknown> = {}) {
    return {
      id,
      targetType: "business" as const,
      targetId: "biz-1",
      businessId: "biz-1",
      reason: "illegal" as const,
      details: null,
      status: "pending" as const,
      ipHash: "ip-hash",
      createdAt: new Date("2026-12-05T10:00:00Z"),
      reviewedAt: null,
      ...overrides,
    };
  }

  it("requires the admin token", async () => {
    const core = fakeCore({ contentReports: new InMemoryContentReports([report("r1")]) });

    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/content-reports"),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(404);
  });

  it("lists reports filtered by status", async () => {
    const core = fakeCore({
      contentReports: new InMemoryContentReports([
        report("r1"),
        report("r2", { status: "actioned" }),
      ]),
    });

    const response = await handleAdminRequest(
      request("/admin/content-reports?status=actioned"),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toMatchObject({
      items: [{ id: "r2", status: "actioned" }],
      limit: 50,
      offset: 0,
    });
  });

  it("rejects an unknown status filter", async () => {
    const core = fakeCore({ contentReports: new InMemoryContentReports([report("r1")]) });

    const response = await handleAdminRequest(
      request("/admin/content-reports?status=spam"),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(400);
  });

  it("resolves a report and blocks the offending business", async () => {
    const core = fakeCore();

    const business = await core.directoryRepositories.business.create({
      accountId: "acc-1",
      name: "Taqueria Casa Rosa",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "America/Mexico_City",
      delivery: false,
    });

    await core.contentReports.create({
      id: "r1",
      targetType: "business",
      targetId: business.id,
      businessId: business.id,
      reason: "illegal",
      details: null,
      ipHash: "ip-hash",
      createdAt: new Date("2026-12-05T10:00:00Z"),
    });

    const response = await handleAdminRequest(
      request("/admin/content-reports/r1/resolve", {
        method: "POST",
        body: JSON.stringify({ status: "actioned", block: true }),
      }),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toMatchObject({
      report: { id: "r1", status: "actioned" },
      blocked: true,
    });

    const hidden = await core.directoryRepositories.business.getById(business.id);
    expect(hidden).toBeNull();
  });

  it("returns 404 for an unknown report", async () => {
    const core = fakeCore({ contentReports: new InMemoryContentReports() });

    const response = await handleAdminRequest(
      request("/admin/content-reports/missing/resolve", {
        method: "POST",
        body: JSON.stringify({ status: "dismissed", block: false }),
      }),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(404);
  });

  it("returns 409 when the report has no business to block", async () => {
    const core = fakeCore({
      contentReports: new InMemoryContentReports([report("r1", { businessId: null })]),
    });

    const response = await handleAdminRequest(
      request("/admin/content-reports/r1/resolve", {
        method: "POST",
        body: JSON.stringify({ status: "actioned", block: true }),
      }),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(409);
  });

  it("rejects an invalid resolution body", async () => {
    const core = fakeCore({ contentReports: new InMemoryContentReports([report("r1")]) });

    const response = await handleAdminRequest(
      request("/admin/content-reports/r1/resolve", {
        method: "POST",
        body: JSON.stringify({ status: "pending", block: false }),
      }),
      ADMIN,
      core,
    );

    expect(response?.status).toBe(400);
  });
});

describe("handleAdminRequest media insight backfill", () => {
  const ADMIN = { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv;

  function request(path: string, init: RequestInit = {}): Request {
    return new Request(`https://worker.test${path}`, {
      ...init,
      headers: {
        authorization: "Bearer secret",
        ...init.headers,
      },
    });
  }

  function summary(overrides: Record<string, unknown> = {}) {
    return {
      attempted: 2,
      ready: 1,
      failed: 1,
      skipped: 0,
      remaining: 3,
      budgetExhausted: false,
      disabled: false,
      ...overrides,
    };
  }

  function backfill(result = summary()) {
    const limits: Array<number | undefined> = [];

    return {
      limits,
      async execute(input: { limit?: number } = {}) {
        limits.push(input.limit);

        return result;
      },
    };
  }

  it("returns 404 without a matching admin token", async () => {
    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/backfill-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaBackfill: backfill() }),
    );

    expect(response?.status).toBe(404);
  });

  it("rejects non-POST requests", async () => {
    const response = await handleAdminRequest(
      request("/admin/backfill-media-insights"),
      ADMIN,
      fakeCore({ mediaBackfill: backfill() }),
    );

    expect(response?.status).toBe(405);
  });

  it("returns 503 when the backfill is not configured", async () => {
    const response = await handleAdminRequest(
      request("/admin/backfill-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore(),
    );

    expect(response?.status).toBe(503);
  });

  it("runs the backfill with a valid limit", async () => {
    const job = backfill();

    const response = await handleAdminRequest(
      request("/admin/backfill-media-insights?limit=3", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaBackfill: job }),
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual(summary());
    expect(job.limits).toEqual([3]);
  });

  it("uses the default limit when none is given", async () => {
    const job = backfill();

    const response = await handleAdminRequest(
      request("/admin/backfill-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaBackfill: job }),
    );

    expect(response?.status).toBe(200);
    expect(job.limits).toEqual([undefined]);
  });

  it.each(["0", "21", "1.5", "abc", "-1"])("rejects an invalid limit of %s", async (limit) => {
    const job = backfill();

    const response = await handleAdminRequest(
      request(`/admin/backfill-media-insights?limit=${limit}`, { method: "POST" }),
      ADMIN,
      fakeCore({ mediaBackfill: job }),
    );

    expect(response?.status).toBe(400);
    expect(job.limits).toEqual([]);
  });

  it("returns 409 when the media context flag is disabled", async () => {
    const job = backfill(summary({ disabled: true, attempted: 0, remaining: 13 }));

    const response = await handleAdminRequest(
      request("/admin/backfill-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaBackfill: job }),
    );

    expect(response?.status).toBe(409);
    expect(await response?.json()).toMatchObject({ disabled: true, remaining: 13 });
  });
});

describe("handleAdminRequest media insight reingest", () => {
  const ADMIN = { ADMIN_TOKEN: "secret" } as unknown as WorkerEnv;

  function request(path: string, init: RequestInit = {}): Request {
    return new Request(`https://worker.test${path}`, {
      ...init,
      headers: {
        authorization: "Bearer secret",
        ...init.headers,
      },
    });
  }

  function summary(overrides: Record<string, unknown> = {}) {
    return {
      attempted: 3,
      ready: 1,
      unchanged: 1,
      failed: 0,
      skipped: 1,
      remaining: 4,
      budgetExhausted: false,
      disabled: false,
      ...overrides,
    };
  }

  function reingest(result = summary()) {
    const limits: Array<number | undefined> = [];

    return {
      limits,
      async execute(input: { limit?: number } = {}) {
        limits.push(input.limit);

        return result;
      },
    };
  }

  it("returns 404 without a matching admin token", async () => {
    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/reingest-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: reingest() }),
    );

    expect(response?.status).toBe(404);
  });

  it("rejects non-POST requests", async () => {
    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights"),
      ADMIN,
      fakeCore({ mediaReingest: reingest() }),
    );

    expect(response?.status).toBe(405);
  });

  it("returns 503 when the reingest is not configured", async () => {
    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore(),
    );

    expect(response?.status).toBe(503);
  });

  it("runs the reingest with a valid limit", async () => {
    const job = reingest();

    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights?limit=3", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: job }),
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual(summary());
    expect(job.limits).toEqual([3]);
  });

  it("accepts the maximum limit", async () => {
    const job = reingest();

    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights?limit=20", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: job }),
    );

    expect(response?.status).toBe(200);
    expect(job.limits).toEqual([20]);
  });

  it("uses the default limit when none is given", async () => {
    const job = reingest();

    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: job }),
    );

    expect(response?.status).toBe(200);
    expect(job.limits).toEqual([undefined]);
  });

  it.each(["0", "21", "1.5", "abc", "-1"])("rejects an invalid limit of %s", async (limit) => {
    const job = reingest();

    const response = await handleAdminRequest(
      request(`/admin/reingest-media-insights?limit=${limit}`, { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: job }),
    );

    expect(response?.status).toBe(400);
    expect(job.limits).toEqual([]);
  });

  it("returns 409 when the media context flag is disabled", async () => {
    const job = reingest(summary({ disabled: true, attempted: 0, remaining: 13 }));

    const response = await handleAdminRequest(
      request("/admin/reingest-media-insights", { method: "POST" }),
      ADMIN,
      fakeCore({ mediaReingest: job }),
    );

    expect(response?.status).toBe(409);
    expect(await response?.json()).toMatchObject({ disabled: true, remaining: 13 });
  });
});
