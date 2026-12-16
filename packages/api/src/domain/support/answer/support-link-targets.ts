export const SUPPORT_LINK_TARGET_LOOKUP_LIMIT = 100;

export type SupportBusinessLinkTarget = {
  readonly hasCatalog: boolean;
  readonly flyerId: string | null;
};

export interface SupportBusinessLinkTargetSource {
  load(businessIds: readonly string[]): Promise<ReadonlyMap<string, SupportBusinessLinkTarget>>;
}
