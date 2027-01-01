import { resolvePlan } from "@aqui-suena/api/domain/ads/ad-plan";
import { toCarouselItem } from "@aqui-suena/api/domain/ads/carousel-item";
import type { AdsCarouselItem } from "@aqui-suena/api/domain/ads/contract";
import { type CarouselSlotInput, selectCarouselSlots } from "@aqui-suena/api/domain/ads/ranking";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { FlyerRepository } from "@aqui-suena/api/domain/directory/model/flyer";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import {
  resolveMediaUrlFromRow,
  resolvePublicImageUrlFromRow,
} from "@aqui-suena/api/domain/directory/model/media-url";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { getEntitlements } from "@aqui-suena/api/domain/plans/entitlements";
import { groupBy, indexFirst } from "@aqui-suena/api/shared/group-by";

export type BusinessCarouselDeps = {
  readonly businessRepository: BusinessRepository;
  readonly flyerRepository: FlyerRepository;
  readonly hourRepository: HourRepository;
  readonly photoRepository: Pick<PhotoRepository, "listAllByBusinesses">;
  readonly subscriptionRepository: SubscriptionRepository;
  readonly mediaRepository: Pick<MediaRepository, "getByIds">;
  readonly storage: ObjectStorage | undefined;
};

export async function getBusinessCarousel(
  deps: BusinessCarouselDeps,
  now: Date,
  publicBaseUrl: string,
): Promise<AdsCarouselItem[]> {
  const businesses = await deps.businessRepository.listAll();

  if (businesses.length === 0) return [];

  const businessIds = businesses.map((business) => business.id);
  const accountIds = [...new Set(businesses.map((business) => business.accountId))];

  const [flyers, hours, photos, subscriptions] = await Promise.all([
    deps.flyerRepository.listByBusinesses(businessIds),
    deps.hourRepository.listByBusinesses(businessIds),
    deps.photoRepository.listAllByBusinesses(businessIds),
    deps.subscriptionRepository.getActiveByAccounts(accountIds, now),
  ]);

  const flyerByBusiness = indexFirst(flyers, (flyer) => flyer.businessId);
  const hoursByBusiness = groupBy(hours, (hour) => hour.businessId);
  const logoPhotoByBusiness = indexFirst(
    photos.filter((photo) => photo.kind === "logo"),
    (photo) => photo.businessId,
  );
  const subscriptionByAccount = indexFirst(subscriptions, (subscription) => subscription.accountId);

  const mediaIds = [
    ...flyers.map((flyer) => flyer.mediaId),
    ...[...logoPhotoByBusiness.values()].map((photo) => photo.mediaId),
  ].filter((mediaId): mediaId is string => mediaId !== null);

  const mediaById = indexFirst(
    mediaIds.length === 0 ? [] : await deps.mediaRepository.getByIds(mediaIds),
    (row) => row.id,
  );

  const sponsors: CarouselSlotInput[] = [];
  const itemsById = new Map<string, AdsCarouselItem>();

  for (const business of businesses) {
    const flyer = flyerByBusiness.get(business.id) ?? null;
    const logoPhoto = logoPhotoByBusiness.get(business.id) ?? null;
    const hours = hoursByBusiness.get(business.id) ?? [];

    const imageUrl =
      flyer === null
        ? null
        : resolvePublicImageUrlFromRow(
            deps.storage,
            publicBaseUrl,
            flyer.mediaId === null ? null : (mediaById.get(flyer.mediaId) ?? null),
            flyer,
          );

    const logoUrl =
      logoPhoto === null
        ? null
        : await resolveMediaUrlFromRow(
            deps.storage,
            logoPhoto.mediaId === null ? null : (mediaById.get(logoPhoto.mediaId) ?? null),
            logoPhoto,
          );

    const plan = resolvePlan(subscriptionByAccount.get(business.accountId) ?? null, now);
    const priority = getEntitlements(plan).priority;
    const appearances = getEntitlements(plan).carouselAppearances;
    const eligible = flyer !== null && imageUrl !== null;

    if (eligible && flyer !== null && imageUrl !== null) {
      const item = toCarouselItem(
        {
          business: {
            id: business.id,
            name: business.name,
            category: business.category,
            delivery: business.delivery,
            plan,
            timezone: business.timezone,
            phone: business.phone,
            address: business.address,
          },
          hours,
        },
        imageUrl,
        now,
        logoUrl,
      );
      itemsById.set(business.id, item);
    }

    sponsors.push({
      id: business.id,
      priority,
      updatedAt: business.updatedAt.getTime(),
      appearances,
      eligible,
    });
  }

  const slots = selectCarouselSlots(sponsors);

  return slots
    .map((id) => itemsById.get(id))
    .filter((item): item is AdsCarouselItem => item !== undefined);
}
