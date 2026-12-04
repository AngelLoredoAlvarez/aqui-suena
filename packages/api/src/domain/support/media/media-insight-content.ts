import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import type { WorkEntry } from "@aqui-suena/api/domain/directory/model/work-entry";
import type { MediaInsightKind } from "@aqui-suena/api/domain/support/media/media-insight";

export const MEDIA_INSIGHT_PROMPT_VERSION = "media-insight-v1";
export const MEDIA_OCR_PROMPT_VERSION = "media-ocr-v1";
export const MAX_MEDIA_INSIGHT_RETRIES = 3;
export const MAX_MEDIA_INSIGHT_ATTEMPTS = MAX_MEDIA_INSIGHT_RETRIES + 1;
export const MAX_MEDIA_INSIGHT_ERROR_LENGTH = 500;

export type MediaInsightDocumentInput = {
  business: Pick<
    Business,
    "name" | "category" | "subcategory" | "categoryOther" | "subcategoryOther" | "phone" | "address"
  >;
  planId: string | null;
  kind: MediaInsightKind;
  product?: Pick<Product, "name" | "description" | "price"> | null;
  workEntry?: Pick<WorkEntry, "title" | "description"> | null;
  ocrText?: string | null;
};

export type MediaInsightHashInput = {
  mediaId: string;
  mediaR2Key: string;
  businessId: string;
  kind: MediaInsightKind;
  photoId: string | null;
  flyerId: string | null;
  productId: string | null;
  workEntryId: string | null;
  document: string;
  embeddingModel: string;
};

function humanize(value: string): string {
  return value.replaceAll("-", " ");
}

function classification(business: MediaInsightDocumentInput["business"]): string {
  return [
    business.category,
    business.subcategory,
    business.categoryOther,
    business.subcategoryOther,
  ]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .map(humanize)
    .join(" / ");
}

export function mediaInsightDocument(input: MediaInsightDocumentInput): string {
  const lines = [`business: ${input.business.name}`, `category: ${classification(input.business)}`];

  if (input.planId !== null) {
    lines.push(`plan: ${input.planId}`);
  }

  lines.push(`kind: ${input.kind}`);

  if (input.business.phone !== null) {
    lines.push(`phone: ${input.business.phone}`);
  }

  if (input.business.address !== null) {
    lines.push(`address: ${input.business.address}`);
  }

  if (input.product !== null && input.product !== undefined) {
    lines.push(`product: ${input.product.name}`);

    if (input.product.description !== null) {
      lines.push(`description: ${input.product.description}`);
    }

    lines.push(`price: ${input.product.price}`);
  }

  if (input.workEntry !== null && input.workEntry !== undefined) {
    lines.push(`work: ${input.workEntry.title}`);

    if (input.workEntry.description !== null) {
      lines.push(`description: ${input.workEntry.description}`);
    }
  }

  if (input.ocrText !== null && input.ocrText !== undefined && input.ocrText.length > 0) {
    lines.push(`ocr: ${input.ocrText}`);
  }

  return lines.join("\n");
}

export async function mediaInsightContentHash(input: MediaInsightHashInput): Promise<string> {
  const payload = JSON.stringify([
    input.mediaId,
    input.mediaR2Key,
    input.businessId,
    input.kind,
    input.photoId,
    input.flyerId,
    input.productId,
    input.workEntryId,
    input.document,
    input.embeddingModel,
    MEDIA_INSIGHT_PROMPT_VERSION,
    MEDIA_OCR_PROMPT_VERSION,
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
