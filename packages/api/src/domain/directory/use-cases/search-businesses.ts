import { isOpenNow, nextOpeningTime } from "@aqui-suena/api/domain/directory/contracts/listing";
import type {
  BusinessSearchFilters,
  BusinessSearchItem,
  BusinessSearchMatch,
} from "@aqui-suena/api/domain/directory/contracts/search";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import { resolveMediaUrlFromRow } from "@aqui-suena/api/domain/directory/model/media-url";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { getEntitlements, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { groupBy, indexFirst } from "@aqui-suena/api/shared/group-by";

export type SearchBusinessesDeps = {
  readonly business: BusinessRepository;
  readonly product: Pick<ProductRepository, "listAllByBusinesses">;
  readonly hour: HourRepository;
  readonly photo: Pick<PhotoRepository, "listAllByBusinesses">;
  readonly media: Pick<MediaRepository, "getByIds">;
  readonly storage: ObjectStorage | undefined;
  readonly resolvePlans: (
    accountIds: readonly string[],
    now: Date,
  ) => Promise<ReadonlyMap<string, PlanId>>;
};

export type SearchBusinessesInput = BusinessSearchFilters & { q: string };

const MATCH_WEIGHT: Readonly<Record<BusinessSearchMatch, number>> = {
  name: 0,
  category: 1,
  product: 2,
};

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-MX");
}

function matchedProduct(
  products: readonly { id: string; name: string; price: number }[],
  term: string,
): { id: string; name: string; price: number } | null {
  return products.find((product) => fold(product.name).includes(term)) ?? null;
}

export async function searchBusinesses(
  deps: SearchBusinessesDeps,
  input: SearchBusinessesInput,
  now: Date = new Date(),
): Promise<BusinessSearchItem[]> {
  const term = fold(input.q);
  const browsing = term.length === 0;

  if (browsing && input.category === null && input.subcategory === null) return [];

  const businesses = await deps.business.listAll();

  const candidates = businesses.filter(
    (business) =>
      (input.category === null || business.category === input.category) &&
      (input.subcategory === null || business.subcategory === input.subcategory) &&
      (!input.delivery || business.delivery),
  );

  if (candidates.length === 0) return [];

  const businessIds = candidates.map((business) => business.id);
  const accountIds = [...new Set(candidates.map((business) => business.accountId))];

  const [products, hours, photos, plans] = await Promise.all([
    deps.product.listAllByBusinesses(businessIds),
    deps.hour.listByBusinesses(businessIds),
    deps.photo.listAllByBusinesses(businessIds),
    deps.resolvePlans(accountIds, now),
  ]);

  const productsByBusiness = groupBy(products, (product) => product.businessId);
  const hoursByBusiness = groupBy(hours, (hour) => hour.businessId);

  const logoPhotoByBusiness = indexFirst(
    photos.filter((photo) => photo.kind === "logo"),
    (photo) => photo.businessId,
  );

  const logoMediaIds = [...logoPhotoByBusiness.values()]
    .map((photo) => photo.mediaId)
    .filter((mediaId): mediaId is string => mediaId !== null);

  const mediaById = indexFirst(
    logoMediaIds.length === 0 ? [] : await deps.media.getByIds(logoMediaIds),
    (row) => row.id,
  );

  const ranked: { item: BusinessSearchItem; priority: number }[] = [];

  for (const business of candidates) {
    const products = productsByBusiness.get(business.id) ?? [];
    const hours = hoursByBusiness.get(business.id) ?? [];
    const plan = plans.get(business.accountId) ?? "community";
    const logoPhoto = logoPhotoByBusiness.get(business.id) ?? null;

    const logoUrl =
      logoPhoto === null
        ? null
        : await resolveMediaUrlFromRow(
            deps.storage,
            logoPhoto.mediaId === null ? null : (mediaById.get(logoPhoto.mediaId) ?? null),
            logoPhoto,
          );

    const isOpen = isOpenNow(hours, business.timezone, now);

    if (input.openNow && !isOpen) continue;

    const nameMatch = !browsing && fold(business.name).includes(term);

    const categoryMatch =
      !browsing &&
      ((business.categoryOther !== null && fold(business.categoryOther).includes(term)) ||
        (business.subcategoryOther !== null && fold(business.subcategoryOther).includes(term)));

    const product = browsing || nameMatch || categoryMatch ? null : matchedProduct(products, term);

    if (!browsing && !nameMatch && !categoryMatch && product === null) continue;

    let match: BusinessSearchMatch;

    if (browsing) {
      match = "category";
    } else if (nameMatch) {
      match = "name";
    } else if (categoryMatch) {
      match = "category";
    } else {
      match = "product";
    }

    const opensAt = isOpen
      ? undefined
      : (nextOpeningTime(hours, business.timezone, now) ?? undefined);

    ranked.push({
      priority: getEntitlements(plan).priority,
      item: {
        id: business.id,
        name: business.name,
        category: business.category,
        subcategory: business.subcategory,
        categoryOther: business.categoryOther,
        subcategoryOther: business.subcategoryOther,
        delivery: business.delivery,
        plan,
        isOpen,
        ...(opensAt === undefined ? {} : { opensAt }),
        phone: business.phone,
        address: business.address,
        logoUrl,
        match,
        product: match === "product" ? product : null,
      },
    });
  }

  ranked.sort((left, right) => {
    if (left.priority !== right.priority) return right.priority - left.priority;

    const weight = MATCH_WEIGHT[left.item.match] - MATCH_WEIGHT[right.item.match];

    if (weight !== 0) return weight;

    return left.item.name.localeCompare(right.item.name, "es-MX");
  });

  return ranked.slice(0, input.limit).map((entry) => entry.item);
}
