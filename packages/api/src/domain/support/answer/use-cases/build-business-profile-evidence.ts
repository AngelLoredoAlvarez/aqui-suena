import { openingStateAt } from "@aqui-suena/api/domain/directory/contracts/listing";
import type { BusinessDirectoryReader } from "@aqui-suena/api/domain/directory/model/business-directory";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type { ServiceRepository } from "@aqui-suena/api/domain/directory/model/service";
import { findBestBusinessMatch } from "@aqui-suena/api/domain/support/answer/support-business-profile-intent";
import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import type {
  SupportBusinessProduct,
  SupportBusinessProfileEntry,
  SupportBusinessProfileEvidence,
  SupportBusinessService,
} from "@aqui-suena/api/domain/support/answer/support-evidence";

export const BUSINESS_PROFILE_PRODUCT_LIMIT = 10;
export const BUSINESS_PROFILE_SERVICE_LIMIT = 10;

export type BuildBusinessProfileEvidenceDeps = {
  readonly directory: BusinessDirectoryReader;
  readonly products: Pick<ProductRepository, "listAllByBusiness">;
  readonly services: Pick<ServiceRepository, "listAllByBusiness">;
  readonly now: () => Date;
  readonly productLimit?: number;
  readonly serviceLimit?: number;
};

function prioritizeByMessage<T extends { name: string }>(
  items: readonly T[],
  message: string,
): T[] {
  const text = foldForMatch(message);

  return [...items].sort((left, right) => {
    const leftMatch = text.includes(foldForMatch(left.name)) ? 1 : 0;
    const rightMatch = text.includes(foldForMatch(right.name)) ? 1 : 0;

    return rightMatch - leftMatch;
  });
}

export class BuildBusinessProfileEvidence {
  private readonly productLimit: number;
  private readonly serviceLimit: number;

  constructor(private readonly deps: BuildBusinessProfileEvidenceDeps) {
    this.productLimit = deps.productLimit ?? BUSINESS_PROFILE_PRODUCT_LIMIT;
    this.serviceLimit = deps.serviceLimit ?? BUSINESS_PROFILE_SERVICE_LIMIT;
  }

  async build(message: string): Promise<SupportBusinessProfileEvidence> {
    const listings = await this.deps.directory.listVisible();

    const match = findBestBusinessMatch(
      message,
      listings.map(({ business }) => business),
    );

    if (match === null) return { entries: [] };

    const listing = listings.find(({ business }) => business.id === match.id);

    if (listing === undefined) return { entries: [] };

    const [products, services] = await Promise.all([
      this.deps.products.listAllByBusiness(match.id),
      this.deps.services.listAllByBusiness(match.id),
    ]);

    const now = this.deps.now();
    const state = openingStateAt(listing.hours, match.timezone, now);
    const prioritizedProducts = prioritizeByMessage(products, message);
    const prioritizedServices = prioritizeByMessage(services, message);

    const profile: SupportBusinessProfileEntry = {
      businessId: match.id,
      businessName: match.name,
      businessCategory: match.category,
      businessAddress: match.address,
      businessPhone: match.phone,
      hours: [...listing.hours],
      currentLocalTime: state.currentLocalTime,
      timezone: match.timezone,
      openNow: state.status === "unknown" ? null : state.status === "open",
      closesAt: state.closesAt,
      products: prioritizedProducts.slice(0, this.productLimit).map(toProductEvidence),
      productTotal: products.length,
      services: prioritizedServices.slice(0, this.serviceLimit).map(toServiceEvidence),
      serviceTotal: services.length,
    };

    return { entries: [profile] };
  }
}

function toProductEvidence(product: {
  id: string;
  name: string;
  description: string | null;
  price: number;
}): SupportBusinessProduct {
  return {
    productId: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
  };
}

function toServiceEvidence(service: {
  id: string;
  name: string;
  description: string | null;
  basePrice: number | null;
}): SupportBusinessService {
  return {
    serviceId: service.id,
    name: service.name,
    description: service.description,
    basePrice: service.basePrice,
  };
}
