import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const REPO = resolve(import.meta.dirname, "..");
const API_DIR = resolve(REPO, "packages/api");
const DB = "aqui-suena-db-staging";
const BUCKET = "aqui-suena-media-staging";
const API_BASE = "https://aqui-suena-api-staging.angel-loredo-alvarez.workers.dev";
const execute = process.argv.includes("--yes");
const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = "/tmp/opencode";

function wrangler(args, { capture = false } = {}) {
  const result = spawnSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: API_DIR,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });

  return result;
}

function query(sql) {
  const result = wrangler(
    ["d1", "execute", DB, "--remote", "--env", "staging", "--command", sql, "--json"],
    { capture: true },
  );

  if (result.status !== 0) {
    throw new Error(`D1 query failed with exit ${result.status}`);
  }

  const parsed = JSON.parse(result.stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;

  return first?.results ?? [];
}

function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function idsSql(ids) {
  return ids.map(quote).join(", ");
}

const testBusinesses = query(
  "SELECT id, name, account_id FROM businesses WHERE account_id = 'dev-biz-01' AND name LIKE '%Validación%' ORDER BY created_at",
);
const testIds = testBusinesses.map((row) => row.id);

if (testIds.length === 0) {
  console.log("No validation businesses found; nothing to sanitize.");
  process.exit(0);
}

const testMedia = query(
  `SELECT id, r2_key FROM media WHERE business_id IN (${idsSql(testIds)}) ORDER BY id`,
);
const testReports = query(
  `SELECT id, target_id, status FROM content_reports WHERE business_id IN (${idsSql(testIds)}) OR target_id IN (${idsSql(testIds)}) ORDER BY id`,
);
const counts = [
  ...query(
    "SELECT 'businesses' AS table_name, COUNT(*) AS rows FROM businesses UNION ALL SELECT 'flyers', COUNT(*) FROM flyers UNION ALL SELECT 'media', COUNT(*) FROM media UNION ALL SELECT 'photos', COUNT(*) FROM photos",
  ),
  ...query(
    "SELECT 'products' AS table_name, COUNT(*) AS rows FROM products UNION ALL SELECT 'plans', COUNT(*) FROM plans",
  ),
];
const metrics = query(
  "SELECT 'ai_usage' AS table_name, COUNT(*) AS rows FROM ai_usage UNION ALL SELECT 'assistant_stats', COUNT(*) FROM assistant_stats UNION ALL SELECT 'content_reports', COUNT(*) FROM content_reports",
);

console.log("\n=== Staging sanitization plan ===");
console.table(testBusinesses);
console.log("Test media and R2 objects:");
console.table(testMedia);
console.log("Test reports:");
console.table(testReports);
console.log("Current counts:");
console.table(counts);
console.table(metrics);
console.log(
  `Planned D1 cleanup: ${testBusinesses.length} businesses, ${testMedia.length} media rows, ${testReports.length} reports, all ai_usage and assistant_stats rows.`,
);
console.log("Plans stay untouched; base demo flyers stay untouched.");

if (!execute) {
  console.log("\nDry run only. Re-run with --yes to execute.");
  process.exit(0);
}

mkdirSync(backupDir, { recursive: true });

const bookmark = wrangler(["d1", "time-travel", "info", DB, "--env", "staging"], {
  capture: true,
});
const bookmarkMatch = /current bookmark is '([^']+)'/.exec(
  `${bookmark.stdout ?? ""}${bookmark.stderr ?? ""}`,
);

if (bookmark.status !== 0 || bookmarkMatch === null) {
  throw new Error(
    "Could not capture a D1 time-travel bookmark; aborting before any destructive step.",
  );
}

const bookmarkId = bookmarkMatch[1];
console.log(`\nRollback bookmark: ${bookmarkId}`);
console.log(
  `Restore with: pnpm exec wrangler d1 time-travel restore ${DB} --bookmark=${bookmarkId} --env staging`,
);

const backupFile = resolve(backupDir, `aqui-suena-staging-${timestamp}.sql`);
console.log(`Exporting selected tables to ${backupFile}`);

const backupTables = [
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
const backup = wrangler([
  "d1",
  "export",
  DB,
  "--remote",
  "--env",
  "staging",
  "--output",
  backupFile,
  "--skip-confirmation",
  ...backupTables.flatMap((table) => ["--table", table]),
]);

if (backup.status !== 0 || !existsSync(backupFile)) {
  console.warn("Selected-table export failed; the time-travel bookmark is the rollback point.");
} else {
  console.log(`Backup written to ${backupFile}`);
}

const r2Failures = [];

for (const media of testMedia) {
  const result = wrangler(
    ["r2", "object", "delete", `${BUCKET}/${media.r2_key}`, "--remote", "-y"],
    { capture: true },
  );

  if (result.status !== 0) {
    r2Failures.push(media.r2_key);
  }
}

const sqlFile = resolve(backupDir, `aqui-suena-staging-sanitize-${timestamp}.sql`);
const sql = [
  `DELETE FROM content_reports WHERE id IN (${idsSql(testReports.map((row) => row.id))});`,
  `DELETE FROM media WHERE id IN (${idsSql(testMedia.map((row) => row.id))});`,
  `DELETE FROM businesses WHERE id IN (${idsSql(testIds)});`,
  "DELETE FROM ai_usage;",
  "DELETE FROM assistant_stats;",
  "",
].join("\n");

writeFileSync(sqlFile, sql);
console.log(`Executing ${sqlFile}`);

const cleanup = wrangler([
  "d1",
  "execute",
  DB,
  "--remote",
  "--env",
  "staging",
  "--file",
  sqlFile,
  "--yes",
]);

if (cleanup.status !== 0) {
  throw new Error(`D1 cleanup failed; restore from ${backupFile}`);
}

const after = [
  ...query(
    "SELECT 'businesses' AS table_name, COUNT(*) AS rows FROM businesses UNION ALL SELECT 'flyers', COUNT(*) FROM flyers UNION ALL SELECT 'media', COUNT(*) FROM media UNION ALL SELECT 'photos', COUNT(*) FROM photos",
  ),
  ...query(
    "SELECT 'products' AS table_name, COUNT(*) AS rows FROM products UNION ALL SELECT 'plans', COUNT(*) FROM plans",
  ),
];
const metricsAfter = query(
  "SELECT 'content_reports' AS table_name, COUNT(*) AS rows FROM content_reports UNION ALL SELECT 'ai_usage', COUNT(*) FROM ai_usage UNION ALL SELECT 'assistant_stats', COUNT(*) FROM assistant_stats",
);
const remaining = query(
  "SELECT id, name FROM businesses WHERE account_id = 'dev-biz-01' AND name LIKE '%Validación%'",
);

console.log("\nAfter cleanup:");
console.table(after);
console.table(metricsAfter);
console.log(`Remaining validation businesses: ${remaining.length}`);

const flyers = query(
  "SELECT m.r2_key FROM flyers f JOIN media m ON m.id = f.media_id ORDER BY m.r2_key",
);
const brokenFlyers = [];

for (const flyer of flyers) {
  const response = await fetch(`${API_BASE}/images/${flyer.r2_key}`, {
    method: "HEAD",
  }).catch(() => null);

  if (response === null || response.status !== 200) {
    brokenFlyers.push({ key: flyer.r2_key, status: response?.status ?? "network" });
  }
}

console.log(`Base flyers checked: ${flyers.length}; broken: ${brokenFlyers.length}`);
if (brokenFlyers.length > 0) {
  console.table(brokenFlyers);
}

if (r2Failures.length > 0) {
  console.log("R2 deletes that failed (check manually):");
  console.table(r2Failures);
}

console.log(`Backup: ${backupFile}`);
console.log("Staging sanitization finished.");
