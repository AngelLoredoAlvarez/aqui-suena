import type { Business, BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { FlyerRepository } from "@aqui-suena/api/domain/directory/model/flyer";
import type { Hour, HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type { WorkEntryRepository } from "@aqui-suena/api/domain/directory/model/work-entry";
import type { Media, MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import type {
  SupportEvidenceEntry,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";

export type BuildSupportEvidenceDeps = {
  readonly businesses: Pick<BusinessRepository, "getById">;
  readonly hours: Pick<HourRepository, "listByBusiness">;
  readonly products: Pick<ProductRepository, "getById">;
  readonly workEntries: Pick<WorkEntryRepository, "getById">;
  readonly photos: Pick<PhotoRepository, "findByMediaId">;
  readonly flyers: Pick<FlyerRepository, "findByMediaId">;
  readonly media: Pick<MediaRepository, "getById">;
  readonly storage?: Pick<ObjectStorage, "signedUrl">;
  readonly maxTextLength?: number;
};

const DEFAULT_MAX_TEXT_LENGTH = 800;

export class BuildSupportEvidence {
  private readonly maxTextLength: number;

  constructor(private readonly deps: BuildSupportEvidenceDeps) {
    this.maxTextLength = deps.maxTextLength ?? DEFAULT_MAX_TEXT_LENGTH;
  }

  async build(
    matches: readonly MediaInsightRetrievalMatch[],
    limit: number,
  ): Promise<SupportEvidencePack> {
    const businessCache = new Map<string, Business | null>();
    const hourCache = new Map<string, Hour[]>();
    const mediaCache = new Map<string, Media | null>();
    const entries: SupportEvidenceEntry[] = [];

    for (const match of matches.slice(0, limit)) {
      const business = await this.business(match.businessId, businessCache);

      if (business === null) {
        continue;
      }

      const hours = await this.hours(match.businessId, hourCache);
      const media = await this.media(match.mediaId, mediaCache);
      const attachment = await this.attachment(match);
      const imageUrl = await this.imageUrl(media);

      entries.push({
        mediaId: match.mediaId,
        businessId: match.businessId,
        businessName: business.name,
        businessCategory: business.category,
        businessAddress: business.address,
        businessPhone: business.phone,
        planId: match.planId,
        kind: match.kind,
        document: this.text(match.document) ?? "",
        ocrText: this.text(match.ocrText),
        caption: this.text(match.caption),
        productId: attachment.productId,
        flyerId: attachment.flyerId,
        photoId: attachment.photoId,
        productName: attachment.productName,
        productPrice: attachment.productPrice,
        workTitle: attachment.workTitle,
        hours,
        imageUrl,
        score: match.score,
      });
    }

    return { entries };
  }

  private async business(
    businessId: string,
    cache: Map<string, Business | null>,
  ): Promise<Business | null> {
    if (!cache.has(businessId)) {
      cache.set(businessId, await this.deps.businesses.getById(businessId));
    }

    return cache.get(businessId) ?? null;
  }

  private async hours(businessId: string, cache: Map<string, Hour[]>): Promise<Hour[]> {
    if (!cache.has(businessId)) {
      cache.set(businessId, await this.deps.hours.listByBusiness(businessId));
    }

    return cache.get(businessId) ?? [];
  }

  private async media(mediaId: string, cache: Map<string, Media | null>): Promise<Media | null> {
    if (!cache.has(mediaId)) {
      cache.set(mediaId, await this.deps.media.getById(mediaId));
    }

    return cache.get(mediaId) ?? null;
  }

  private async attachment(match: MediaInsightRetrievalMatch): Promise<{
    productId: string | null;
    flyerId: string | null;
    photoId: string | null;
    productName: string | null;
    productPrice: number | null;
    workTitle: string | null;
  }> {
    if (match.kind === "flyer") {
      const flyer = await this.deps.flyers.findByMediaId(match.mediaId);

      return {
        productId: null,
        flyerId: flyer?.id ?? null,
        photoId: null,
        productName: null,
        productPrice: null,
        workTitle: null,
      };
    }

    const photo = await this.deps.photos.findByMediaId(match.mediaId);

    if (photo === null) {
      return {
        productId: null,
        flyerId: null,
        photoId: null,
        productName: null,
        productPrice: null,
        workTitle: null,
      };
    }

    if (photo.productId !== null) {
      const product = await this.deps.products.getById(photo.productId);

      return {
        productId: photo.productId,
        flyerId: null,
        photoId: photo.id,
        productName: product?.name ?? null,
        productPrice: product?.price ?? null,
        workTitle: null,
      };
    }

    if (photo.workEntryId !== null) {
      const workEntry = await this.deps.workEntries.getById(photo.workEntryId);

      return {
        productId: null,
        flyerId: null,
        photoId: photo.id,
        productName: null,
        productPrice: null,
        workTitle: workEntry?.title ?? null,
      };
    }

    return {
      productId: null,
      flyerId: null,
      photoId: photo.id,
      productName: null,
      productPrice: null,
      workTitle: null,
    };
  }

  private async imageUrl(media: Media | null): Promise<string | null> {
    if (media === null || this.deps.storage === undefined) {
      return null;
    }

    try {
      return await this.deps.storage.signedUrl(media.r2Key);
    } catch {
      return null;
    }
  }

  private text(value: string | null): string | null {
    if (value === null) {
      return null;
    }

    return value.length <= this.maxTextLength ? value : `${value.slice(0, this.maxTextLength)}…`;
  }
}
