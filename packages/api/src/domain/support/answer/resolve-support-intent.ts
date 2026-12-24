import { isProductOrServiceQuestion } from "@aqui-suena/api/domain/support/answer/support-business-profile-intent";
import {
  resolveSupportDirectoryClassification,
  type SupportDirectoryClassification,
  stripSupportDirectoryClassificationKeywords,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import {
  isDirectoryListingQuestion,
  isDirectoryOrHoursQuestion,
  requestedDirectoryAfterMinute,
  requestsDelivery,
  stripRequestedDirectoryAfterMinute,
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
  readonly directoryClassificationUnresolved: boolean;
  readonly directoryAfterMinute: number | null;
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
  const classificationResolution = capabilities.directory
    ? resolveSupportDirectoryClassification(text)
    : null;

  const directoryClassification =
    capabilities.directory && classificationResolution !== null
      ? classificationResolution.classification
      : null;

  const directoryClassificationUnresolved =
    capabilities.directory &&
    directoryClassification === null &&
    classificationResolution?.unresolved === true;

  const effectiveText =
    directoryClassification !== null && classificationResolution !== null
      ? classificationResolution.correctedText
      : text;

  const profile = capabilities.profile && isProductOrServiceQuestion(effectiveText);

  const directoryOrHours = capabilities.directory && isDirectoryOrHoursQuestion(effectiveText);

  const wantsDirectory =
    directoryOrHours || directoryClassification !== null || directoryClassificationUnresolved;

  const directoryListing =
    capabilities.directory &&
    (isDirectoryListingQuestion(effectiveText) ||
      (directoryClassification !== null && !directoryOrHours));

  const directoryDelivery = wantsDirectory && requestsDelivery(effectiveText);

  const product =
    !wantsDirectory &&
    !isPlanCatalogQuestion(effectiveText) &&
    isSpecificProductQuery(effectiveText, groups);

  const cheapestProduct = requestsCheapestProduct(effectiveText);

  const afterMinute = capabilities.directory ? requestedDirectoryAfterMinute(effectiveText) : null;

  let productQueryText = effectiveText;

  if (afterMinute !== null) {
    productQueryText = stripRequestedDirectoryAfterMinute(productQueryText);
  }

  if (directoryClassification !== null) {
    productQueryText = stripSupportDirectoryClassificationKeywords(
      productQueryText,
      directoryClassification,
    );
  }

  const rawProductQuery = productQuery(productQueryText, groups);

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
    directoryClassificationUnresolved,
    directoryAfterMinute: wantsDirectory ? afterMinute : null,
    product,
    cheapestProduct,
    directoryProductQuery,
    productSearchQuery,
  };
}
