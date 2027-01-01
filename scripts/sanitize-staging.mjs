import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(import.meta.dirname, "..");
const API_DIR = resolve(REPO, "packages/api");
export const DATABASE = "aqui-suena-d1-staging";
export const BUCKET = "aqui-suena-r2-staging";
export const API_BASE = "https://aqui-suena-api-staging.17labs.workers.dev";
export const BACKUP_DIR = "/tmp/opencode";
export const BACKUP_TABLES = [
  "accounts",
  "businesses",
  "services",
  "work_entries",
  "products",
  "hours",
  "media",
  "photos",
  "flyers",
  "media_insights",
  "content_reports",
  "ai_usage",
  "assistant_stats",
  "plans",
];

export const VALIDATION_BUSINESS_SQL =
  "SELECT id, name, account_id FROM businesses WHERE account_id = 'dev-biz-01' AND name LIKE '%Validación%' ORDER BY created_at";
export const REMAINING_BUSINESS_SQL =
  "SELECT id, name FROM businesses WHERE account_id = 'dev-biz-01' AND name LIKE '%Validación%'";
export const COUNTS_SQL =
  "SELECT 'businesses' AS table_name, COUNT(*) AS rows FROM businesses UNION ALL SELECT 'flyers', COUNT(*) FROM flyers UNION ALL SELECT 'media', COUNT(*) FROM media UNION ALL SELECT 'photos', COUNT(*) FROM photos";
export const PRODUCT_COUNTS_SQL =
  "SELECT 'products' AS table_name, COUNT(*) AS rows FROM products UNION ALL SELECT 'plans', COUNT(*) FROM plans";
export const METRICS_SQL =
  "SELECT 'ai_usage' AS table_name, COUNT(*) AS rows FROM ai_usage UNION ALL SELECT 'assistant_stats', COUNT(*) FROM assistant_stats UNION ALL SELECT 'content_reports', COUNT(*) FROM content_reports";
export const METRICS_AFTER_SQL =
  "SELECT 'content_reports' AS table_name, COUNT(*) AS rows FROM content_reports UNION ALL SELECT 'ai_usage', COUNT(*) FROM ai_usage UNION ALL SELECT 'assistant_stats', COUNT(*) FROM assistant_stats";
export const FLYER_KEYS_SQL =
  "SELECT m.r2_key FROM flyers f JOIN media m ON m.id = f.media_id ORDER BY m.r2_key";

export function quoteSql(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function idsSql(ids) {
  return ids.map(quoteSql).join(", ");
}

export function mediaQuerySql(testIds) {
  return `SELECT id, r2_key FROM media WHERE business_id IN (${idsSql(testIds)}) ORDER BY id`;
}

export function reportsQuerySql(testIds) {
  return `SELECT id, target_id, status FROM content_reports WHERE business_id IN (${idsSql(testIds)}) OR target_id IN (${idsSql(testIds)}) ORDER BY id`;
}

export function sanitizeSql({ reportIds, mediaIds, businessIds }) {
  return [
    `DELETE FROM content_reports WHERE id IN (${idsSql(reportIds)});`,
    `DELETE FROM media WHERE id IN (${idsSql(mediaIds)});`,
    `DELETE FROM businesses WHERE id IN (${idsSql(businessIds)});`,
    "DELETE FROM ai_usage;",
    "DELETE FROM assistant_stats;",
    "",
  ].join("\n");
}

export function parseD1Rows(stdout) {
  const parsed = JSON.parse(stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;

  return first?.results ?? [];
}

export function parseBookmark(output) {
  const match = /current bookmark is '([^']+)'/.exec(output ?? "");

  return match === null ? null : match[1];
}

export function exportArgs({ database = DATABASE, file, tables = BACKUP_TABLES }) {
  return [
    "d1",
    "export",
    database,
    "--remote",
    "--env",
    "staging",
    "--output",
    file,
    "--skip-confirmation",
    ...tables.flatMap((table) => ["--table", table]),
  ];
}

export function deleteObjectArgs(bucket, key) {
  return ["r2", "object", "delete", `${bucket}/${key}`, "--remote", "-y"];
}

export function summarizePlan({ businesses, media, reports }) {
  return (
    `Planned D1 cleanup: ${businesses.length} businesses, ${media.length} media rows, ` +
    `${reports.length} reports, all ai_usage and assistant_stats rows.`
  );
}

function defaultWrangler(args, { capture = false } = {}) {
  return spawnSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: API_DIR,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });
}

export async function runSanitization({
  execute = false,
  database = DATABASE,
  bucket = BUCKET,
  apiBase = API_BASE,
  backupDir = BACKUP_DIR,
  timestamp = new Date().toISOString().replace(/[:.]/g, "-"),
  wrangler = defaultWrangler,
  exists = existsSync,
  write = writeFileSync,
  mkdir = mkdirSync,
  fetchHead = (url) => fetch(url, { method: "HEAD" }).catch(() => null),
  log = (...args) => console.log(...args),
  warn = (...args) => console.warn(...args),
  table = (...args) => console.table(...args),
} = {}) {
  const query = (sql) => {
    const result = wrangler(
      ["d1", "execute", database, "--remote", "--env", "staging", "--command", sql, "--json"],
      { capture: true },
    );

    if (result.status !== 0) {
      throw new Error(`D1 query failed with exit ${result.status}`);
    }

    return parseD1Rows(result.stdout);
  };

  const testBusinesses = query(VALIDATION_BUSINESS_SQL);
  const testIds = testBusinesses.map((row) => row.id);

  if (testIds.length === 0) {
    log("No validation businesses found; nothing to sanitize.");

    return { status: "nothing-to-sanitize" };
  }

  const testMedia = query(mediaQuerySql(testIds));
  const testReports = query(reportsQuerySql(testIds));
  const counts = [...query(COUNTS_SQL), ...query(PRODUCT_COUNTS_SQL)];
  const metrics = query(METRICS_SQL);

  log("\n=== Staging sanitization plan ===");
  table(testBusinesses);
  log("Test media and R2 objects:");
  table(testMedia);
  log("Test reports:");
  table(testReports);
  log("Current counts:");
  table(counts);
  table(metrics);
  log(summarizePlan({ businesses: testBusinesses, media: testMedia, reports: testReports }));
  log("Plans stay untouched; base demo flyers stay untouched.");

  if (!execute) {
    log("\nDry run only. Re-run with --yes to execute.");

    return { status: "dry-run" };
  }

  mkdir(backupDir, { recursive: true });

  const bookmark = wrangler(["d1", "time-travel", "info", database, "--env", "staging"], {
    capture: true,
  });
  const bookmarkId = parseBookmark(`${bookmark.stdout ?? ""}${bookmark.stderr ?? ""}`);

  if (bookmark.status !== 0 || bookmarkId === null) {
    throw new Error(
      "Could not capture a D1 time-travel bookmark; aborting before any destructive step.",
    );
  }

  log(`\nRollback bookmark: ${bookmarkId}`);
  log(
    `Restore with: pnpm exec wrangler d1 time-travel restore ${database} --bookmark=${bookmarkId} --env staging`,
  );

  const backupFile = resolve(backupDir, `aqui-suena-staging-${timestamp}.sql`);
  log(`Exporting selected tables to ${backupFile}`);

  const backup = wrangler(exportArgs({ database, file: backupFile, tables: BACKUP_TABLES }), {
    capture: false,
  });

  if (backup.status !== 0 || !exists(backupFile)) {
    warn("Selected-table export failed; the time-travel bookmark is the rollback point.");
  } else {
    log(`Backup written to ${backupFile}`);
  }

  const r2Failures = [];

  for (const media of testMedia) {
    const result = wrangler(deleteObjectArgs(bucket, media.r2_key), { capture: true });

    if (result.status !== 0) {
      r2Failures.push(media.r2_key);
    }
  }

  const sqlFile = resolve(backupDir, `aqui-suena-staging-sanitize-${timestamp}.sql`);
  const sql = sanitizeSql({
    reportIds: testReports.map((row) => row.id),
    mediaIds: testMedia.map((row) => row.id),
    businessIds: testIds,
  });

  write(sqlFile, sql);
  log(`Executing ${sqlFile}`);

  const cleanup = wrangler(
    ["d1", "execute", database, "--remote", "--env", "staging", "--file", sqlFile, "--yes"],
    { capture: false },
  );

  if (cleanup.status !== 0) {
    throw new Error(`D1 cleanup failed; restore from ${backupFile}`);
  }

  const after = [...query(COUNTS_SQL), ...query(PRODUCT_COUNTS_SQL)];
  const metricsAfter = query(METRICS_AFTER_SQL);
  const remaining = query(REMAINING_BUSINESS_SQL);

  log("\nAfter cleanup:");
  table(after);
  table(metricsAfter);
  log(`Remaining validation businesses: ${remaining.length}`);

  const flyers = query(FLYER_KEYS_SQL);
  const brokenFlyers = [];

  for (const flyer of flyers) {
    const response = await fetchHead(`${apiBase}/images/${flyer.r2_key}`);

    if (response === null || response.status !== 200) {
      brokenFlyers.push({ key: flyer.r2_key, status: response?.status ?? "network" });
    }
  }

  log(`Base flyers checked: ${flyers.length}; broken: ${brokenFlyers.length}`);

  if (brokenFlyers.length > 0) {
    table(brokenFlyers);
  }

  if (r2Failures.length > 0) {
    log("R2 deletes that failed (check manually):");
    table(r2Failures);
  }

  log(`Backup: ${backupFile}`);
  log("Staging sanitization finished.");

  return { status: "done", backupFile, bookmarkId, r2Failures, brokenFlyers };
}

function isInvokedDirectly() {
  return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  await runSanitization({ execute: process.argv.includes("--yes") });
}
