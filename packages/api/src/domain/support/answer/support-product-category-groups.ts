export const SUPPORT_PRODUCT_CATEGORY_GROUPS_VERSION = 1;

export type SupportProductCategoryGroup = {
  readonly name: string;
  readonly labelEs: string;
  readonly labelEn: string;
  readonly keywords: readonly string[];
  readonly alternatives: readonly string[];
};

export interface SupportProductCategoryGroupSource {
  load(): Promise<readonly SupportProductCategoryGroup[]>;
}

export const DEFAULT_PRODUCT_CATEGORY_GROUPS: readonly SupportProductCategoryGroup[] = [
  {
    name: "dessert",
    labelEs: "postres",
    labelEn: "desserts",
    keywords: ["postre", "postres", "dessert", "desserts"],
    alternatives: [
      "postre",
      "pastel",
      "tarta",
      "flan",
      "chocoflan",
      "carlota",
      "pay",
      "galleta",
      "concha",
      "helado",
      "reposteria",
      "dessert",
    ],
  },
];

export function productCategoryGroupKeywords(
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
): readonly string[] {
  return groups.flatMap((group) => group.keywords);
}

export function productCategoryGroupLabels(
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
): readonly string[] {
  return groups.flatMap((group) => [group.labelEs, group.labelEn]);
}
