import type {
  SupportBusinessProfileEvidence,
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
  SupportEvidenceEntry,
  SupportEvidencePack,
  SupportProductMatchEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";

export type SupportLinkKind = "business" | "product" | "flyer";
export type SupportLinkChannel = "organic" | "highlighted";

export type SupportLink = {
  readonly kind: SupportLinkKind;
  readonly businessId: string;
  readonly productId?: string;
  readonly flyerId?: string;
  readonly mediaId?: string;
  readonly label: string;
  readonly channel: SupportLinkChannel;
};

export type BuildSupportLinksInput = {
  readonly cited: readonly SupportEvidenceEntry[];
  readonly highlighted: readonly SupportEvidenceEntry[];
  readonly directory?: readonly SupportDirectoryEntry[];
  readonly profileLinks?: readonly SupportLink[];
  readonly productLinks?: readonly SupportLink[];
};

export function citedEntries(evidence: SupportEvidencePack, reply: string): SupportEvidenceEntry[] {
  return evidence.entries.filter((entry) => reply.includes(entry.businessName));
}

export function citedDirectoryEntries(
  directory: SupportDirectoryEvidence,
  reply: string,
): SupportDirectoryEntry[] {
  return directory.entries.filter((entry) => reply.includes(entry.businessName));
}

export function buildBusinessProfileLinks(
  profiles: SupportBusinessProfileEvidence,
  reply: string,
): SupportLink[] {
  const links: SupportLink[] = [];
  const seen = new Set<string>();

  const push = (link: SupportLink): void => {
    const key = linkKey(link);

    if (seen.has(key)) return;

    seen.add(key);
    links.push(link);
  };

  for (const entry of profiles.entries) {
    if (!reply.includes(entry.businessName)) continue;

    push({
      kind: "business",
      businessId: entry.businessId,
      label: entry.businessName,
      channel: "organic",
    });

    for (const product of entry.products) {
      if (!reply.includes(product.name)) continue;

      push({
        kind: "product",
        businessId: entry.businessId,
        productId: product.productId,
        label: product.name,
        channel: "organic",
      });
    }
  }

  return links;
}

export function buildProductMatchLinks(
  productMatches: SupportProductMatchEvidence,
  reply: string,
): SupportLink[] {
  const links: SupportLink[] = [];

  const seen = new Set<string>();

  const push = (link: SupportLink): void => {
    const key = linkKey(link);

    if (seen.has(key)) return;

    seen.add(key);
    links.push(link);
  };

  for (const entry of productMatches.entries) {
    const citesBusiness = reply.includes(entry.businessName);

    const citedProducts = entry.products.filter((product) => reply.includes(product.name));

    if (!citesBusiness && citedProducts.length === 0) continue;

    push({
      kind: "business",
      businessId: entry.businessId,
      label: entry.businessName,
      channel: "organic",
    });

    for (const product of citedProducts) {
      push({
        kind: "product",
        businessId: entry.businessId,
        productId: product.productId,
        label: product.name,
        channel: "organic",
      });
    }
  }

  return links;
}

function linkForEntry(entry: SupportEvidenceEntry, channel: SupportLinkChannel): SupportLink {
  if (entry.flyerId !== null) {
    return {
      kind: "flyer",
      businessId: entry.businessId,
      flyerId: entry.flyerId,
      mediaId: entry.mediaId,
      label: entry.businessName,
      channel,
    };
  }

  if (entry.productId !== null) {
    return {
      kind: "product",
      businessId: entry.businessId,
      productId: entry.productId,
      mediaId: entry.mediaId,
      label: entry.productName ?? entry.businessName,
      channel,
    };
  }

  return {
    kind: "business",
    businessId: entry.businessId,
    mediaId: entry.mediaId,
    label: entry.businessName,
    channel,
  };
}

function linkKey(link: SupportLink): string {
  switch (link.kind) {
    case "flyer":
      return `flyer:${link.flyerId ?? ""}`;
    case "product":
      return `product:${link.productId ?? ""}`;
    case "business":
      return `business:${link.businessId}`;
  }
}

export function buildSupportLinks(input: BuildSupportLinksInput): SupportLink[] {
  const links: SupportLink[] = [];
  const seen = new Set<string>();

  for (const entry of input.cited) {
    const link = linkForEntry(entry, "organic");
    const key = linkKey(link);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    links.push(link);
  }

  for (const link of input.profileLinks ?? []) {
    const key = linkKey(link);

    if (seen.has(key)) continue;

    seen.add(key);
    links.push(link);
  }

  for (const link of input.productLinks ?? []) {
    const key = linkKey(link);

    if (seen.has(key)) continue;

    seen.add(key);
    links.push(link);
  }

  for (const entry of input.directory ?? []) {
    const link: SupportLink = {
      kind: "business",
      businessId: entry.businessId,
      label: entry.businessName,
      channel: "organic",
    };

    const key = linkKey(link);

    if (seen.has(key)) continue;

    seen.add(key);
    links.push(link);
  }

  for (const entry of input.highlighted) {
    const link = linkForEntry(entry, "highlighted");
    const key = linkKey(link);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    links.push(link);
  }

  return links;
}
