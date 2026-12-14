import type {
  SupportProductCategoryGroup,
  SupportProductCategoryGroupSource,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";

type GroupRow = {
  name: string;
  label_es: string;
  label_en: string;
};

type GroupTermRow = {
  group_name: string;
  term: string;
  kind: "keyword" | "alternative";
};

export class D1SupportCategoryGroupRepository implements SupportProductCategoryGroupSource {
  constructor(private readonly db: D1Database) {}

  async load(): Promise<readonly SupportProductCategoryGroup[]> {
    const [groupResult, termResult] = await Promise.all([
      this.db
        .prepare("SELECT name, label_es, label_en FROM support_product_groups ORDER BY name")
        .all(),
      this.db
        .prepare(
          `SELECT group_name, term, kind
          FROM support_product_group_terms
          ORDER BY group_name, kind, term`,
        )
        .all(),
    ]);

    const keywords = new Map<string, string[]>();
    const alternatives = new Map<string, string[]>();

    for (const raw of termResult.results) {
      const row = raw as GroupTermRow;

      if (row.kind !== "keyword" && row.kind !== "alternative") {
        continue;
      }

      const target = row.kind === "keyword" ? keywords : alternatives;
      const list = target.get(row.group_name) ?? [];

      list.push(row.term);
      target.set(row.group_name, list);
    }

    return groupResult.results.map((raw) => {
      const row = raw as GroupRow;

      return {
        name: row.name,
        labelEs: row.label_es,
        labelEn: row.label_en,
        keywords: keywords.get(row.name) ?? [],
        alternatives: alternatives.get(row.name) ?? [],
      };
    });
  }
}
