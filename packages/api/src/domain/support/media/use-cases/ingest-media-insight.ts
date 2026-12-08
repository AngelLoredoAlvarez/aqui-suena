import type { Business, BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { FlyerRepository } from "@aqui-suena/api/domain/directory/model/flyer";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { Product, ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type {
  WorkEntry,
  WorkEntryRepository,
} from "@aqui-suena/api/domain/directory/model/work-entry";
import type { Media, MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import type { AccountPlanResolver } from "@aqui-suena/api/domain/plans/account-plan";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type {
  MediaInsight,
  MediaInsightKind,
  MediaInsightsRepository,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import {
  MAX_MEDIA_INSIGHT_ATTEMPTS,
  MAX_MEDIA_INSIGHT_ERROR_LENGTH,
  mediaInsightContentHash,
  mediaInsightDocument,
} from "@aqui-suena/api/domain/support/media/media-insight-content";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";

export type IngestMediaInsightDeps = {
  readonly insights: MediaInsightsRepository;
  readonly media: Pick<MediaRepository, "getById">;
  readonly businesses: Pick<BusinessRepository, "getById">;
  readonly plan: Pick<AccountPlanResolver, "resolve">;
  readonly photos: Pick<PhotoRepository, "findByMediaId">;
  readonly flyers: Pick<FlyerRepository, "findByMediaId">;
  readonly products: Pick<ProductRepository, "getById">;
  readonly workEntries: Pick<WorkEntryRepository, "getById">;
  readonly storage: Pick<ObjectStorage, "readObject">;
  readonly embedding: MediaEmbeddingModel;
  readonly vision: MediaVisionModel;
};

export type IngestSkipReason =
  | "media_missing"
  | "unsupported_media_kind"
  | "attachment_missing"
  | "logo"
  | "business_unavailable"
  | "missing_context"
  | "pending"
  | "attempts_exhausted"
  | "budget_exhausted";

export type IngestMediaInsightResult =
  | { readonly status: "ready"; readonly mediaId: string; readonly insightId: string }
  | { readonly status: "unchanged"; readonly mediaId: string; readonly insightId: string }
  | { readonly status: "skipped"; readonly mediaId: string; readonly reason: IngestSkipReason }
  | {
      readonly status: "failed";
      readonly mediaId: string;
      readonly insightId: string;
      readonly error: string;
    };

export type RetryMediaInsightsResult = {
  readonly attempted: number;
  readonly ready: number;
  readonly failed: number;
  readonly skipped: number;
};

const WITHDRAW_ON_SKIP: ReadonlySet<IngestSkipReason> = new Set([
  "media_missing",
  "unsupported_media_kind",
  "attachment_missing",
  "logo",
  "missing_context",
]);

type AttachmentContext = {
  readonly businessId: string;
  readonly kind: MediaInsightKind;
  readonly photoId: string | null;
  readonly flyerId: string | null;
  readonly productId: string | null;
  readonly workEntryId: string | null;
  readonly product: Product | null;
  readonly workEntry: WorkEntry | null;
};

type ResolvedContext = AttachmentContext & {
  readonly media: Media;
  readonly business: Business;
  readonly planId: PlanId;
};

type Resolution =
  | { readonly ok: true; readonly context: ResolvedContext }
  | { readonly ok: false; readonly result: IngestMediaInsightResult };

function skipped(mediaId: string, reason: IngestSkipReason): IngestMediaInsightResult {
  return { status: "skipped", mediaId, reason };
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const bounded = message.length === 0 ? "unknown error" : message;

  return bounded.slice(0, MAX_MEDIA_INSIGHT_ERROR_LENGTH);
}

export class IngestMediaInsight {
  constructor(private readonly deps: IngestMediaInsightDeps) {}

  async execute(input: { readonly mediaId: string }): Promise<IngestMediaInsightResult> {
    const resolution = await this.resolve(input.mediaId);

    if (!resolution.ok) {
      return this.withdraw(resolution.result);
    }

    const context = resolution.context;

    const sourceDocument = mediaInsightDocument({
      business: context.business,
      planId: context.planId,
      kind: context.kind,
      product: context.product,
      workEntry: context.workEntry,
      ocrText: null,
    });

    const contentHash = await mediaInsightContentHash({
      mediaId: context.media.id,
      mediaR2Key: context.media.r2Key,
      businessId: context.business.id,
      kind: context.kind,
      photoId: context.photoId,
      flyerId: context.flyerId,
      productId: context.productId,
      workEntryId: context.workEntryId,
      document: sourceDocument,
      embeddingModel: this.deps.embedding.model,
    });

    const existing = await this.deps.insights.findByMediaId(context.media.id);

    if (existing !== null && existing.contentHash === contentHash) {
      if (existing.status === "ready") {
        return { status: "unchanged", mediaId: context.media.id, insightId: existing.id };
      }

      if (existing.status === "pending") {
        return skipped(context.media.id, "pending");
      }

      if (existing.attempts >= MAX_MEDIA_INSIGHT_ATTEMPTS) {
        return skipped(context.media.id, "attempts_exhausted");
      }
    }

    const attempts =
      existing !== null && existing.contentHash === contentHash ? existing.attempts + 1 : 1;

    const pending: SaveMediaInsightInput = {
      mediaId: context.media.id,
      businessId: context.business.id,
      photoId: context.photoId,
      flyerId: context.flyerId,
      kind: context.kind,
      visibility: "public",
      ocrText: null,
      caption: null,
      document: sourceDocument,
      embedding: null,
      embeddingModel: null,
      contentHash,
      status: "pending",
      error: null,
      attempts,
    };

    await this.deps.insights.save(pending);

    return this.ingest(context, pending);
  }

  private async ingest(
    context: ResolvedContext,
    pending: SaveMediaInsightInput,
  ): Promise<IngestMediaInsightResult> {
    try {
      const object = await this.deps.storage.readObject(context.media.r2Key);

      if (object === null || object.bytes.length === 0) {
        throw new Error("Media object is missing or empty");
      }

      const mediaImage = { bytes: object.bytes, mime: object.contentType };
      const ocrText = await this.readOcrText(context, mediaImage);

      const document = mediaInsightDocument({
        business: context.business,
        planId: context.planId,
        kind: context.kind,
        product: context.product,
        workEntry: context.workEntry,
        ocrText,
      });

      const embedding = await this.deps.embedding.embedDocument({
        title: context.business.name,
        text: document,
        image: mediaImage,
      });

      const saved = await this.deps.insights.save({
        ...pending,
        ocrText,
        document,
        embedding,
        embeddingModel: this.deps.embedding.model,
        status: "ready",
        error: null,
      });

      return { status: "ready", mediaId: context.media.id, insightId: saved.id };
    } catch (error) {
      if (error instanceof AiBudgetExceededError) {
        await this.deps.insights.save({
          ...pending,
          attempts: Math.max(0, pending.attempts - 1),
          status: "failed",
          error: "AI budget exhausted",
          embedding: null,
          embeddingModel: null,
          ocrText: null,
        });

        return skipped(context.media.id, "budget_exhausted");
      }

      const message = errorMessage(error);

      const saved = await this.deps.insights.save({
        ...pending,
        status: "failed",
        error: message,
        embedding: null,
        embeddingModel: null,
        ocrText: null,
      });

      return {
        status: "failed",
        mediaId: context.media.id,
        insightId: saved.id,
        error: message,
      };
    }
  }

  async retryFailed(limit = 20): Promise<RetryMediaInsightsResult> {
    const candidates: MediaInsight[] = await this.deps.insights.listRetryable(limit);

    const summary = {
      attempted: candidates.length,
      ready: 0,
      failed: 0,
      skipped: 0,
    };

    for (const candidate of candidates) {
      const outcome = await this.execute({ mediaId: candidate.mediaId });

      if (outcome.status === "ready") {
        summary.ready += 1;
      } else if (outcome.status === "failed") {
        summary.failed += 1;
      } else {
        summary.skipped += 1;
      }
    }

    return summary;
  }

  async purgeExhausted(limit: number): Promise<number> {
    return this.deps.insights.deleteExhausted(limit);
  }

  private async withdraw(result: IngestMediaInsightResult): Promise<IngestMediaInsightResult> {
    if (result.status !== "skipped" || !WITHDRAW_ON_SKIP.has(result.reason)) {
      return result;
    }

    const existing = await this.deps.insights.findByMediaId(result.mediaId);

    if (existing !== null) {
      await this.deps.insights.deleteByMediaId(result.mediaId);
    }

    return result;
  }

  private async resolve(mediaId: string): Promise<Resolution> {
    const media = await this.deps.media.getById(mediaId);

    if (media === null) {
      return { ok: false, result: skipped(mediaId, "media_missing") };
    }

    if (media.kind === "flyer") {
      const flyer = await this.deps.flyers.findByMediaId(media.id);

      if (flyer === null) {
        return { ok: false, result: skipped(media.id, "attachment_missing") };
      }

      return this.withBusiness(media, {
        businessId: flyer.businessId,
        kind: "flyer",
        photoId: null,
        flyerId: flyer.id,
        productId: null,
        workEntryId: null,
        product: null,
        workEntry: null,
      });
    }

    if (media.kind !== "product-photo") {
      return { ok: false, result: skipped(media.id, "unsupported_media_kind") };
    }

    const photo = await this.deps.photos.findByMediaId(media.id);

    if (photo === null) {
      return { ok: false, result: skipped(media.id, "attachment_missing") };
    }

    if (photo.kind === "logo") {
      return { ok: false, result: skipped(media.id, "logo") };
    }

    if (photo.kind === "work") {
      if (photo.workEntryId === null) {
        return { ok: false, result: skipped(media.id, "missing_context") };
      }

      const workEntry = await this.deps.workEntries.getById(photo.workEntryId);

      if (workEntry === null) {
        return { ok: false, result: skipped(media.id, "missing_context") };
      }

      return this.withBusiness(media, {
        businessId: photo.businessId,
        kind: "work",
        photoId: photo.id,
        flyerId: null,
        productId: null,
        workEntryId: workEntry.id,
        product: null,
        workEntry,
      });
    }

    if (photo.productId === null) {
      return { ok: false, result: skipped(media.id, "missing_context") };
    }

    const product = await this.deps.products.getById(photo.productId);

    if (product === null) {
      return { ok: false, result: skipped(media.id, "missing_context") };
    }

    return this.withBusiness(media, {
      businessId: photo.businessId,
      kind: "product",
      photoId: photo.id,
      flyerId: null,
      productId: product.id,
      workEntryId: null,
      product,
      workEntry: null,
    });
  }

  private async withBusiness(media: Media, attachment: AttachmentContext): Promise<Resolution> {
    const business = await this.deps.businesses.getById(attachment.businessId);

    if (business === null) {
      return { ok: false, result: skipped(media.id, "business_unavailable") };
    }

    return {
      ok: true,
      context: {
        ...attachment,
        media,
        business,
        planId: await this.deps.plan.resolve(business.accountId),
      },
    };
  }

  private async readOcrText(
    context: ResolvedContext,
    image: MediaEmbeddingImage,
  ): Promise<string | null> {
    if (context.kind !== "flyer") {
      return null;
    }

    const text = await this.deps.vision.extractText(image);
    const trimmed = text.trim();

    return trimmed.length === 0 ? null : trimmed;
  }
}
