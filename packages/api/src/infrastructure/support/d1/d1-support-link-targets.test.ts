import { SUPPORT_LINK_TARGET_LOOKUP_LIMIT } from "@aqui-suena/api/domain/support/answer/support-link-targets";
import { D1SupportBusinessLinkTargets } from "@aqui-suena/api/infrastructure/support/d1/d1-support-link-targets";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

function fakeTargets(rows: {
  products?: readonly unknown[];
  services?: readonly unknown[];
  flyers?: readonly unknown[];
}) {
  return new FakeD1Database(({ sql }) => {
    if (sql.includes("FROM products p")) {
      return { all: rows.products ?? [] };
    }

    if (sql.includes("FROM services s")) {
      return { all: rows.services ?? [] };
    }

    return { all: rows.flyers ?? [] };
  });
}

describe("D1SupportBusinessLinkTargets", () => {
  it("marks businesses with catalog entries and their flyer", async () => {
    const fake = fakeTargets({
      products: [{ business_id: "biz-1" }],
      services: [{ business_id: "biz-2" }],
      flyers: [{ id: "flyer-1", business_id: "biz-1" }],
    });

    const targets = await new D1SupportBusinessLinkTargets(fake.db).load(["biz-1", "biz-2"]);

    expect(targets.get("biz-1")).toEqual({ hasCatalog: true, flyerId: "flyer-1" });
    expect(targets.get("biz-2")).toEqual({ hasCatalog: true, flyerId: null });
    expect([...targets.keys()]).toEqual(["biz-1", "biz-2"]);
  });

  it("defaults to no catalog and no flyer for businesses without matches", async () => {
    const fake = fakeTargets({});

    const targets = await new D1SupportBusinessLinkTargets(fake.db).load(["biz-3"]);

    expect(targets.get("biz-3")).toEqual({ hasCatalog: false, flyerId: null });

    const statements = fake.statements.map((statement) => normalizeSql(statement.sql));

    expect(statements).toHaveLength(3);
    expect(statements.every((sql) => sql.includes("IN (?)"))).toBe(true);
  });

  it("deduplicates ids and skips the query when nothing is requested", async () => {
    const empty = fakeTargets({});

    await expect(new D1SupportBusinessLinkTargets(empty.db).load([])).resolves.toEqual(new Map());
    expect(empty.statements).toHaveLength(0);

    const repeated = fakeTargets({});
    const targets = await new D1SupportBusinessLinkTargets(repeated.db).load(["biz-1", "biz-1"]);

    expect([...targets.keys()]).toEqual(["biz-1"]);
    expect(repeated.statements[0]?.params).toEqual(["biz-1"]);
    expect(normalizeSql(repeated.statements[0]?.sql)).toContain("IN (?)");
  });

  it("caps the lookup at the declared limit", async () => {
    const fake = fakeTargets({});
    const ids = Array.from(
      { length: SUPPORT_LINK_TARGET_LOOKUP_LIMIT + 5 },
      (_, index) => `biz-${index}`,
    );

    const targets = await new D1SupportBusinessLinkTargets(fake.db).load(ids);

    expect(targets.size).toBe(SUPPORT_LINK_TARGET_LOOKUP_LIMIT);
    expect(fake.statements[0]?.params).toHaveLength(SUPPORT_LINK_TARGET_LOOKUP_LIMIT);
  });

  it("ignores rows for businesses that were not requested", async () => {
    const fake = fakeTargets({
      products: [{ business_id: "biz-unrelated" }],
      flyers: [{ id: "flyer-x", business_id: "biz-unrelated" }],
    });

    const targets = await new D1SupportBusinessLinkTargets(fake.db).load(["biz-1"]);

    expect(targets.get("biz-1")).toEqual({ hasCatalog: false, flyerId: null });
    expect(targets.has("biz-unrelated")).toBe(false);
  });
});
