import { isProductOrServiceQuestion } from "@aqui-suena/api/domain/support/answer/support-business-profile-intent";
import {
  findSupportDirectoryClassification,
  type SupportDirectoryClassification,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import {
  isDirectoryListingQuestion,
  isDirectoryOrHoursQuestion,
  requestsDelivery,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import { isPlanCatalogQuestion } from "@aqui-suena/api/domain/support/answer/support-plan-catalog-intent";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  type SupportProductCategoryGroup,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  isSpecificProductQuery,
  productQuery,
  requestsCheapestProduct,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";

export type SupportIntentCapabilities = {
  readonly profile: boolean;
  readonly directory: boolean;
};

export type SupportIntent = {
  readonly profile: boolean;
  readonly wantsDirectory: boolean;
  readonly directoryListing: boolean;
  readonly directoryDelivery: boolean;
  readonly directoryClassification: SupportDirectoryClassification | null;
  readonly product: boolean;
  readonly cheapestProduct: boolean;
  readonly directoryProductQuery: ProductQuery | null;
  readonly productSearchQuery: ProductQuery | null;
};

export function resolveSupportIntent(
  text: string,
  capabilities: SupportIntentCapabilities,
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
): SupportIntent {
  const profile = capabilities.profile && isProductOrServiceQuestion(text);

  const directoryOrHours = capabilities.directory && isDirectoryOrHoursQuestion(text);

  const directoryClassification = capabilities.directory
    ? findSupportDirectoryClassification(text)
    : null;

  const wantsDirectory = directoryOrHours || directoryClassification !== null;

  const directoryListing =
    capabilities.directory &&
    (isDirectoryListingQuestion(text) || (directoryClassification !== null && !directoryOrHours));

  const directoryDelivery = wantsDirectory && requestsDelivery(text);

  const product =
    !wantsDirectory && !isPlanCatalogQuestion(text) && isSpecificProductQuery(text, groups);

  const cheapestProduct = requestsCheapestProduct(text);

  const rawProductQuery = productQuery(text, groups);

  const directoryProductQuery =
    wantsDirectory && (rawProductQuery.terms.length > 0 || rawProductQuery.categories.length > 0)
      ? rawProductQuery
      : null;

  const productSearchQuery = product ? rawProductQuery : directoryProductQuery;

  return {
    profile,
    wantsDirectory,
    directoryListing,
    directoryDelivery,
    directoryClassification,
    product,
    cheapestProduct,
    directoryProductQuery,
    productSearchQuery,
  };
}
