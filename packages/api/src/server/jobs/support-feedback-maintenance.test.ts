import { runSupportFeedbackMaintenance } from "@aqui-suena/api/server/jobs/support-feedback-maintenance";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { afterEach, describe, expect, it, vi } from "vitest";

const originalError = console.error;

afterEach(() => {
  console.error = originalError;
  vi.restoreAllMocks();
});

describe("runSupportFeedbackMaintenance", () => {
  it("purges expired feedback without aggregating while the flag is off", async () => {
    const fake = new FakeD1Database(() => ({ all: [], run: { success: true, changes: 1 } }));

    await expect(
      runSupportFeedbackMaintenance({ aqui_suena_db: fake.db } as unknown as WorkerEnv),
    ).resolves.toBeUndefined();

    const statements = fake.statements.map((entry) => normalizeSql(entry.sql));

    expect(statements).toContain("DELETE FROM support_feedback_events WHERE expires_at <= ?");
    expect(statements).toContain("DELETE FROM support_suggestion_offers WHERE expires_at <= ?");
    expect(statements).toContain("DELETE FROM support_learned_variants WHERE expires_at <= ?");
    expect(statements.some((sql) => sql.includes("GROUP BY variant, canonical"))).toBe(false);
  });

  it("aggregates feedback when the flag is enabled", async () => {
    const fake = new FakeD1Database(() => ({ all: [], run: { success: true, changes: 0 } }));

    await expect(
      runSupportFeedbackMaintenance({
        aqui_suena_db: fake.db,
        SUPPORT_LEARNED_VARIANTS_ENABLED: "true",
      } as unknown as WorkerEnv),
    ).resolves.toBeUndefined();

    const statements = fake.statements.map((entry) => normalizeSql(entry.sql));

    expect(statements.some((sql) => sql.includes("GROUP BY variant, canonical"))).toBe(true);
    expect(statements).toContain("DELETE FROM support_feedback_events WHERE expires_at <= ?");
  });

  it("logs and resolves when the database fails", async () => {
    const error = vi.fn();

    console.error = error;

    await expect(
      runSupportFeedbackMaintenance({
        aqui_suena_db: {
          prepare() {
            throw new Error("d1 down");
          },
        } as unknown as D1Database,
      } as unknown as WorkerEnv),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("support-feedback:"),
      expect.any(Error),
    );
  });
});
