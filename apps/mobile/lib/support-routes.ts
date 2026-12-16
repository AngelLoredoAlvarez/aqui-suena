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

  if (link.kind === "flyer" && link.flyerId !== undefined) {
    return `/business/${encodeURIComponent(link.businessId)}?flyer=${encodeURIComponent(link.flyerId)}`;
  }

  return `/business/${encodeURIComponent(link.businessId)}`;
}
