import { runSupportConversationCleanup } from "@aqui-suena/api/server/jobs/support-conversation-cleanup";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalError = console.error;

afterEach(() => {
  console.error = originalError;
  vi.restoreAllMocks();
});

describe("runSupportConversationCleanup", () => {
  it("deletes every expired conversation", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 2 } }));

    await expect(
      runSupportConversationCleanup({
        aqui_suena_db: fake.db,
      } as unknown as WorkerEnv),
    ).resolves.toBeUndefined();

    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "DELETE FROM support_conversations WHERE expires_at <= ?",
    );
  });

  it("logs and resolves when the cleanup fails", async () => {
    const error = vi.fn();

    console.error = error;

    await expect(
      runSupportConversationCleanup({
        aqui_suena_db: {
          prepare() {
            throw new Error("d1 down");
          },
        } as unknown as D1Database,
      } as unknown as WorkerEnv),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith("worker: support conversation cleanup failed: d1 down");
  });
});
