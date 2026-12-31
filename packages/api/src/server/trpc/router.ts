import type { DeleteAccount } from "@aqui-suena/api/domain/accounts/delete-account";
import type {
  CfdiDocumentLinker,
  CfdiInvoiceRepository,
} from "@aqui-suena/api/domain/billing/invoices/model/invoice";
import type { CancelInvoice } from "@aqui-suena/api/domain/billing/invoices/use-cases/cancel-invoice";
import type { IssueInvoice } from "@aqui-suena/api/domain/billing/invoices/use-cases/issue-invoice";
import type { ReconcileCancellations } from "@aqui-suena/api/domain/billing/invoices/use-cases/reconcile-cancellations";
import type { PaymentRepository } from "@aqui-suena/api/domain/billing/payments/model/payment";
import type { CheckoutService } from "@aqui-suena/api/domain/billing/payments/use-cases/checkout-service";
import type { SubscriptionNotifier } from "@aqui-suena/api/domain/billing/subscriptions/ports/subscription-notifier";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import type { PlanRepository } from "@aqui-suena/api/domain/plans/plans";
import type { StationRepository } from "@aqui-suena/api/domain/radio/station";
import type { AssistantMetrics } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import { SupportAssistantAvailability } from "@aqui-suena/api/domain/support/answer/support-assistant-availability";
import type { AnswerImageQuery } from "@aqui-suena/api/domain/support/media/use-cases/answer-image-query";
import type { DescribeMediaImage } from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import type {
  ImageModeration,
  ModerationAbuseCounter,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";
import type { DirectoryRepositories } from "@aqui-suena/api/server/composition/repositories";
import { createAccountRouter } from "@aqui-suena/api/server/routers/account/account";
import { createCarouselRouter } from "@aqui-suena/api/server/routers/ads/carousel";
import { createBillingRouter } from "@aqui-suena/api/server/routers/billing/billing";
import { createBusinessDraftsRouter } from "@aqui-suena/api/server/routers/directory/business-drafts";
import { createBusinessesRouter } from "@aqui-suena/api/server/routers/directory/businesses";
import { createFlyersRouter } from "@aqui-suena/api/server/routers/directory/flyers";
import { createHoursRouter } from "@aqui-suena/api/server/routers/directory/hours";
import { createPhotosRouter } from "@aqui-suena/api/server/routers/directory/photos";
import { createProductsRouter } from "@aqui-suena/api/server/routers/directory/products";
import { createSearchRouter } from "@aqui-suena/api/server/routers/directory/search";
import { createServicesRouter } from "@aqui-suena/api/server/routers/directory/services";
import { createWorkEntriesRouter } from "@aqui-suena/api/server/routers/directory/work-entries";
import { createMediaRouter } from "@aqui-suena/api/server/routers/media/media";
import { createPlansRouter } from "@aqui-suena/api/server/routers/plans/plans";
import { createListenerRouter } from "@aqui-suena/api/server/routers/radio/listener";
import { createSpotsRouter } from "@aqui-suena/api/server/routers/spots/spots";
import { createSubscriptionsRouter } from "@aqui-suena/api/server/routers/subscriptions/subscriptions";
import {
  createSupportRouter,
  type SupportAnswerer,
  type SupportChatter,
  type SupportHistoryReader,
  type SupportReportSubmitter,
} from "@aqui-suena/api/server/routers/support";
import { router } from "@aqui-suena/api/server/trpc/trpc";

export type BillingSurfaces = {
  readonly checkout?: Pick<CheckoutService, "execute">;
  readonly payments?: PaymentRepository;
  readonly issueInvoice?: Pick<IssueInvoice, "execute">;
  readonly invoices?: CfdiInvoiceRepository;
  readonly documents?: CfdiDocumentLinker;
  readonly cancelInvoice?: Pick<CancelInvoice, "execute">;
  readonly reconcile?: Pick<ReconcileCancellations, "execute">;
};

export function createAppRouter(
  planRepository: PlanRepository,
  directoryRepositories: DirectoryRepositories,
  stationRepository: StationRepository,
  mediaStorage: ObjectStorage | undefined,
  subscriptionNotifier?: SubscriptionNotifier,
  billing?: BillingSurfaces,
  deleteAccount?: Pick<DeleteAccount, "execute">,
  featureFlags?: FeatureFlags,
  mediaIngest?: Pick<IngestMediaInsight, "execute">,
  backgroundTasks?: BackgroundTasks,
  supportAnswer?: SupportAnswerer,
  describeMediaImage?: Pick<DescribeMediaImage, "execute">,
  answerImage?: Pick<AnswerImageQuery, "execute">,
  imageModeration?: Pick<ImageModeration, "check">,
  imageModerationAbuse?: Pick<ModerationAbuseCounter, "record">,
  supportMetrics?: Pick<AssistantMetrics, "record">,
  supportReport?: SupportReportSubmitter,
  supportChat?: SupportChatter,
  supportHistory?: SupportHistoryReader,
) {
  const supportAvailability = new SupportAssistantAvailability(featureFlags);

  return router({
    ads: createCarouselRouter({
      businessRepository: directoryRepositories.business,
      flyerRepository: directoryRepositories.flyer,
      hourRepository: directoryRepositories.hour,
      photoRepository: directoryRepositories.photo,
      subscriptionRepository: directoryRepositories.subscription,
      mediaRepository: directoryRepositories.media,
      storage: mediaStorage,
    }),
    billing: createBillingRouter({
      account: directoryRepositories.account,
      ...(billing ?? {}),
    }),
    businesses: createBusinessesRouter({
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
      hour: directoryRepositories.hour,
    }),
    businessDrafts: createBusinessDraftsRouter({ draft: directoryRepositories.businessDraft }),
    flyers: createFlyersRouter({
      flyer: directoryRepositories.flyer,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
      media: directoryRepositories.media,
      storage: mediaStorage,
      flags: featureFlags,
      ingest: mediaIngest,
      background: backgroundTasks,
    }),
    hours: createHoursRouter({
      hour: directoryRepositories.hour,
      business: directoryRepositories.business,
    }),
    listener: createListenerRouter(stationRepository),
    media: createMediaRouter({
      media: directoryRepositories.media,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
      storage: mediaStorage,
      flags: featureFlags,
      ...(imageModeration === undefined ? {} : { imageModeration }),
      ...(imageModerationAbuse === undefined ? {} : { moderationAbuse: imageModerationAbuse }),
    }),
    photos: createPhotosRouter({
      photo: directoryRepositories.photo,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
      media: directoryRepositories.media,
      storage: mediaStorage,
      flags: featureFlags,
      ingest: mediaIngest,
      background: backgroundTasks,
    }),
    products: createProductsRouter({
      product: directoryRepositories.product,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
    }),
    search: createSearchRouter({
      business: directoryRepositories.business,
      product: directoryRepositories.product,
      hour: directoryRepositories.hour,
      photo: directoryRepositories.photo,
      media: directoryRepositories.media,
      storage: mediaStorage,
      subscription: directoryRepositories.subscription,
    }),
    services: createServicesRouter({
      service: directoryRepositories.service,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
    }),
    spots: createSpotsRouter({
      flags: featureFlags,
      subscription: directoryRepositories.subscription,
    }),
    subscriptions: createSubscriptionsRouter({
      subscription: directoryRepositories.subscription,
      plan: planRepository,
      account: directoryRepositories.account,
      notifier: subscriptionNotifier,
    }),
    workEntries: createWorkEntriesRouter({
      workEntry: directoryRepositories.workEntry,
      business: directoryRepositories.business,
      subscription: directoryRepositories.subscription,
    }),
    plans: createPlansRouter(planRepository),
    account: createAccountRouter({ account: directoryRepositories.account, deleteAccount }),
    support: createSupportRouter(
      supportAnswer,
      supportAvailability,
      describeMediaImage,
      featureFlags,
      answerImage,
      supportMetrics,
      supportReport,
      supportChat,
      supportHistory,
    ),
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;
