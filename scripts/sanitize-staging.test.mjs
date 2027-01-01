import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BACKUP_TABLES,
  deleteObjectArgs,
  exportArgs,
  idsSql,
  mediaQuerySql,
  parseBookmark,
  parseD1Rows,
  quoteSql,
  reportsQuerySql,
  runSanitization,
  sanitizeSql,
  summarizePlan,
} from "./sanitize-staging.mjs";

describe("sql helpers", () => {
  it("quotes SQL literals and escapes single quotes", () => {
    assert.equal(quoteSql("biz-1"), "'biz-1'");
    assert.equal(quoteSql("O'Brien"), "'O''Brien'");
  });

  it("builds id lists", () => {
    assert.equal(idsSql(["a", "b"]), "'a', 'b'");
    assert.equal(idsSql([]), "");
  });

  it("builds the media and report lookups for the validation businesses", () => {
    assert.equal(
      mediaQuerySql(["biz-1", "biz-2"]),
      "SELECT id, r2_key FROM media WHERE business_id IN ('biz-1', 'biz-2') ORDER BY id",
    );
    assert.equal(
      reportsQuerySql(["biz-1"]),
      "SELECT id, target_id, status FROM content_reports WHERE business_id IN ('biz-1') OR target_id IN ('biz-1') ORDER BY id",
    );
  });

  it("builds the cleanup script", () => {
    const sql = sanitizeSql({
      reportIds: ["rep-1"],
      mediaIds: ["med-1", "med-2"],
      businessIds: ["biz-1"],
    });

    assert.equal(
      sql,
      [
        "DELETE FROM content_reports WHERE id IN ('rep-1');",
        "DELETE FROM media WHERE id IN ('med-1', 'med-2');",
        "DELETE FROM businesses WHERE id IN ('biz-1');",
        "DELETE FROM ai_usage;",
        "DELETE FROM assistant_stats;",
        "",
      ].join("\n"),
    );
  });

  it("summarizes the planned cleanup", () => {
    assert.equal(
      summarizePlan({ businesses: [1, 2], media: [1], reports: [] }),
      "Planned D1 cleanup: 2 businesses, 1 media rows, 0 reports, all ai_usage and assistant_stats rows.",
    );
  });
});

describe("parsing helpers", () => {
  it("reads the first result set of a D1 JSON response", () => {
    assert.deepEqual(parseD1Rows(JSON.stringify([{ results: [{ id: "biz-1" }], success: true }])), [
      { id: "biz-1" },
    ]);
    assert.deepEqual(parseD1Rows(JSON.stringify({ results: [{ id: "biz-1" }] })), [
      { id: "biz-1" },
    ]);
    assert.deepEqual(parseD1Rows(JSON.stringify([{ success: true }])), []);
  });

  it("reads the current time-travel bookmark", () => {
    assert.equal(parseBookmark("... current bookmark is '0000e4a1-1234' ..."), "0000e4a1-1234");
    assert.equal(parseBookmark("nothing here"), null);
    assert.equal(parseBookmark(undefined), null);
  });
});

describe("wrangler arguments", () => {
  it("exports only the declared tables", () => {
    const args = exportArgs({ database: "db", file: "/tmp/backup.sql" });

    assert.deepEqual(args.slice(0, 8), [
      "d1",
      "export",
      "db",
      "--remote",
      "--env",
      "staging",
      "--output",
      "/tmp/backup.sql",
    ]);
    assert.equal(args[8], "--skip-confirmation");

    const tables = args.flatMap((arg, index) =>
      arg === "--table" && args[index + 1] !== undefined ? [args[index + 1]] : [],
    );

    assert.deepEqual(tables, BACKUP_TABLES);
  });

  it("deletes a single R2 object without confirmation", () => {
    assert.deepEqual(deleteObjectArgs("bucket", "flyers/biz-1.jpg"), [
      "r2",
      "object",
      "delete",
      "bucket/flyers/biz-1.jpg",
      "--remote",
      "-y",
    ]);
  });
});

function harness({ execute = false, businesses = [], media = [], reports = [] } = {}) {
  const calls = [];
  const files = new Map();
  const logs = [];
  const warns = [];
  const tables = [];

  const wrangler = (args, options = {}) => {
    calls.push({ args, capture: options.capture === true });

    if (args[0] === "d1" && args[1] === "execute") {
      const command = args.includes("--command") ? args[args.indexOf("--command") + 1] : "";

      if (command.includes("FROM businesses WHERE account_id")) {
        const rows = command.includes("ORDER BY") ? businesses : [];
        return { status: 0, stdout: JSON.stringify([{ results: rows }]) };
      }

      if (command.includes("FROM media WHERE business_id IN")) {
        return { status: 0, stdout: JSON.stringify([{ results: media }]) };
      }

      if (command.includes("FROM content_reports")) {
        return { status: 0, stdout: JSON.stringify([{ results: reports }]) };
      }

      return { status: 0, stdout: JSON.stringify([{ results: [] }]) };
    }

    if (args[0] === "d1" && args[1] === "time-travel") {
      return { status: 0, stdout: "current bookmark is 'bookmark-1'", stderr: "" };
    }

    if (args[0] === "d1" && args[1] === "export") {
      return { status: 0, stdout: "" };
    }

    return { status: 0, stdout: "" };
  };

  const options = {
    execute,
    database: "aqui-suena-d1-staging",
    bucket: "aqui-suena-r2-staging",
    apiBase: "https://api.example.com",
    backupDir: "/tmp/backup",
    timestamp: "2026-12-31T00-00-00-000Z",
    wrangler,
    exists: (path) => files.has(path),
    write: (path, contents) => files.set(path, contents),
    mkdir: () => {},
    fetchHead: async () => ({ status: 200 }),
    log: (...args) => logs.push(args.join(" ")),
    warn: (...args) => warns.push(args.join(" ")),
    table: (...args) => tables.push(args),
  };

  return { options, calls, files, logs, warns, tables };
}

describe("runSanitization", () => {
  it("stops without touching anything when there are no validation businesses", async () => {
    const { options, calls, logs } = harness();

    const result = await runSanitization(options);

    assert.deepEqual(result, { status: "nothing-to-sanitize" });
    assert.equal(calls.length, 1);
    assert.deepEqual(logs, ["No validation businesses found; nothing to sanitize."]);
  });

  it("prints the plan and stops in dry-run mode", async () => {
    const { options, calls, logs, tables } = harness({
      businesses: [{ id: "biz-1", name: "Casa Validación", account_id: "dev-biz-01" }],
      media: [{ id: "med-1", r2_key: "media/biz-1.jpg" }],
      reports: [{ id: "rep-1", target_id: "biz-1", status: "open" }],
    });

    const result = await runSanitization(options);

    assert.deepEqual(result, { status: "dry-run" });
    assert.equal(tables.length, 5);
    assert.ok(
      logs.some((line) =>
        line.startsWith("Planned D1 cleanup: 1 businesses, 1 media rows, 1 reports, all ai_usage"),
      ),
    );
    assert.ok(logs.some((line) => line.includes("Dry run only. Re-run with --yes to execute.")));
    assert.ok(calls.every((call) => call.capture));
  });

  it("backs up, deletes R2 objects and runs the cleanup script", async () => {
    const { options, calls, files, logs } = harness({
      execute: true,
      businesses: [{ id: "biz-1", name: "Casa Validación", account_id: "dev-biz-01" }],
      media: [{ id: "med-1", r2_key: "media/biz-1.jpg" }],
      reports: [{ id: "rep-1", target_id: "biz-1", status: "open" }],
    });

    const result = await runSanitization(options);

    assert.equal(result.status, "done");
    assert.equal(result.backupFile, "/tmp/backup/aqui-suena-staging-2026-12-31T00-00-00-000Z.sql");
    assert.equal(result.r2Failures.length, 0);

    const r2Delete = calls.find((call) => call.args[1] === "object");

    assert.deepEqual(r2Delete?.args, [
      "r2",
      "object",
      "delete",
      "aqui-suena-r2-staging/media/biz-1.jpg",
      "--remote",
      "-y",
    ]);

    const cleanupCall = calls.find(
      (call) => call.args.includes("--file") && call.args.includes("--yes"),
    );

    assert.ok(cleanupCall);
    assert.ok(
      files
        .get("/tmp/backup/aqui-suena-staging-sanitize-2026-12-31T00-00-00-000Z.sql")
        .includes("DELETE FROM businesses WHERE id IN ('biz-1');"),
    );
    assert.ok(logs.some((line) => line.includes("Rollback bookmark: bookmark-1")));
    assert.ok(logs.includes("Staging sanitization finished."));
  });

  it("aborts before destroying anything without a rollback bookmark", async () => {
    const { options } = harness({
      execute: true,
      businesses: [{ id: "biz-1", name: "Casa Validación", account_id: "dev-biz-01" }],
    });

    options.wrangler = (args) => {
      if (args[1] === "execute" && args.includes("--command")) {
        return { status: 0, stdout: JSON.stringify([{ results: [{ id: "biz-1" }] }]) };
      }

      if (args[1] === "time-travel") {
        return { status: 0, stdout: "no bookmark here", stderr: "" };
      }

      return { status: 0, stdout: "" };
    };

    await assert.rejects(
      runSanitization(options),
      /Could not capture a D1 time-travel bookmark; aborting before any destructive step\./u,
    );
  });

  it("warns when the table export fails and reports broken flyers", async () => {
    const { options, warns, logs } = harness({
      execute: true,
      businesses: [{ id: "biz-1", name: "Casa Validación", account_id: "dev-biz-01" }],
    });

    options.wrangler = (
      (original) =>
      (args, callOptions = {}) => {
        if (args[1] === "export") {
          return { status: 1, stdout: "" };
        }

        if (args[1] === "execute" && args.includes("--command")) {
          const command = args[args.indexOf("--command") + 1] ?? "";

          if (command.includes("FROM flyers")) {
            return {
              status: 0,
              stdout: JSON.stringify([{ results: [{ r2_key: "media/flyer.jpg" }] }]),
            };
          }

          if (command.includes("FROM businesses WHERE account_id")) {
            return { status: 0, stdout: JSON.stringify([{ results: [{ id: "biz-1" }] }]) };
          }

          return { status: 0, stdout: JSON.stringify([{ results: [] }]) };
        }

        return original(args, callOptions);
      }
    )(options.wrangler);

    options.fetchHead = async () => null;

    const result = await runSanitization(options);

    assert.ok(
      warns.includes(
        "Selected-table export failed; the time-travel bookmark is the rollback point.",
      ),
    );
    assert.deepEqual(result.brokenFlyers, [{ key: "media/flyer.jpg", status: "network" }]);
    assert.ok(logs.some((line) => line.startsWith("Base flyers checked: 1; broken: 1")));
  });
});
