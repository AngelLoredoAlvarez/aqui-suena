import type {
  BusinessCategory,
  BusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  isOtherSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/domain/directory/contracts/categories";

export type BusinessDraftClassification = {
  readonly category: BusinessCategory | null;
  readonly subcategory: BusinessSubcategory | null;
  readonly categoryOther: string | null;
  readonly subcategoryOther: string | null;
};

export type BusinessDraftDetails = {
  readonly name: string;
  readonly phone: string;
  readonly whatsapp: string;
  readonly address: string;
  readonly hours: string;
  readonly delivery: boolean;
  readonly ownsMedia: boolean;
};

export type BusinessDraft = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly updatedAt: Date;
};

export type SaveBusinessDraftInput = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
};

export interface BusinessDraftRepository {
  getByAccount(accountId: string): Promise<BusinessDraft | null>;
  save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft>;
  deleteByAccount(accountId: string): Promise<void>;
}

/** Drops classification values that do not belong together before persisting. */
export function normalizeBusinessDraft(input: SaveBusinessDraftInput): SaveBusinessDraftInput {
  const { category } = input.classification;
  const categoryOther = category === "other" ? input.classification.categoryOther : null;
  let subcategory: BusinessSubcategory | null = null;

  if (
    (category === "trades" || category === "professional") &&
    input.classification.subcategory !== null &&
    isSubcategoryOf(category, input.classification.subcategory)
  ) {
    subcategory = input.classification.subcategory;
  }

  const subcategoryOther =
    subcategory !== null && isOtherSubcategory(subcategory)
      ? input.classification.subcategoryOther
      : null;

  return {
    classification: {
      category,
      subcategory,
      categoryOther,
      subcategoryOther,
    },
    details: { ...input.details },
  };
}
