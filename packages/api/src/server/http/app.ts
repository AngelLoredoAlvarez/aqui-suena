import type { PaymentCustomerDeleter } from "@aqui-suena/api/domain/accounts/payment-customer-deleter";
import type { UserDirectory } from "@aqui-suena/api/domain/accounts/user-directory";
import type { SubscriptionNotifier } from "@aqui-suena/api/domain/billing/subscriptions/ports/subscription-notifier";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import type { PlanRepository } from "@aqui-suena/api/domain/plans/plans";
import { HARNESS_STATIONS } from "@aqui-suena/api/domain/radio/harness";
import type { StationRepository } from "@aqui-suena/api/domain/radio/station";
import type { AssistantMetrics } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { SupportConversationRepository } from "@aqui-suena/api/domain/support/conversation/support-conversation";
import type { AnswerImageQuery } from "@aqui-suena/api/domain/support/media/use-cases/answer-image-query";
import type { DescribeMediaImage } from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import type {
  ImageModeration,
  ModerationAbuseCounter,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";
import type { ContentReportRepository } from "@aqui-suena/api/domain/support/reports/content-report";
import { SubmitContentReport } from "@aqui-suena/api/domain/support/reports/use-cases/submit-content-report";
import { SupabaseUserDirectory } from "@aqui-suena/api/infrastructure/accounts/supabase-user-directory";
import { InMemoryStationRepository } from "@aqui-suena/api/infrastructure/memory/radio/in-memory-station-repository";
import { InMemoryContentReports } from "@aqui-suena/api/infrastructure/memory/support/in-memory-content-reports";
import { createSupabaseAdminClient } from "@aqui-suena/api/server/auth/supabase";
import { createSupabaseJwtVerifier } from "@aqui-suena/api/server/auth/supabase-jwt";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";
import { createDeleteAccount } from "@aqui-suena/api/server/composition/accounts";
import { defaultPlanRepository } from "@aqui-suena/api/server/composition/plans";
import {
  createInMemoryRepositories,
  type DirectoryRepositories,
} from "@aqui-suena/api/server/composition/repositories";
import { probeMediaStorage } from "@aqui-suena/api/server/http/health";
import {
  corsHeaders,
  preflightHeaders,
  resolveCors,
} from "@aqui-suena/api/server/http/middleware/cors";
import {
  type RequestLogger,
  requestLogging,
  silentErrorHandler,
} from "@aqui-suena/api/server/http/middleware/observability";
import {
  isRateLimitExempt,
  rateLimitingMiddleware,
} from "@aqui-suena/api/server/http/middleware/rate-limit";
import { createPublicImageHandler } from "@aqui-suena/api/server/http/public-images";
import type {
  SupportAnswerer,
  SupportChatter,
  SupportHistoryReader,
} from "@aqui-suena/api/server/routers/support";
import { createContext, createSupabaseFromEnv } from "@aqui-suena/api/server/trpc/context";
import type { BillingSurfaces } from "@aqui-suena/api/server/trpc/router";
import { createAppRouter } from "@aqui-suena/api/server/trpc/router";
import { fetchProxiedStream } from "@aqui-suena/api/shared/stream-proxy";
import { trpcServer } from "@hono/trpc-server";
import { type Handler, Hono } from "hono";

export interface AppOptions {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseSecretKey?: string;
  supabaseJwksUrl?: string;
  allowedOrigins: readonly string[];
  // Injected for tests: the stream route must never reach the network there.
  upstreamFetch?: typeof fetch;
  planRepository?: PlanRepository;
  directoryRepositories?: DirectoryRepositories;
  stationRepository?: StationRepository;
  mediaStorage?: ObjectStorage;
  featureFlags?: FeatureFlags;
  mediaIngest?: Pick<IngestMediaInsight, "execute">;
  supportAnswer?: SupportAnswerer;
  supportChat?: SupportChatter;
  supportHistory?: SupportHistoryReader;
  describeMediaImage?: Pick<DescribeMediaImage, "execute">;
  answerImage?: Pick<AnswerImageQuery, "execute">;
  imageModeration?: Pick<ImageModeration, "check">;
  imageModerationAbuse?: Pick<ModerationAbuseCounter, "record">;
  supportMetrics?: Pick<AssistantMetrics, "record">;
  contentReports?: ContentReportRepository;
  supportConversations?: SupportConversationRepository;
  backgroundTasks?: BackgroundTasks;
  paymentCustomerDeleter?: PaymentCustomerDeleter;
  userDirectory?: UserDirectory;
  subscriptionNotifier?: SubscriptionNotifier;
  logger?: RequestLogger;
  logRequests?: boolean;
  billing?: BillingSurfaces;
  conektaWebhook?: Handler;
  supabaseSendEmailHook?: Handler;
  // Cloudflare binding; absent in the Node dev server and tests.
  rateLimiter?: RateLimit;
}

function backgroundTasksFrom(
  env: unknown,
  fallback: BackgroundTasks | undefined,
): BackgroundTasks | undefined {
  if (typeof env !== "object" || env === null) return fallback;

  return (env as { backgroundTasks?: BackgroundTasks }).backgroundTasks ?? fallback;
}

export function createApp(options: AppOptions): Hono {
  const upstreamFetch = options.upstreamFetch ?? fetch;

  const planRepository = options.planRepository ?? defaultPlanRepository;

  const directoryRepositories = options.directoryRepositories ?? createInMemoryRepositories();

  const stationRepository =
    options.stationRepository ?? new InMemoryStationRepository([...HARNESS_STATIONS]);

  const deleteAccount = createDeleteAccount({
    repositories: directoryRepositories,
    storage: options.mediaStorage,
    supportConversations: options.supportConversations,
    paymentCustomers: options.paymentCustomerDeleter,
    supabaseUrl: options.supabaseUrl,
    supabaseSecretKey: options.supabaseSecretKey,
  });

  const contentReports = options.contentReports ?? new InMemoryContentReports();

  const submitContentReport = new SubmitContentReport({
    reports: contentReports,
    businesses: directoryRepositories.business,
    media: directoryRepositories.media,
  });

  const appRouter = createAppRouter(
    planRepository,
    directoryRepositories,
    stationRepository,
    options.mediaStorage,
    options.subscriptionNotifier,
    options.billing,
    deleteAccount,
    options.featureFlags,
    options.mediaIngest,
    options.supportAnswer,
    options.describeMediaImage,
    options.answerImage,
    options.imageModeration,
    options.imageModerationAbuse,
    options.supportMetrics,
    submitContentReport,
    options.supportChat,
    options.supportHistory,
  );

  const supabase = createSupabaseFromEnv(options.supabaseUrl, options.supabaseAnonKey);

  const verifyJwt =
    options.supabaseJwksUrl === undefined
      ? undefined
      : createSupabaseJwtVerifier({ jwksUrl: options.supabaseJwksUrl });

  const userDirectory =
    options.userDirectory ??
    (() => {
      const admin = createSupabaseAdminClient(options.supabaseUrl, options.supabaseSecretKey);
      return admin === null ? undefined : new SupabaseUserDirectory(admin);
    })();

  const app = new Hono();

  // Logging runs before CORS so refused origins and preflights are observable.
  if (options.logRequests !== false) {
    app.use("*", requestLogging(options.logger));
  }

  // Origin policy: refuse unknown origins before anything runs, answer
  // preflight, and stamp CORS headers on the final response of every route.
  // Headers are applied after `next()` on `c.res` so they survive handlers
  // that return a raw Response (the tRPC adapter and the stream proxy do).
  app.use("*", async (c, next) => {
    const origin = c.req.header("origin") ?? null;
    const decision = resolveCors(origin, options.allowedOrigins);

    if (!decision.allowed) {
      return c.text("forbidden origin", 403, { vary: "Origin" });
    }

    if (c.req.method === "OPTIONS") {
      const headers =
        decision.origin === null ? { vary: "Origin" } : preflightHeaders(decision.origin);
      for (const [name, value] of Object.entries(headers)) c.header(name, value);
      return c.body(null, 204);
    }

    await next();

    for (const [name, value] of Object.entries(corsHeaders(decision.origin))) {
      c.res.headers.set(name, value);
    }
  });

  // After CORS so a 429 still carries the CORS headers the browser needs.
  if (options.rateLimiter) {
    const limit = rateLimitingMiddleware(options.rateLimiter);
    app.use("*", (c, next) => (isRateLimitExempt(c.req.path) ? next() : limit(c, next)));
  }

  app.get("/health", (c) =>
    c.json({
      status: "ok",
      media: options.mediaStorage === undefined ? "unconfigured" : "configured",
    }),
  );

  // Costs one read, so it stays out of the cheap probe: presence is not access.
  app.get("/health/deep", async (c) =>
    c.json({ status: "ok", media: await probeMediaStorage(options.mediaStorage) }),
  );

  app.on(
    ["GET", "HEAD"],
    "/images/*",
    createPublicImageHandler({
      media: directoryRepositories.media,
      business: directoryRepositories.business,
      flyer: directoryRepositories.flyer,
      storage: options.mediaStorage,
    }),
  );

  app.get("/stream", async (c) => {
    const proxied = await fetchProxiedStream(upstreamFetch, c.req.query("url") ?? null);
    return new Response(proxied.body, { status: proxied.status, headers: proxied.headers });
  });

  app.post(
    "/webhooks/conekta",
    options.conektaWebhook ?? ((c) => c.text("webhook not configured", 503)),
  );

  app.post(
    "/webhooks/supabase/send-email",
    options.supabaseSendEmailHook ?? ((c) => c.text("webhook not configured", 503)),
  );

  app.use(
    "/trpc/*",
    trpcServer({
      router: appRouter,
      createContext: ({ req }, c) =>
        createContext(
          req,
          supabase,
          directoryRepositories.account,
          userDirectory,
          backgroundTasksFrom(c.env, options.backgroundTasks),
          verifyJwt,
        ),
    }),
  );

  app.notFound((c) => c.text("not found", 404));

  // One logger: without this, Hono's default handler prints the raw stack again.
  app.onError(silentErrorHandler);

  return app;
}
