import type {
  SupportBusinessProfileEvidence,
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
  SupportEvidenceEntry,
  SupportEvidencePack,
  SupportProductMatchEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportBusinessLinkTarget } from "@aqui-suena/api/domain/support/answer/support-link-targets";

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
  readonly businessTargets?: ReadonlyMap<string, SupportBusinessLinkTarget>;
};

type ResolvedLinkCandidate = {
  readonly businessId: string;
  readonly businessName: string;
  readonly flyerId: string | null;
  readonly mediaId?: string;
  readonly channel: SupportLinkChannel;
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

export function buildProductBusinessLinks(
  productMatches: SupportProductMatchEvidence,
): SupportLink[] {
  return productMatches.entries.map((entry) => ({
    kind: "business",
    businessId: entry.businessId,
    label: entry.businessName,
    channel: "organic",
  }));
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

function resolvedLink(
  candidate: ResolvedLinkCandidate,
  target: SupportBusinessLinkTarget | undefined,
): SupportLink {
  const hasCatalog = target?.hasCatalog === true;
  const flyerId = candidate.flyerId ?? target?.flyerId ?? null;

  if (!hasCatalog && flyerId !== null) {
    return {
      kind: "flyer",
      businessId: candidate.businessId,
      flyerId,
      ...(candidate.mediaId === undefined ? {} : { mediaId: candidate.mediaId }),
      label: candidate.businessName,
      channel: candidate.channel,
    };
  }

  return {
    kind: "business",
    businessId: candidate.businessId,
    ...(candidate.mediaId === undefined ? {} : { mediaId: candidate.mediaId }),
    label: candidate.businessName,
    channel: candidate.channel,
  };
}

function buildTargetResolvedLinks(input: BuildSupportLinksInput): SupportLink[] {
  const links: SupportLink[] = [];
  const seenBusinesses = new Set<string>();

  const push = (candidate: ResolvedLinkCandidate): void => {
    if (seenBusinesses.has(candidate.businessId)) return;

    seenBusinesses.add(candidate.businessId);
    links.push(resolvedLink(candidate, input.businessTargets?.get(candidate.businessId)));
  };

  for (const entry of input.cited) {
    push({
      businessId: entry.businessId,
      businessName: entry.businessName,
      flyerId: entry.flyerId,
      mediaId: entry.mediaId,
      channel: "organic",
    });
  }

  for (const link of input.profileLinks ?? []) {
    push({
      businessId: link.businessId,
      businessName: link.label,
      flyerId: link.flyerId ?? null,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
      channel: link.channel,
    });
  }

  for (const link of input.productLinks ?? []) {
    push({
      businessId: link.businessId,
      businessName: link.label,
      flyerId: null,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
      channel: link.channel,
    });
  }

  for (const entry of input.directory ?? []) {
    push({
      businessId: entry.businessId,
      businessName: entry.businessName,
      flyerId: null,
      channel: "organic",
    });
  }

  for (const entry of input.highlighted) {
    push({
      businessId: entry.businessId,
      businessName: entry.businessName,
      flyerId: entry.flyerId,
      mediaId: entry.mediaId,
      channel: "highlighted",
    });
  }

  return links;
}

export function buildSupportLinks(input: BuildSupportLinksInput): SupportLink[] {
  if (input.businessTargets !== undefined) {
    return buildTargetResolvedLinks(input);
  }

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
