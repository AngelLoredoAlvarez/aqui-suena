import { PurgeExpiredBusinesses } from "@aqui-suena/api/domain/directory/use-cases/purge-expired-businesses";
import { DEFAULT_PLAN_CATALOG, seedPlans } from "@aqui-suena/api/domain/plans/catalog";
import { harnessStations } from "@aqui-suena/api/domain/radio/harness";
import { seedPlanVectors } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import { SUPPORT_CATALOG_BACKFILL_MAX_LIMIT } from "@aqui-suena/api/domain/support/catalog/use-cases/backfill-support-catalog";
import { MEDIA_INSIGHT_BACKFILL_MAX_LIMIT } from "@aqui-suena/api/domain/support/media/use-cases/backfill-media-insights";
import { MEDIA_INSIGHT_REINGEST_MAX_LIMIT } from "@aqui-suena/api/domain/support/media/use-cases/reingest-media-insights";
import { ListContentReports } from "@aqui-suena/api/domain/support/reports/use-cases/list-content-reports";
import { ResolveContentReport } from "@aqui-suena/api/domain/support/reports/use-cases/resolve-content-report";
import { D1PlanCatalogWriter } from "@aqui-suena/api/infrastructure/plans/d1-plan-catalog-writer";
import { D1StationCatalogWriter } from "@aqui-suena/api/infrastructure/radio/d1-station-catalog-writer";
import {
  D1SupportVocabularyIndex,
  SUPPORT_VOCABULARY_BACKFILL_MAX_LIMIT,
} from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";
import type { WorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import { isAdminAuthorized } from "@aqui-suena/api/server/http/middleware/admin-auth";
import { isRateLimited } from "@aqui-suena/api/server/http/middleware/rate-limit";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import * as v from "valibot";

const REPORT_STATUSES = ["pending", "actioned", "dismissed"] as const;
const resolveReportInput = v.object({
  status: v.picklist(["actioned", "dismissed"]),
  block: v.boolean(),
});

/**
 * Handles the admin-only endpoints that run before the Hono router so they can
 * apply the rate limiter. Returns undefined when the request is not one of
 * them, so the caller falls through to the app.
 */
export async function handleAdminRequest(
  request: Request,
  env: WorkerEnv,
  core: WorkerCore,
): Promise<Response | undefined> {
  const pathname = new URL(request.url).pathname;

  if (pathname.startsWith("/admin/")) {
    if (await isRateLimited(env.RATE_LIMITER, request)) {
      return new Response("too many requests", { status: 429 });
    }
  }

  // One-off seeding endpoint for the Vectorize plan index. Returns 404
  // unless ADMIN_TOKEN is configured; requires it to match.
  if (core.embeddingModel && core.vectorIndex && pathname === "/admin/seed-vectors") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }
    const result = await seedPlanVectors({
      planRepository: core.planRepository,
      embeddingModel: core.embeddingModel,
      vectorIndex: core.vectorIndex,
    });
    return Response.json(result);
  }

  // One-off cleanup endpoint for businesses past their 90-day retention.
  // Returns 404 unless ADMIN_TOKEN is configured; requires it to match.
  if (pathname === "/admin/purge-expired-businesses") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (core.mediaStorage === undefined) {
      return new Response("media storage is not configured", { status: 503 });
    }

    const purge = new PurgeExpiredBusinesses({
      businesses: core.directoryRepositories.business,
      media: core.directoryRepositories.media,
      storage: core.mediaStorage,
    });

    const result = await purge.execute(new Date());

    return Response.json(result);
  }

  // Idempotent station seed for the owned harness. Refuses to run without
  // STREAM_BASE_URL so a localhost URL never reaches a deployed database.
  if (pathname === "/admin/seed-stations") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (!env.STREAM_BASE_URL) {
      return new Response("STREAM_BASE_URL is not configured", { status: 400 });
    }

    const stations = harnessStations(env.STREAM_BASE_URL);
    const writer = new D1StationCatalogWriter(env.aqui_suena_db);

    for (const station of stations) {
      await writer.upsert(station);
    }

    return Response.json({ seeded: stations.length });
  }

  // Idempotent plan-catalog seed. Returns 404 unless ADMIN_TOKEN is
  // configured; requires it to match.
  if (pathname === "/admin/seed-plans") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }
    const seeded = await seedPlans(
      new D1PlanCatalogWriter(env.aqui_suena_db),
      DEFAULT_PLAN_CATALOG,
    );
    return Response.json({ seeded });
  }

  if (pathname === "/admin/backfill-support-vocabulary") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);

    const rawLimit = url.searchParams.get("limit");

    let limit: number | undefined;

    if (rawLimit !== null) {
      const parsed = Number(rawLimit);

      if (
        !Number.isInteger(parsed) ||
        parsed < 1 ||
        parsed > SUPPORT_VOCABULARY_BACKFILL_MAX_LIMIT
      ) {
        return new Response("invalid limit", { status: 400 });
      }

      limit = parsed;
    }

    const cursor = url.searchParams.get("cursor") ?? undefined;

    const result = await new D1SupportVocabularyIndex(env.aqui_suena_db).rebuildBatch({
      ...(limit === undefined ? {} : { limit }),
      ...(cursor === undefined || cursor.length === 0 ? {} : { cursor }),
    });

    return Response.json(result);
  }

  if (pathname === "/admin/backfill-support-catalog") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    if (core.catalogBackfill === undefined) {
      return new Response("catalog backfill is not configured", { status: 503 });
    }

    const url = new URL(request.url);
    const rawLimit = url.searchParams.get("limit");

    let limit: number | undefined;

    if (rawLimit !== null) {
      const parsed = Number(rawLimit);

      if (!Number.isInteger(parsed) || parsed < 1 || parsed > SUPPORT_CATALOG_BACKFILL_MAX_LIMIT) {
        return new Response("invalid limit", { status: 400 });
      }

      limit = parsed;
    }

    const cursor = url.searchParams.get("cursor") ?? undefined;

    const result = await core.catalogBackfill.execute({
      ...(limit === undefined ? {} : { limit }),
      ...(cursor === undefined || cursor.length === 0 ? {} : { cursor }),
    });

    return Response.json(result);
  }

  if (pathname === "/admin/content-reports") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "pending";

    if (!(REPORT_STATUSES as readonly string[]).includes(status)) {
      return new Response("invalid status", { status: 400 });
    }

    const limit = parsePageNumber(url.searchParams.get("limit"));
    const offset = parsePageNumber(url.searchParams.get("offset"));

    const page = await new ListContentReports({ reports: core.contentReports }).execute({
      status: status as (typeof REPORT_STATUSES)[number],
      ...(limit === undefined ? {} : { limit }),
      ...(offset === undefined ? {} : { offset }),
    });

    return Response.json(page);
  }

  if (pathname === "/admin/backfill-media-insights") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    if (core.mediaBackfill === undefined) {
      return new Response("media backfill is not configured", { status: 503 });
    }

    const url = new URL(request.url);

    const rawLimit = url.searchParams.get("limit");

    let limit: number | undefined;

    if (rawLimit !== null) {
      const parsed = Number(rawLimit);

      if (!Number.isInteger(parsed) || parsed < 1 || parsed > MEDIA_INSIGHT_BACKFILL_MAX_LIMIT) {
        return new Response("invalid limit", { status: 400 });
      }

      limit = parsed;
    }

    const result = await core.mediaBackfill.execute(limit === undefined ? {} : { limit });

    return Response.json(result, { status: result.disabled ? 409 : 200 });
  }

  if (pathname === "/admin/reingest-media-insights") {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    if (core.mediaReingest === undefined) {
      return new Response("media reingest is not configured", { status: 503 });
    }

    const url = new URL(request.url);

    const rawLimit = url.searchParams.get("limit");

    let limit: number | undefined;

    if (rawLimit !== null) {
      const parsed = Number(rawLimit);

      if (!Number.isInteger(parsed) || parsed < 1 || parsed > MEDIA_INSIGHT_REINGEST_MAX_LIMIT) {
        return new Response("invalid limit", { status: 400 });
      }

      limit = parsed;
    }

    const result = await core.mediaReingest.execute(limit === undefined ? {} : { limit });

    return Response.json(result, { status: result.disabled ? 409 : 200 });
  }

  const resolveMatch = /^\/admin\/content-reports\/([^/]+)\/resolve$/.exec(pathname);

  if (resolveMatch !== null) {
    if (!isAdminAuthorized(request, env.ADMIN_TOKEN)) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return new Response("invalid body", { status: 400 });
    }

    const parsed = v.safeParse(resolveReportInput, body);

    if (!parsed.success) {
      return new Response("invalid body", { status: 400 });
    }

    const id = decodeURIComponent(resolveMatch[1] ?? "");

    const result = await new ResolveContentReport({
      reports: core.contentReports,
      businesses: core.directoryRepositories.business,
    }).execute({ id, status: parsed.output.status, block: parsed.output.block });

    if (result.status === "not_found") {
      return new Response("Not found", { status: 404 });
    }

    if (result.status === "block_unavailable") {
      return new Response("report has no business to block", { status: 409 });
    }

    return Response.json({ report: result.report, blocked: parsed.output.block });
  }

  return undefined;
}

function parsePageNumber(value: string | null): number | undefined {
  if (value === null || value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : undefined;
}
