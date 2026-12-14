import { DatabaseSync } from "node:sqlite";
import type { WorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import { handleAdminRequest } from "@aqui-suena/api/server/http/admin-routes";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { describe, expect, it } from "vitest";

function fixture() {
  const database = new DatabaseSync(":memory:");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1700000000, 1700000000);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES
      ('biz-sushi', 'acc-1', 'Sushi Go', 'food', 'America/Mexico_City', 1700000000, 1700000000),
      ('biz-tacos', 'acc-1', 'Tacos Go', 'food', 'America/Mexico_City', 1700000000, 1700000000);
    INSERT INTO products (id, business_id, name, description, price, created_at)
    VALUES
      ('prod-sushi', 'biz-sushi', 'Sushi de salmón', 'Fresco', 12000, 1700000000),
      ('prod-tacos', 'biz-tacos', 'Tacos de bistec', 'Con salsa', 9000, 1700000000);
  `);

  const env = {
    ADMIN_TOKEN: "secret",
    aqui_suena_db: createNodeSqliteD1(database),
  } as unknown as WorkerEnv;

  return { database, env };
}

function request(path: string, init: RequestInit = {}): Request {
  return new Request(`https://worker.test${path}`, {
    ...init,
    headers: {
      authorization: "Bearer secret",
      ...init.headers,
    },
  });
}

describe("handleAdminRequest support vocabulary backfill", () => {
  it("returns 404 without a matching admin token", async () => {
    const { env } = fixture();

    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/backfill-support-vocabulary", { method: "POST" }),
      env,
      {} as WorkerCore,
    );

    expect(response?.status).toBe(404);
  });

  it("rejects non-POST requests", async () => {
    const { env } = fixture();

    const response = await handleAdminRequest(
      request("/admin/backfill-support-vocabulary"),
      env,
      {} as WorkerCore,
    );

    expect(response?.status).toBe(405);
  });

  it("rebuilds the index and returns the counts", async () => {
    const { database, env } = fixture();

    const response = await handleAdminRequest(
      request("/admin/backfill-support-vocabulary", { method: "POST" }),
      env,
      {} as WorkerCore,
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({
      businesses: 2,
      terms: expect.any(Number),
      nextCursor: null,
    });

    const terms = database
      .prepare("SELECT term FROM support_vocabulary_terms WHERE business_id = 'biz-sushi'")
      .all()
      .map((row) => row.term);

    expect(terms).toContain("sushi");
    expect(terms).toContain("fresco");
  });

  it("pages with limit and cursor and rejects invalid limits", async () => {
    const { env } = fixture();

    const firstResponse = await handleAdminRequest(
      request("/admin/backfill-support-vocabulary?limit=1", { method: "POST" }),
      env,
      {} as WorkerCore,
    );

    const first = (await firstResponse?.json()) as {
      businesses: number;
      terms: number;
      nextCursor: string | null;
    };

    expect(firstResponse?.status).toBe(200);
    expect(first.businesses).toBe(1);
    expect(first.nextCursor).not.toBeNull();

    const secondResponse = await handleAdminRequest(
      request(`/admin/backfill-support-vocabulary?limit=1&cursor=${first.nextCursor}`, {
        method: "POST",
      }),
      env,
      {} as WorkerCore,
    );

    const second = (await secondResponse?.json()) as {
      businesses: number;
      nextCursor: string | null;
    };

    expect(secondResponse?.status).toBe(200);
    expect(second.businesses).toBe(1);
    expect(second.nextCursor).toBeNull();

    for (const limit of ["0", "51", "abc"]) {
      const invalid = await handleAdminRequest(
        request(`/admin/backfill-support-vocabulary?limit=${limit}`, { method: "POST" }),
        env,
        {} as WorkerCore,
      );

      expect(invalid?.status).toBe(400);
    }
  });
});
