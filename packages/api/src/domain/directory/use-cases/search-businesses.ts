import { isOpenNow, nextOpeningTime } from "@aqui-suena/api/domain/directory/contracts/listing";
import type {
  BusinessSearchFilters,
  BusinessSearchItem,
  BusinessSearchMatch,
} from "@aqui-suena/api/domain/directory/contracts/search";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import { resolveMediaUrl } from "@aqui-suena/api/domain/directory/model/media-url";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { getEntitlements, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";

export type SearchBusinessesDeps = {
  readonly business: BusinessRepository;
  readonly product: ProductRepository;
  readonly hour: HourRepository;
  readonly photo: Pick<PhotoRepository, "listAllByBusiness">;
  readonly media: MediaRepository;
  readonly storage: ObjectStorage | undefined;
  readonly resolvePlan: (accountId: string, now: Date) => Promise<PlanId>;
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
  const ranked: { item: BusinessSearchItem; priority: number }[] = [];

  for (const business of businesses) {
    if (input.category !== null && business.category !== input.category) continue;
    if (input.subcategory !== null && business.subcategory !== input.subcategory) continue;
    if (input.delivery && !business.delivery) continue;

    const [products, hours, plan, photos] = await Promise.all([
      deps.product.listAllByBusiness(business.id),
      deps.hour.listByBusiness(business.id),
      deps.resolvePlan(business.accountId, now),
      deps.photo.listAllByBusiness(business.id),
    ]);

    const logoPhoto = photos.find((photo) => photo.kind === "logo") ?? null;

    const logoUrl =
      logoPhoto === null ? null : await resolveMediaUrl(deps.media, deps.storage, logoPhoto);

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
