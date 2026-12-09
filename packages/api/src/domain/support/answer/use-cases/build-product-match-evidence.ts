import type { VisibleProduct } from "@aqui-suena/api/domain/support/answer/product-catalog";
import type {
  SupportBusinessProduct,
  SupportProductMatchEntry,
  SupportProductMatchEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";

export const PRODUCT_MATCH_BUSINESS_LIMIT = 10;
export const PRODUCT_MATCH_PRODUCT_LIMIT = 10;

export type ProductMatchLimits = {
  readonly business?: number;
  readonly product?: number;
};

type BusinessGroup = {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: VisibleProduct["businessCategory"];
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly planId?: VisibleProduct["planId"];
  readonly products: SupportBusinessProduct[];
  productCount: number;
};

function toProduct(product: VisibleProduct): SupportBusinessProduct {
  return {
    productId: product.productId,
    name: product.productName,
    description: product.productDescription,
    price: product.productPrice,
  };
}

export function buildProductMatchEvidence(
  products: readonly VisibleProduct[],
  limits: ProductMatchLimits = {},
): SupportProductMatchEvidence {
  const businessLimit = Math.max(1, limits.business ?? PRODUCT_MATCH_BUSINESS_LIMIT);
  const productLimit = Math.max(1, limits.product ?? PRODUCT_MATCH_PRODUCT_LIMIT);
  const groups = new Map<string, BusinessGroup>();

  for (const product of products) {
    let group = groups.get(product.businessId);

    if (group === undefined) {
      group = {
        businessId: product.businessId,
        businessName: product.businessName,
        businessCategory: product.businessCategory,
        businessAddress: product.businessAddress,
        businessPhone: product.businessPhone,
        planId: product.planId,
        products: [],
        productCount: 0,
      };
      groups.set(product.businessId, group);
    }

    group.productCount += 1;

    if (group.products.length < productLimit) {
      group.products.push(toProduct(product));
    }
  }

  const entries: SupportProductMatchEntry[] = [...groups.values()]
    .slice(0, businessLimit)
    .map((group) => ({
      businessId: group.businessId,
      businessName: group.businessName,
      businessCategory: group.businessCategory,
      businessAddress: group.businessAddress,
      businessPhone: group.businessPhone,
      planId: group.planId,
      products: group.products,
      totalProducts: group.productCount,
    }));

  return { entries, totalBusinesses: groups.size };
}
