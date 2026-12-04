import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  MediaInsight,
  MediaInsightsRepository,
} from "@aqui-suena/api/domain/support/media/media-insight";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";

export const MAX_MEDIA_CAPTION_LENGTH = 500;

export type DescribeMediaImageInput = {
  readonly accountId: string;
  readonly mediaId: string;
};

export type DescribeMediaImageResult =
  | { readonly status: "ready"; readonly caption: string }
  | { readonly status: "not_found" }
  | { readonly status: "not_supported" }
  | { readonly status: "not_ready" }
  | { readonly status: "budget_exhausted" }
  | { readonly status: "failed" };

export type DescribeMediaImageDeps = {
  readonly insights: Pick<MediaInsightsRepository, "findByMediaId" | "updateCaption">;
  readonly media: Pick<MediaRepository, "getById">;
  readonly businesses: Pick<BusinessRepository, "getById">;
  readonly storage: Pick<ObjectStorage, "readObject">;
  readonly vision: Pick<MediaVisionModel, "caption">;
  readonly onError?: (message: string, error: unknown) => void;
};

export class DescribeMediaImage {
  constructor(private readonly deps: DescribeMediaImageDeps) {}

  async execute(input: DescribeMediaImageInput): Promise<DescribeMediaImageResult> {
    const insight = await this.deps.insights.findByMediaId(input.mediaId);

    if (insight === null || !(await this.owned(insight, input.accountId))) {
      return { status: "not_found" };
    }

    if (insight.kind === "flyer") {
      return { status: "not_supported" };
    }

    if (insight.status !== "ready") {
      return { status: "not_ready" };
    }

    const existing = insight.caption?.trim() ?? "";

    if (existing.length > 0) {
      return { status: "ready", caption: existing };
    }

    const media = await this.deps.media.getById(insight.mediaId);

    if (media === null) {
      return { status: "not_found" };
    }

    let caption: string;

    try {
      const object = await this.deps.storage.readObject(media.r2Key);

      if (object === null || object.bytes.length === 0) {
        return { status: "not_found" };
      }

      caption = (
        await this.deps.vision.caption({ bytes: object.bytes, mime: object.contentType })
      ).trim();
    } catch (error) {
      if (error instanceof AiBudgetExceededError) {
        return { status: "budget_exhausted" };
      }

      this.report("describe-media-image: caption failed", error);

      return { status: "failed" };
    }

    if (caption.length === 0) {
      this.report("describe-media-image: empty caption", new Error("empty caption"));

      return { status: "failed" };
    }

    const bounded = caption.slice(0, MAX_MEDIA_CAPTION_LENGTH);
    const updated = await this.deps.insights.updateCaption(insight.mediaId, bounded);

    if (updated === null) {
      return { status: "not_found" };
    }

    return { status: "ready", caption: bounded };
  }

  private async owned(insight: MediaInsight, accountId: string): Promise<boolean> {
    const business = await this.deps.businesses.getById(insight.businessId);

    return business !== null && business.accountId === accountId;
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
