import { D1HourRepository } from "@aqui-suena/api/infrastructure/directory/d1-hour-repository";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const sampleRow = {
  id: "hr-1",
  business_id: "biz-1",
  day: 1,
  open_minute: 540,
  close_minute: 1080,
};

describe("D1HourRepository", () => {
  it("maps D1 rows into hours", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1HourRepository(fake.db);

    const hours = await repository.listByBusiness("biz-1");

    expect(hours).toHaveLength(1);
    expect(hours[0]?.id).toBe("hr-1");
    expect(hours[0]?.businessId).toBe("biz-1");
    expect(hours[0]?.day).toBe(1);
    expect(hours[0]?.openMinute).toBe(540);
    expect(hours[0]?.closeMinute).toBe(1080);
  });

  it("returns null when getById finds nothing", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.getById("nonexistent")).toBeNull();
  });

  it("lists only hours belonging to the given business", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1HourRepository(fake.db);

    const hours = await repository.listByBusiness("biz-1");

    expect(hours).toHaveLength(1);
    expect(hours[0]?.businessId).toBe("biz-1");
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(/WHERE business_id = \? ORDER BY day/);
  });

  it("lists hours for several businesses in one query", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1HourRepository(fake.db);

    const hours = await repository.listByBusinesses(["biz-1", "biz-2"]);

    expect(hours).toHaveLength(1);
    expect(fake.statements).toHaveLength(1);
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(
      /WHERE business_id IN \(\?, \?\) ORDER BY business_id, day/,
    );
    expect(fake.statements[0]?.params).toEqual(["biz-1", "biz-2"]);
  });

  it("chunks business ids to stay within D1 bound-parameter limits", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repository = new D1HourRepository(fake.db);
    const businessIds = Array.from({ length: 101 }, (_, index) => `biz-${index}`);

    await repository.listByBusinesses(businessIds);

    expect(fake.statements).toHaveLength(2);
    expect(fake.statements[0]?.params).toHaveLength(100);
    expect(fake.statements[1]?.params).toHaveLength(1);
  });

  it("returns no hours without querying when the business list is empty", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.listByBusinesses([])).toEqual([]);
    expect(fake.statements).toHaveLength(0);
  });

  it("creates an hour and returns it with generated id", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repository = new D1HourRepository(fake.db);

    const hour = await repository.create({
      businessId: "biz-1",
      day: 1,
      openMinute: 540,
      closeMinute: 1080,
    });

    expect(hour).not.toBeNull();
    expect(hour.id).toBeTruthy();
    expect(hour.businessId).toBe("biz-1");
    expect(hour.day).toBe(1);
    expect(hour.openMinute).toBe(540);
    expect(hour.closeMinute).toBe(1080);
  });

  it("updates only the provided fields and preserves the rest", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("WHERE id = ?")) return { first: sampleRow };

      return { run: { success: true } };
    });
    const repository = new D1HourRepository(fake.db);

    const updated = await repository.update("hr-1", { openMinute: 600, closeMinute: 1140 });

    expect(updated).not.toBeNull();
    expect(updated?.openMinute).toBe(600);
    expect(updated?.closeMinute).toBe(1140);
    expect(updated?.day).toBe(1);
    expect(updated?.businessId).toBe("biz-1");
  });

  it("returns null when updating a non-existent hour", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.update("nonexistent", { day: 2 })).toBeNull();
  });

  it("deletes an existing hour and returns true", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.delete("hr-1")).toBe(true);
  });

  it("returns false when deleting a non-existent hour", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 0 } }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.delete("nonexistent")).toBe(false);
  });

  it("splits business ids past the D1 bound parameter limit", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repository = new D1HourRepository(fake.db);
    const ids = Array.from({ length: 101 }, (_, index) => `biz-${index}`);

    await repository.listByBusinesses(ids);

    expect(fake.statements).toHaveLength(2);
    expect(fake.statements[0]?.params).toHaveLength(100);
    expect(fake.statements[1]?.params).toEqual(["biz-100"]);
  });

  it("skips the query when there are no business ids", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repository = new D1HourRepository(fake.db);

    expect(await repository.listByBusinesses([])).toEqual([]);
    expect(fake.statements).toHaveLength(0);
  });
});
