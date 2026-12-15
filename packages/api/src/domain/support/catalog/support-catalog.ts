import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

export const SUPPORT_CATALOG_ENTRY_KINDS = ["product", "business"] as const;

export type SupportCatalogEntryKind = (typeof SUPPORT_CATALOG_ENTRY_KINDS)[number];

export const SUPPORT_CATALOG_PROMPT_VERSION = "support-catalog-v1";

export const SUPPORT_CATALOG_RETRIEVAL_TOP_K = 5;
export const SUPPORT_CATALOG_RETRIEVAL_CANDIDATE_CAP = 200;
export const SUPPORT_CATALOG_RETRIEVAL_MIN_SCORE = 0.3;
export const SUPPORT_CATALOG_MAX_QUERY_TERMS = 16;
export const SUPPORT_CATALOG_SEMANTIC_WEIGHT = 0.6;
export const SUPPORT_CATALOG_KEYWORD_WEIGHT = 0.4;

export type SupportCatalogBusinessInput = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly subcategory: string | null;
  readonly categoryOther: string | null;
  readonly subcategoryOther: string | null;
  readonly products: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string | null;
  }[];
  readonly services: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string | null;
  }[];
};

export type SupportCatalogEntryDocument = {
  readonly kind: SupportCatalogEntryKind;
  readonly targetId: string;
  readonly businessId: string;
  readonly title: string;
  readonly document: string;
};

export type SupportCatalogEntryHashInput = {
  readonly kind: SupportCatalogEntryKind;
  readonly targetId: string;
  readonly businessId: string;
  readonly document: string;
  readonly embeddingModel: string;
};

export type SupportCatalogEntryKey = {
  readonly kind: SupportCatalogEntryKind;
  readonly targetId: string;
};

export type SupportCatalogStoredEntry = SupportCatalogEntryKey & {
  readonly businessId: string;
  readonly document: string;
  readonly embedding: readonly number[];
  readonly embeddingModel: string;
  readonly contentHash: string;
};

export type SupportCatalogEntryChanges = {
  readonly upsert: readonly SupportCatalogStoredEntry[];
  readonly remove: readonly SupportCatalogEntryKey[];
};

export type SupportCatalogSourceQuery = {
  readonly cursor?: string;
  readonly limit: number;
};

export type SupportCatalogSourcePage = {
  readonly businesses: readonly SupportCatalogBusinessInput[];
  readonly nextCursor: string | null;
};

export interface SupportCatalogSource {
  listVisibleBusinesses(query: SupportCatalogSourceQuery): Promise<SupportCatalogSourcePage>;
}

export interface SupportCatalogEmbeddingIndex extends SupportCatalogCandidates {
  listByBusiness(businessId: string): Promise<SupportCatalogStoredEntry[]>;
  saveChanges(changes: SupportCatalogEntryChanges): Promise<void>;
  removeBusiness(businessId: string): Promise<void>;
}

export type SupportCatalogCandidate = {
  readonly kind: SupportCatalogEntryKind;
  readonly targetId: string;
  readonly businessId: string;
  readonly document: string;
  readonly embedding: readonly number[];
};

export type SupportCatalogCandidateQuery = {
  readonly limit: number;
  readonly embeddingModel: string;
  readonly kind?: SupportCatalogEntryKind;
};

export interface SupportCatalogCandidates {
  list(query: SupportCatalogCandidateQuery): Promise<SupportCatalogCandidate[]>;
}

export type SupportCatalogRetrievalQuery = {
  readonly text: string;
  readonly kind?: SupportCatalogEntryKind;
};

export type SupportCatalogRetrievalMatch = {
  readonly kind: SupportCatalogEntryKind;
  readonly targetId: string;
  readonly businessId: string;
  readonly score: number;
};

export interface SupportCatalogRetriever {
  retrieve(query: SupportCatalogRetrievalQuery): Promise<SupportCatalogRetrievalMatch[]>;
}

export function parseSupportCatalogEntryKind(value: unknown): SupportCatalogEntryKind {
  if (
    typeof value === "string" &&
    (SUPPORT_CATALOG_ENTRY_KINDS as readonly string[]).includes(value)
  ) {
    return value as SupportCatalogEntryKind;
  }

  throw new DataIntegrityError("catalogKind", value);
}

function humanize(value: string): string {
  return value.replaceAll("-", " ");
}

function classification(business: SupportCatalogBusinessInput): string {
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

function businessDocument(business: SupportCatalogBusinessInput): string {
  const lines = [`business: ${business.name}`, `category: ${classification(business)}`];
  const services = [...business.services].sort((left, right) => left.id.localeCompare(right.id));

  for (const service of services) {
    lines.push(`service: ${service.name}`);

    if (service.description !== null && service.description.length > 0) {
      lines.push(`description: ${service.description}`);
    }
  }

  return lines.join("\n");
}

function productDocument(
  business: SupportCatalogBusinessInput,
  product: SupportCatalogBusinessInput["products"][number],
): string {
  const lines = [
    `business: ${business.name}`,
    `category: ${classification(business)}`,
    `product: ${product.name}`,
  ];

  if (product.description !== null && product.description.length > 0) {
    lines.push(`description: ${product.description}`);
  }

  return lines.join("\n");
}

export function supportCatalogEntryDocuments(
  business: SupportCatalogBusinessInput,
): SupportCatalogEntryDocument[] {
  const products = [...business.products].sort((left, right) => left.id.localeCompare(right.id));

  return [
    {
      kind: "business",
      targetId: business.id,
      businessId: business.id,
      title: business.name,
      document: businessDocument(business),
    },
    ...products.map((product) => ({
      kind: "product" as const,
      targetId: product.id,
      businessId: business.id,
      title: product.name,
      document: productDocument(business, product),
    })),
  ];
}

export async function supportCatalogEntryContentHash(
  input: SupportCatalogEntryHashInput,
): Promise<string> {
  const payload = JSON.stringify([
    input.kind,
    input.targetId,
    input.businessId,
    input.document,
    input.embeddingModel,
    SUPPORT_CATALOG_PROMPT_VERSION,
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
