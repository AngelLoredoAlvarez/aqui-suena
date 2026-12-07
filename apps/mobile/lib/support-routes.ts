export type SupportLinkTarget = {
  readonly kind: "business" | "product" | "flyer";
  readonly businessId: string;
  readonly productId?: string;
  readonly flyerId?: string;
};

export function supportLinkRoute(link: SupportLinkTarget): string {
  if (link.kind === "product" && link.productId !== undefined) {
    return `/product/${encodeURIComponent(link.productId)}`;
  }

  return `/business/${encodeURIComponent(link.businessId)}`;
}
