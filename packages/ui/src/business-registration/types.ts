import type { BusinessCategory, BusinessSubcategory } from "@aqui-suena/api/categories";

export type BusinessClassificationDraft = {
  readonly category: BusinessCategory | null;
  readonly subcategory: BusinessSubcategory | null;
  readonly categoryOther: string | null;
  readonly subcategoryOther: string | null;
};

export type BusinessCategorySelection = BusinessClassificationDraft;

export type BusinessDetailsDraft = {
  readonly name: string;
  readonly phone: string;
  readonly whatsapp: string;
  readonly address: string;
  readonly hours: string;
  readonly delivery: boolean;
  readonly ownsMedia: boolean;
};

export type BusinessCategoryStepErrors = {
  category?: "required";
  subcategory?: "required";
  categoryOther?: "required";
  subcategoryOther?: "required";
};

export type BusinessDetailsFieldErrors = {
  name?: "required";
  phone?: "required" | "invalid";
  whatsapp?: "invalid";
  address?: "required";
  ownsMedia?: "required";
};
