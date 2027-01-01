import { CheckoutService } from "@aqui-suena/api/domain/billing/payments/use-cases/checkout-service";
import { CachedBusinessDirectoryReader } from "@aqui-suena/api/domain/directory/model/cached-business-directory-reader";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { PlanRepository } from "@aqui-suena/api/domain/plans/plans";
import { CachedSupportVocabularySource } from "@aqui-suena/api/domain/support/answer/cached-vocabulary-source";
import {
  type EmbeddingModel,
  FullCatalogRetriever,
  VectorPlanCatalogRetriever,
} from "@aqui-suena/api/domain/support/answer/plan-catalog";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import { BuildBusinessProfileEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-business-profile-evidence";
import { BuildDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import type { AiBudgetPolicy } from "@aqui-suena/api/domain/support/budget/ai-budget";
import {
  BudgetedEmbeddingModel,
  BudgetedMediaEmbeddingModel,
  BudgetedMediaVisionModel,
  BudgetedScopeEmbedding,
  BudgetedSupportAnswerModel,
} from "@aqui-suena/api/domain/support/budget/budgeted-ai-models";
import { ListenerImageQuota } from "@aqui-suena/api/domain/support/budget/listener-image-quota";
import {
  EmbeddingVectorCache,
  MemoizedEmbeddingModel,
  MemoizedMediaEmbeddingModel,
  MemoizedScopeEmbedding,
} from "@aqui-suena/api/domain/support/budget/memoized-embedding-models";
import type { SupportCatalogRetriever } from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { BackfillSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/backfill-support-catalog";
import { RetrieveSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/retrieve-support-catalog";
import { GetSupportHistory } from "@aqui-suena/api/domain/support/conversation/get-support-history";
import { SupportChat } from "@aqui-suena/api/domain/support/conversation/support-chat";
import type { SupportConversationRepository } from "@aqui-suena/api/domain/support/conversation/support-conversation";
import { SupportConversationAccess } from "@aqui-suena/api/domain/support/conversation/support-conversation-access";
import { SupportFeedback } from "@aqui-suena/api/domain/support/lexicon/use-cases/support-feedback";
import { IndexedMediaInsightsRepository } from "@aqui-suena/api/domain/support/media/indexed-media-insights-repository";
import type { MediaInsightRetriever } from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import { AnswerImageQuery } from "@aqui-suena/api/domain/support/media/use-cases/answer-image-query";
import { BackfillMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/backfill-media-insights";
import { DescribeMediaImage } from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import { ReingestMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/reingest-media-insights";
import { RetrieveMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/retrieve-media-insights";
import type { ContentReportRepository } from "@aqui-suena/api/domain/support/reports/content-report";
import {
  EmbeddingScopeGate,
  LayeredScopeGate,
  RulesScopeGate,
} from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import { D1PaymentEventRepository } from "@aqui-suena/api/infrastructure/billing/payments/d1-payment-event-repository";
import { SubscriptionAccountPlanResolver } from "@aqui-suena/api/infrastructure/billing/subscription-account-plan-resolver";
import { D1BusinessDirectoryReader } from "@aqui-suena/api/infrastructure/directory/d1-business-directory-reader";
import type { R2ObjectStorage } from "@aqui-suena/api/infrastructure/media/r2-object-storage";
import { D1PlanRepository } from "@aqui-suena/api/infrastructure/plans/d1-plan-repository";
import { D1StationRepository } from "@aqui-suena/api/infrastructure/radio/d1-station-repository";
import { D1AiUsageLedger } from "@aqui-suena/api/infrastructure/support/d1/d1-ai-usage-ledger";
import { D1AssistantMetrics } from "@aqui-suena/api/infrastructure/support/d1/d1-assistant-metrics";
import { D1ContentReports } from "@aqui-suena/api/infrastructure/support/d1/d1-content-reports";
import { D1MediaInsightBacklog } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-backlog";
import { D1MediaInsightCandidates } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-candidates";
import { D1MediaInsightKeywordIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-keyword-index";
import { D1MediaInsightReingestSource } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-reingest-source";
import { D1MediaInsightsRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insights-repository";
import { D1ModerationAbuseCounter } from "@aqui-suena/api/infrastructure/support/d1/d1-moderation-abuse-counter";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { D1SupportCatalogSource } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-source";
import { D1SupportCategoryGroupRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-category-groups";
import { D1SupportConversations } from "@aqui-suena/api/infrastructure/support/d1/d1-support-conversations";
import { D1SupportFeedbackRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-feedback";
import { D1SupportBusinessLinkTargets } from "@aqui-suena/api/infrastructure/support/d1/d1-support-link-targets";
import { D1SupportScopeMetrics } from "@aqui-suena/api/infrastructure/support/d1/d1-support-scope-metrics";
import {
  OpenAiImageModeration,
  OpenAiModeration,
  OpenAiTextModeration,
} from "@aqui-suena/api/infrastructure/support/openai/openai-moderation";
import { VectorizePlanVectorIndex } from "@aqui-suena/api/infrastructure/support/vectorize/vectorize-plan-index";
import { WorkersAiEmbeddingModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-embedding-model";
import { WorkersAiMediaEmbeddingModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-media-embedding-model";
import { WorkersAiMediaVisionModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-media-vision-model";
import { WorkersAiScopeEmbedding } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-scope-embedding";
import { WorkersAiSupportAnswerModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-support-answer-model";
import { createAiBudget } from "@aqui-suena/api/server/composition/ai-budget";
import {
  createCfdiNotifier,
  createEmailRenderer,
  createEmailSender,
  createPaymentNotifier,
  createSubscriptionNotifier,
  emailBillingUrl,
} from "@aqui-suena/api/server/composition/email";
import {
  facturamaEnv,
  mediaStorageFromEnv,
  r2Env,
} from "@aqui-suena/api/server/composition/env-mappers";
import { createFeatureFlags } from "@aqui-suena/api/server/composition/feature-flags";
import { createCancelInvoice } from "@aqui-suena/api/server/composition/invoice/invoice-cancel";
import { createInvoiceHistory } from "@aqui-suena/api/server/composition/invoice/invoice-history";
import { createIssueInvoice } from "@aqui-suena/api/server/composition/invoice/invoice-issue";
import { createPaymentGraph } from "@aqui-suena/api/server/composition/payments";
import {
  createD1Repositories,
  type DirectoryRepositories,
} from "@aqui-suena/api/server/composition/repositories";
import { parseAllowedOrigins } from "@aqui-suena/api/server/env";
import { createApp } from "@aqui-suena/api/server/http/app";
import { createConektaWebhookHandler } from "@aqui-suena/api/server/http/webhooks/conekta-webhook";
import { createSupabaseSendEmailHookHandler } from "@aqui-suena/api/server/http/webhooks/supabase-send-email-hook";
import type { AiBinding } from "@aqui-suena/api/server/routers/support";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

/** Embedding model for plan vectors; 1024 dimensions, multilingual (es/en). */
const EMBEDDING_MODEL = "@cf/baai/bge-m3";

const MEDIA_EMBEDDING_MODEL = "@cf/google/embeddinggemma-2";
const MEDIA_VISION_MODEL = "@cf/moondream/moondream3.1-9B-A2B";

/** How many plans to inject into the support prompt via vector search. */
const RETRIEVAL_TOP_K = 2;

const MEDIA_RETRIEVAL_WINDOW = 12;

export interface WorkerCore {
  readonly ai: AiBinding;
  readonly gatewayId: string | undefined;
  readonly embeddingModel: EmbeddingModel | undefined;
  readonly vectorIndex: VectorizePlanVectorIndex | undefined;
  readonly planRepository: PlanRepository;
  readonly directoryRepositories: DirectoryRepositories;
  readonly mediaStorage: R2ObjectStorage | undefined;
  readonly featureFlags: FeatureFlags;
  readonly aiBudget: AiBudgetPolicy | undefined;
  readonly supportEvidence: BuildSupportEvidence;
  readonly mediaIngest: IngestMediaInsight | undefined;
  readonly mediaBackfill: Pick<BackfillMediaInsights, "execute"> | undefined;
  readonly mediaReingest: Pick<ReingestMediaInsights, "execute"> | undefined;
  readonly mediaInsightRetriever: MediaInsightRetriever | undefined;
  readonly catalogRetriever: SupportCatalogRetriever | undefined;
  readonly catalogBackfill: Pick<BackfillSupportCatalog, "execute"> | undefined;
  readonly describeMediaImage: DescribeMediaImage | undefined;
  readonly answerImage: AnswerImageQuery | undefined;
  readonly textModeration?: OpenAiTextModeration;
  readonly imageModeration?: OpenAiImageModeration;
  readonly contentReports: ContentReportRepository;
  readonly supportConversations: SupportConversationRepository;
  readonly queryVectorCache: EmbeddingVectorCache;
}

/**
 * The dependencies every request path needs before routing: the AI/vector
 * plumbing, the plan and directory repositories, and media storage. Kept
 * separate from the full app so admin endpoints can short-circuit without
 * composing billing/email/invoices for a request that never reaches them.
 */
export function createWorkerCore(env: WorkerEnv): WorkerCore {
  const ai = env.AI as unknown as AiBinding;
  const queryVectorCache = new EmbeddingVectorCache();

  const gatewayId = env.AI_GATEWAY_ID;

  const aiBudget = env.AI === undefined ? undefined : createAiBudget(env);

  const embeddingModel =
    env.AI && env.PLAN_VECTORS && aiBudget !== undefined
      ? new MemoizedEmbeddingModel(
          new BudgetedEmbeddingModel(
            new WorkersAiEmbeddingModel(env.AI as never, EMBEDDING_MODEL, gatewayId),
            aiBudget,
          ),
          queryVectorCache,
        )
      : undefined;

  const vectorIndex = env.PLAN_VECTORS ? new VectorizePlanVectorIndex(env.PLAN_VECTORS) : undefined;

  const planRepository: PlanRepository = new D1PlanRepository(env.aqui_suena_db);

  const directoryRepositories = createD1Repositories(env.aqui_suena_db);

  const mediaStorage = mediaStorageFromEnv(env);

  const supportEvidence = new BuildSupportEvidence({
    businesses: directoryRepositories.business,
    hours: directoryRepositories.hour,
    products: directoryRepositories.product,
    workEntries: directoryRepositories.workEntry,
    photos: directoryRepositories.photo,
    flyers: directoryRepositories.flyer,
    media: directoryRepositories.media,
    storage: mediaStorage,
  });

  const featureFlags = createFeatureFlags(env);

  const mediaInsightKeywordIndex = new D1MediaInsightKeywordIndex(env.aqui_suena_db);

  const mediaInsights = new IndexedMediaInsightsRepository(
    new D1MediaInsightsRepository(env.aqui_suena_db),
    mediaInsightKeywordIndex,
  );

  const mediaEmbedding =
    env.AI === undefined || aiBudget === undefined
      ? undefined
      : new MemoizedMediaEmbeddingModel(
          new BudgetedMediaEmbeddingModel(
            new WorkersAiMediaEmbeddingModel(env.AI as never, MEDIA_EMBEDDING_MODEL, gatewayId),
            aiBudget,
          ),
          queryVectorCache,
        );

  const mediaVision =
    env.AI === undefined || aiBudget === undefined
      ? undefined
      : new BudgetedMediaVisionModel(
          new WorkersAiMediaVisionModel(env.AI as never, MEDIA_VISION_MODEL, gatewayId),
          aiBudget,
        );

  const catalogEmbeddings = new D1SupportCatalogEmbeddings(env.aqui_suena_db);

  const catalogRetriever =
    mediaEmbedding === undefined
      ? undefined
      : new RetrieveSupportCatalog({
          candidates: catalogEmbeddings,
          embedding: mediaEmbedding,
          onError: (message, error) => console.error(message, error),
        });

  const catalogBackfill =
    mediaEmbedding === undefined
      ? undefined
      : new BackfillSupportCatalog({
          source: new D1SupportCatalogSource(env.aqui_suena_db),
          index: catalogEmbeddings,
          embedding: mediaEmbedding,
          onError: (message, error) => console.error(message, error),
        });

  const mediaIngest =
    mediaStorage !== undefined && mediaEmbedding !== undefined && mediaVision !== undefined
      ? new IngestMediaInsight({
          insights: mediaInsights,
          media: directoryRepositories.media,
          businesses: directoryRepositories.business,
          plan: new SubscriptionAccountPlanResolver(directoryRepositories.subscription),
          photos: directoryRepositories.photo,
          flyers: directoryRepositories.flyer,
          products: directoryRepositories.product,
          workEntries: directoryRepositories.workEntry,
          storage: mediaStorage,
          embedding: mediaEmbedding,
          vision: mediaVision,
        })
      : undefined;

  const mediaBackfill =
    mediaIngest === undefined
      ? undefined
      : new BackfillMediaInsights({
          backlog: new D1MediaInsightBacklog(env.aqui_suena_db),
          ingest: mediaIngest,
          flags: featureFlags,
          onError: (message, error) => console.error(message, error),
        });

  const mediaReingest =
    mediaIngest === undefined
      ? undefined
      : new ReingestMediaInsights({
          source: new D1MediaInsightReingestSource(env.aqui_suena_db),
          ingest: mediaIngest,
          flags: featureFlags,
          onError: (message, error) => console.error(message, error),
        });

  const mediaInsightRetriever =
    mediaEmbedding === undefined
      ? undefined
      : new RetrieveMediaInsights({
          candidates: new D1MediaInsightCandidates(env.aqui_suena_db),
          keywordIndex: mediaInsightKeywordIndex,
          embedding: mediaEmbedding,
          topK: MEDIA_RETRIEVAL_WINDOW,
        });

  const describeMediaImage =
    mediaStorage !== undefined && mediaVision !== undefined
      ? new DescribeMediaImage({
          insights: mediaInsights,
          media: directoryRepositories.media,
          businesses: directoryRepositories.business,
          storage: mediaStorage,
          vision: mediaVision,
        })
      : undefined;

  const openAiModeration =
    env.OPENAI_API_KEY === undefined || env.OPENAI_API_KEY.length === 0
      ? undefined
      : new OpenAiModeration({
          apiKey: env.OPENAI_API_KEY,
          onError: (message) => console.error(message),
        });

  const textModeration =
    openAiModeration === undefined ? undefined : new OpenAiTextModeration(openAiModeration);

  const imageModeration =
    openAiModeration === undefined ? undefined : new OpenAiImageModeration(openAiModeration);

  const answerImage =
    mediaInsightRetriever === undefined || mediaEmbedding === undefined || mediaVision === undefined
      ? undefined
      : new AnswerImageQuery({
          quota: new ListenerImageQuota({
            ledger: new D1AiUsageLedger(env.aqui_suena_db),
          }),
          candidates: new D1MediaInsightCandidates(env.aqui_suena_db),
          embedding: mediaEmbedding,
          vision: mediaVision,
          retriever: mediaInsightRetriever,
          evidence: supportEvidence,
          ...(imageModeration === undefined ? {} : { moderation: imageModeration }),
          moderationAbuse: new D1ModerationAbuseCounter({
            db: env.aqui_suena_db,
            kind: "image_moderation",
            onError: (message) => console.error(message),
          }),
        });

  return {
    ai,
    gatewayId,
    embeddingModel,
    vectorIndex,
    planRepository,
    directoryRepositories,
    mediaStorage,
    featureFlags,
    aiBudget,
    supportEvidence,
    mediaIngest,
    mediaBackfill,
    mediaReingest,
    mediaInsightRetriever,
    catalogRetriever,
    catalogBackfill,
    describeMediaImage,
    answerImage,
    textModeration,
    imageModeration,
    contentReports: new D1ContentReports(env.aqui_suena_db),
    supportConversations: new D1SupportConversations(env.aqui_suena_db),
    queryVectorCache,
  };
}

/**
 * Composes the full request-handling app over the shared core: notifiers,
 * invoicing, payments and the Hono router. Called only after the admin
 * endpoints have declined the request.
 */
export function createWorkerApp(env: WorkerEnv, core: WorkerCore) {
  const {
    ai,
    gatewayId,
    embeddingModel,
    vectorIndex,
    planRepository,
    directoryRepositories,
    featureFlags,
    mediaIngest,
  } = core;

  const retriever =
    embeddingModel && vectorIndex
      ? new VectorPlanCatalogRetriever({
          planRepository,
          embeddingModel,
          vectorIndex,
          topK: RETRIEVAL_TOP_K,
        })
      : new FullCatalogRetriever(planRepository);

  const scopeEmbedding =
    ai === undefined || core.aiBudget === undefined
      ? undefined
      : new MemoizedScopeEmbedding(
          new BudgetedScopeEmbedding(
            new WorkersAiScopeEmbedding(ai as never, MEDIA_EMBEDDING_MODEL, gatewayId),
            core.aiBudget,
          ),
          MEDIA_EMBEDDING_MODEL,
          core.queryVectorCache,
        );

  const scope =
    scopeEmbedding === undefined
      ? new RulesScopeGate()
      : new LayeredScopeGate({
          rules: new RulesScopeGate(),
          embedding: new EmbeddingScopeGate({
            embedding: scopeEmbedding,
            onError: (message) => console.error(message),
          }),
        });

  const assistantMetrics = new D1AssistantMetrics(env.aqui_suena_db);

  const businessDirectoryReader = new CachedBusinessDirectoryReader(
    new D1BusinessDirectoryReader(env.aqui_suena_db),
  );

  const supportCategoryGroups = new D1SupportCategoryGroupRepository(env.aqui_suena_db);

  const supportFeedbackRepository = new D1SupportFeedbackRepository(env.aqui_suena_db);

  const productCatalogSearch = new D1ProductCatalogSearch(
    env.aqui_suena_db,
    supportCategoryGroups,
    { learnedVariants: supportFeedbackRepository, flags: featureFlags },
  );

  const supportFeedback = new SupportFeedback({
    repository: supportFeedbackRepository,
    vocabulary: productCatalogSearch,
    flags: featureFlags,
    onError: (message, error) => console.error(message, error),
  });

  const supportDirectory = new BuildDirectoryEvidence({
    directory: businessDirectoryReader,
    now: () => new Date(),
  });

  const supportProfile = new BuildBusinessProfileEvidence({
    directory: businessDirectoryReader,
    products: directoryRepositories.product,
    services: directoryRepositories.service,
    now: () => new Date(),
  });

  const supportAnswerModel =
    ai === undefined || core.aiBudget === undefined
      ? undefined
      : new BudgetedSupportAnswerModel(
          new WorkersAiSupportAnswerModel(ai, undefined, gatewayId),
          core.aiBudget,
        );

  const supportAnswer =
    supportAnswerModel === undefined
      ? undefined
      : new AnswerSupportQuestion({
          plans: retriever,
          media: core.mediaInsightRetriever,
          evidence: core.supportEvidence,
          directory: supportDirectory,
          profile: supportProfile,
          productCatalog: productCatalogSearch,
          linkTargets: new D1SupportBusinessLinkTargets(env.aqui_suena_db),
          productGroups: supportCategoryGroups,
          catalog: core.catalogRetriever,
          answer: supportAnswerModel,
          describeHighlighted: supportAnswerModel,
          rewriteQuery: supportAnswerModel,
          productVocabulary: new CachedSupportVocabularySource(productCatalogSearch),
          flags: featureFlags,
          plan: new SubscriptionAccountPlanResolver(directoryRepositories.subscription),
          metrics: assistantMetrics,
          scope,
          scopeMetrics: new D1SupportScopeMetrics({ db: env.aqui_suena_db }),
          textModeration: core.textModeration,
          moderationAbuse: new D1ModerationAbuseCounter({
            db: env.aqui_suena_db,
            onError: (message) => console.error(message),
          }),
        });

  const supportConversationAccess = new SupportConversationAccess({
    conversations: core.supportConversations,
  });

  const supportChat =
    supportAnswer === undefined
      ? undefined
      : new SupportChat({
          conversations: core.supportConversations,
          answer: supportAnswer,
          flags: featureFlags,
          access: supportConversationAccess,
          feedback: supportFeedback,
          onError: (message, error) => console.error(message, error),
        });

  const supportHistory = new GetSupportHistory({
    conversations: core.supportConversations,
    access: supportConversationAccess,
  });

  const emailSettings = {
    apiKey: env.RESEND_API_KEY,
    from: env.RESEND_FROM,
    appUrl: env.EMAIL_APP_URL,
    supportEmail: env.EMAIL_SUPPORT_ADDRESS,
  };

  const supabaseSendEmailHook =
    env.SUPABASE_SEND_EMAIL_HOOK_SECRET !== undefined &&
    env.SUPABASE_SEND_EMAIL_HOOK_SECRET.length > 0 &&
    env.RESEND_API_KEY !== undefined &&
    env.RESEND_API_KEY.length > 0
      ? createSupabaseSendEmailHookHandler({
          secret: env.SUPABASE_SEND_EMAIL_HOOK_SECRET,
          sender: createEmailSender(emailSettings),
          renderer: createEmailRenderer(emailSettings),
          onError: (message) => console.error(message),
        })
      : undefined;

  const subscriptionNotifier = createSubscriptionNotifier(emailSettings);

  const cfdiNotifier = createCfdiNotifier(emailSettings);

  const paymentNotifier = createPaymentNotifier(emailSettings);

  const issueInvoice = createIssueInvoice({
    db: env.aqui_suena_db,
    account: directoryRepositories.account,
    plans: planRepository,
    planResolver: new SubscriptionAccountPlanResolver(directoryRepositories.subscription),
    notifier: cfdiNotifier,
    downloadUrl: emailBillingUrl(env.EMAIL_APP_URL),
    facturama: facturamaEnv(env),
    r2: r2Env(env),
  });

  const cancellation = createCancelInvoice({
    db: env.aqui_suena_db,
    issueInvoice,
    facturama: facturamaEnv(env),
    r2: r2Env(env),
  });

  const invoiceHistory = createInvoiceHistory({
    db: env.aqui_suena_db,
    r2: r2Env(env),
  });

  const paymentEvents = new D1PaymentEventRepository(env.aqui_suena_db);

  const graph = createPaymentGraph({
    db: env.aqui_suena_db,
    plans: planRepository,
    subscriptions: directoryRepositories.subscription,
    accounts: directoryRepositories.account,
    notifier: paymentNotifier,
    conekta: env.CONEKTA_PRIVATE_KEY
      ? { apiKey: env.CONEKTA_PRIVATE_KEY, baseUrl: env.CONEKTA_BASE_URL }
      : undefined,
    cards: {
      async save(accountId, card) {
        await directoryRepositories.account.saveCard(accountId, {
          customerId: card.customerId,
          sourceId: card.sourceId,
          brand: card.card?.brand ?? null,
          last4: card.card?.last4 ?? null,
          expMonth: card.card?.expMonth ?? null,
          expYear: card.card?.expYear ?? null,
        });
      },
    },
    onDeliveryError: (error, stage, paymentId) =>
      console.error(
        `worker: ${stage} email for payment ${paymentId} failed: ${error instanceof Error ? error.message : "unknown error"}`,
      ),
  });

  const {
    payments: paymentRepository,
    conekta,
    createPayment,
    completePayment,
    failPayment,
    expirePayment,
  } = graph;

  const checkout = createPayment
    ? new CheckoutService({
        create: createPayment,
        payments: paymentRepository,
        subscriptions: directoryRepositories.subscription,
        plans: planRepository,
        accounts: directoryRepositories.account,
        returnUrl: env.EMAIL_APP_URL,
      })
    : undefined;

  const conektaWebhook =
    createPayment !== undefined && env.CONEKTA_WEBHOOK_PUBLIC_KEY
      ? createConektaWebhookHandler({
          payments: paymentRepository,
          events: paymentEvents,
          service: { complete: completePayment, fail: failPayment, expire: expirePayment },
          publicKey: env.CONEKTA_WEBHOOK_PUBLIC_KEY,
          livemode: env.CONEKTA_LIVEMODE === "true",
          onError: (message) => console.error(message),
        })
      : undefined;

  if (issueInvoice === undefined) {
    console.error(
      "worker: invoicing is unconfigured (set FACTURAMA_* and R2_* to enable billing.requestInvoice)",
    );
  }

  return createApp({
    allowedOrigins: parseAllowedOrigins(env.ALLOWED_ORIGINS),
    supabaseUrl: env.SUPABASE_URL,
    supabaseAnonKey: env.SUPABASE_ANON_KEY ?? env.SUPABASE_PUBLISHABLE_KEY,
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
    supabaseJwksUrl: env.SUPABASE_JWKS_URL,
    planRepository,
    directoryRepositories,
    mediaStorage: core.mediaStorage,
    featureFlags,
    mediaIngest,
    supportAnswer,
    supportChat,
    supportHistory,
    supportConversations: core.supportConversations,
    describeMediaImage: core.describeMediaImage,
    answerImage: core.answerImage,
    supportMetrics: assistantMetrics,
    contentReports: core.contentReports,
    subscriptionNotifier,
    billing: {
      checkout,
      payments: paymentRepository,
      issueInvoice,
      invoices: invoiceHistory.invoices,
      documents: invoiceHistory.documents,
      cancelInvoice: cancellation?.cancelInvoice,
      reconcile: cancellation?.reconcile,
    },
    conektaWebhook,
    supabaseSendEmailHook,
    paymentCustomerDeleter: conekta,
    stationRepository: new D1StationRepository(env.aqui_suena_db),
    rateLimiter: env.RATE_LIMITER,
    imageModeration: core.imageModeration,
    imageModerationAbuse: new D1ModerationAbuseCounter({
      db: env.aqui_suena_db,
      kind: "image_moderation",
      onError: (message) => console.error(message),
    }),
    logRequests: false,
  });
}
