import {
  SUPPORT_LINK_TARGET_LOOKUP_LIMIT,
  type SupportBusinessLinkTarget,
  type SupportBusinessLinkTargetSource,
} from "@aqui-suena/api/domain/support/answer/support-link-targets";

type BusinessIdRow = {
  business_id: string;
};

type FlyerRow = {
  id: string;
  business_id: string;
};

export class D1SupportBusinessLinkTargets implements SupportBusinessLinkTargetSource {
  constructor(private readonly db: D1Database) {}

  async load(
    businessIds: readonly string[],
  ): Promise<ReadonlyMap<string, SupportBusinessLinkTarget>> {
    const unique = [...new Set(businessIds)].slice(0, SUPPORT_LINK_TARGET_LOOKUP_LIMIT);
    const targets = new Map<string, SupportBusinessLinkTarget>();

    for (const businessId of unique) {
      targets.set(businessId, { hasCatalog: false, flyerId: null });
    }

    if (unique.length === 0) {
      return targets;
    }

    const placeholders = unique.map(() => "?").join(", ");

    const [products, services, flyers] = await Promise.all([
      this.db
        .prepare(
          `SELECT DISTINCT p.business_id
          FROM products p
          JOIN businesses b ON b.id = p.business_id
          WHERE b.hidden_at IS NULL AND p.business_id IN (${placeholders})`,
        )
        .bind(...unique)
        .all(),
      this.db
        .prepare(
          `SELECT DISTINCT s.business_id
          FROM services s
          JOIN businesses b ON b.id = s.business_id
          WHERE b.hidden_at IS NULL AND s.business_id IN (${placeholders})`,
        )
        .bind(...unique)
        .all(),
      this.db
        .prepare(
          `SELECT f.id, f.business_id
          FROM flyers f
          JOIN businesses b ON b.id = f.business_id
          WHERE b.hidden_at IS NULL AND f.business_id IN (${placeholders})`,
        )
        .bind(...unique)
        .all(),
    ]);

    const catalogIds = new Set<string>([
      ...(products.results as BusinessIdRow[]).map((row) => row.business_id),
      ...(services.results as BusinessIdRow[]).map((row) => row.business_id),
    ]);

    for (const businessId of catalogIds) {
      const current = targets.get(businessId);

      if (current !== undefined) {
        targets.set(businessId, { ...current, hasCatalog: true });
      }
    }

    for (const row of flyers.results as FlyerRow[]) {
      const current = targets.get(row.business_id);

      if (current !== undefined) {
        targets.set(row.business_id, { ...current, flyerId: row.id });
      }
    }

    return targets;
  }
}
