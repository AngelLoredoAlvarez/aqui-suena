import { DatabaseSync } from "node:sqlite";
import { BackfillSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/backfill-support-catalog";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { D1SupportCatalogSource } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-source";
import type { WorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import { handleAdminRequest } from "@aqui-suena/api/server/http/admin-routes";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { describe, expect, it } from "vitest";

const VECTOR = Array.from({ length: 768 }, () => 0.5);

class FakeEmbedding implements MediaEmbeddingModel {
  readonly model = "@cf/google/embeddinggemma-2";
  readonly calls: MediaDocumentEmbeddingInput[] = [];

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    this.calls.push(input);

    return VECTOR;
  }

  async embedQuery(): Promise<number[]> {
    return VECTOR;
  }

  async embedImage(_image: MediaEmbeddingImage): Promise<number[]> {
    return VECTOR;
  }
}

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

  const db = createNodeSqliteD1(database);
  const embedding = new FakeEmbedding();

  const catalogBackfill = new BackfillSupportCatalog({
    source: new D1SupportCatalogSource(db),
    index: new D1SupportCatalogEmbeddings(db),
    embedding,
  });

  const env = {
    ADMIN_TOKEN: "secret",
    aqui_suena_db: db,
  } as unknown as WorkerEnv;

  return { database, env, embedding, catalogBackfill };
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

describe("handleAdminRequest support catalog backfill", () => {
  it("returns 404 without a matching admin token", async () => {
    const { env, catalogBackfill } = fixture();

    const response = await handleAdminRequest(
      new Request("https://worker.test/admin/backfill-support-catalog", { method: "POST" }),
      env,
      { catalogBackfill } as unknown as WorkerCore,
    );

    expect(response?.status).toBe(404);
  });

  it("rejects non-POST requests", async () => {
    const { env, catalogBackfill } = fixture();

    const response = await handleAdminRequest(request("/admin/backfill-support-catalog"), env, {
      catalogBackfill,
    } as unknown as WorkerCore);

    expect(response?.status).toBe(405);
  });

  it("returns 503 when the catalog backfill is not configured", async () => {
    const { env } = fixture();

    const response = await handleAdminRequest(
      request("/admin/backfill-support-catalog", { method: "POST" }),
      env,
      {} as WorkerCore,
    );

    expect(response?.status).toBe(503);
  });

  it("embeds the catalog and returns the counts", async () => {
    const { database, env, catalogBackfill } = fixture();

    const response = await handleAdminRequest(
      request("/admin/backfill-support-catalog", { method: "POST" }),
      env,
      { catalogBackfill } as unknown as WorkerCore,
    );

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({
      businesses: 2,
      entries: 4,
      embedded: 4,
      unchanged: 0,
      failed: 0,
      removed: 0,
      budgetExhausted: false,
      nextCursor: null,
    });

    const rows = database
      .prepare("SELECT kind, target_id FROM support_catalog_embeddings ORDER BY kind, target_id")
      .all();

    expect(rows).toEqual([
      { kind: "business", target_id: "biz-sushi" },
      { kind: "business", target_id: "biz-tacos" },
      { kind: "product", target_id: "prod-sushi" },
      { kind: "product", target_id: "prod-tacos" },
    ]);
  });

  it("pages with limit and cursor and rejects invalid limits", async () => {
    const { env, catalogBackfill } = fixture();

    const firstResponse = await handleAdminRequest(
      request("/admin/backfill-support-catalog?limit=1", { method: "POST" }),
      env,
      { catalogBackfill } as unknown as WorkerCore,
    );

    const first = (await firstResponse?.json()) as {
      businesses: number;
      nextCursor: string | null;
    };

    expect(firstResponse?.status).toBe(200);
    expect(first.businesses).toBe(1);
    expect(first.nextCursor).toBe("biz-sushi");

    const secondResponse = await handleAdminRequest(
      request(`/admin/backfill-support-catalog?limit=1&cursor=${first.nextCursor}`, {
        method: "POST",
      }),
      env,
      { catalogBackfill } as unknown as WorkerCore,
    );

    const second = (await secondResponse?.json()) as {
      businesses: number;
      nextCursor: string | null;
    };

    expect(secondResponse?.status).toBe(200);
    expect(second.businesses).toBe(1);
    expect(second.nextCursor).toBeNull();

    for (const limit of ["0", "26", "nope"]) {
      const invalid = await handleAdminRequest(
        request(`/admin/backfill-support-catalog?limit=${limit}`, { method: "POST" }),
        env,
        { catalogBackfill } as unknown as WorkerCore,
      );

      expect(invalid?.status).toBe(400);
    }
  });
});
