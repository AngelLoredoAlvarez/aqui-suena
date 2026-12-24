import { spawnSync } from "node:child_process";
import { existsSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import {
  BUSINESS_NORMALIZATION,
  imageEntries,
  imageProblems,
  LAUNDRY_WORK_ENTRIES,
  normalizationProblems,
  SEED_CATALOG,
  SEED_EPOCH,
  SEED_SUBSCRIPTION_END,
  SEED_SUBSCRIPTION_START,
  seededUuid,
  TRADES_CATALOG,
  tradesProblems,
} from "./seed-demo-data.mjs";

export { SEED_CATALOG } from "./seed-demo-data.mjs";

const REPO = resolve(import.meta.dirname, "..");
const API_DIR = resolve(REPO, "packages/api");
const STAGING_DB = "aqui-suena-db-staging";
const STAGING_BUCKET = "aqui-suena-media-staging";
const LOCAL_BUCKET_DEFAULT = "aqui-suena-media-dev";
const ASSETS_DIR = resolve(REPO, ".dev", "seed-assets");
const MEDIA_CONTENT_TYPE = "image/jpeg";

const BUSINESS_CATEGORIES = new Set([
  "food",
  "health",
  "auto-parts",
  "hardware",
  "computing",
  "clothing",
  "beauty",
  "trades",
  "professional",
  "other",
]);

export function parseArgs(argv) {
  let apply = false;
  let env = "staging";
  let printImages = false;
  let skipImages = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--apply") {
      apply = true;

      continue;
    }

    if (arg === "--env") {
      env = argv[index + 1] ?? "";
      index += 1;

      continue;
    }

    if (arg === "--print-images") {
      printImages = true;

      continue;
    }

    if (arg === "--skip-images") {
      skipImages = true;

      continue;
    }

    throw new Error(`unknown argument: ${String(arg)}`);
  }

  if (env !== "staging" && env !== "local") {
    throw new Error("this seed is local or staging only; use --env local|staging");
  }

  return { apply, env, printImages, skipImages };
}

export function resolveLocalDatabasePath(env = process.env, repoRoot = REPO) {
  const explicit = env.LOCAL_D1_PATH?.trim();

  return explicit && explicit.length > 0
    ? explicit
    : join(repoRoot, ".dev", "d1", "aqui-suena.sqlite");
}

export function localBucketName(env = process.env) {
  const explicit = env.R2_BUCKET_NAME?.trim();

  return explicit && explicit.length > 0 ? explicit : LOCAL_BUCKET_DEFAULT;
}

function isText(value) {
  return typeof value === "string" && value.length > 0 && value === value.trim();
}

function isNormalizedName(value) {
  return isText(value) && !value.includes("  ") && /^\p{Lu}/u.test(value);
}

function isNormalizedDescription(value) {
  return value === null || (isText(value) && !value.includes("  "));
}

export function catalogProblems(catalog) {
  const problems = [];
  const businessNames = new Set();
  const ids = new Set();

  for (const entry of catalog) {
    if (businessNames.has(entry.businessName)) {
      problems.push(`duplicate business: ${entry.businessName}`);
    }

    businessNames.add(entry.businessName);

    if (!BUSINESS_CATEGORIES.has(entry.category)) {
      problems.push(`invalid category: ${entry.businessName} (${entry.category})`);
    }

    if (entry.products.length === 0 && entry.services.length === 0) {
      problems.push(`empty catalog entry: ${entry.businessName}`);
    }

    if (entry.category === "food" && entry.products.length < 3) {
      problems.push(`food business needs at least 3 products: ${entry.businessName}`);
    }

    if (entry.category === "trades" && entry.services.length < 2) {
      problems.push(`trades business needs at least 2 services: ${entry.businessName}`);
    }

    const productNames = new Set();
    const serviceNames = new Set();

    for (const product of entry.products) {
      if (!/^seed-[a-z0-9-]+$/.test(product.id)) {
        problems.push(`invalid id: ${product.id}`);
      }

      if (ids.has(product.id)) {
        problems.push(`duplicate id: ${product.id}`);
      }

      ids.add(product.id);

      if (!isNormalizedName(product.name) || !isNormalizedDescription(product.description)) {
        problems.push(`unnormalized product: ${product.id}`);
      }

      if (productNames.has(product.name)) {
        problems.push(`duplicate product name: ${product.id}`);
      }

      productNames.add(product.name);

      if (!Number.isInteger(product.price) || product.price <= 0) {
        problems.push(`invalid price: ${product.id}`);
      }
    }

    for (const service of entry.services) {
      if (!/^seed-[a-z0-9-]+$/.test(service.id)) {
        problems.push(`invalid id: ${service.id}`);
      }

      if (ids.has(service.id)) {
        problems.push(`duplicate id: ${service.id}`);
      }

      ids.add(service.id);

      if (!isNormalizedName(service.name) || !isNormalizedDescription(service.description)) {
        problems.push(`unnormalized service: ${service.id}`);
      }

      if (serviceNames.has(service.name)) {
        problems.push(`duplicate service name: ${service.id}`);
      }

      serviceNames.add(service.name);

      if (
        service.basePrice !== null &&
        (!Number.isInteger(service.basePrice) || service.basePrice <= 0)
      ) {
        problems.push(`invalid price: ${service.id}`);
      }

      if (service.basePrice === null && !/cotizar/i.test(service.description ?? "")) {
        problems.push(`quote-required service must say cotizar: ${service.id}`);
      }
    }
  }

  return problems;
}

export function demoProblems() {
  return [
    ...catalogProblems(SEED_CATALOG),
    ...normalizationProblems(BUSINESS_NORMALIZATION),
    ...tradesProblems(TRADES_CATALOG),
    ...imageProblems(imageEntries()),
  ];
}

function quote(value) {
  if (value === null) return "NULL";

  return `'${String(value).replaceAll("'", "''")}'`;
}

function foldVocabulary(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function phoneticVocabulary(term) {
  return term
    .replaceAll("ph", "f")
    .replaceAll("ck", "k")
    .replaceAll("qu", "k")
    .replaceAll("c", "k")
    .replaceAll("q", "k")
    .replaceAll("z", "s")
    .replaceAll("b", "v");
}

function vocabularyTermsFor(values) {
  const terms = new Set();

  const addTerm = (value) => {
    if (value.length < 2 || value.length > 40) return;
    if (terms.size >= 500 && !terms.has(value)) return;
    terms.add(value);
  };

  for (const value of values) {
    if (typeof value !== "string") continue;

    const words = foldVocabulary(value).match(/[a-z0-9]+/gu) ?? [];

    for (const word of words) addTerm(word);

    for (let size = 2; size <= 3; size += 1) {
      for (let index = 0; index + size <= words.length; index += 1) {
        addTerm(words.slice(index, index + size).join(""));
      }
    }
  }

  return [...terms].sort();
}

function vocabularyInsertSql(businessFilter, term) {
  const phonetic = phoneticVocabulary(term);

  return `INSERT INTO support_vocabulary_terms (business_id, term, phonetic, phonetic_prefix, phonetic_tail)
SELECT b.id, ${quote(term)}, ${quote(phonetic)}, ${quote(phonetic.slice(0, 3))}, ${quote(phonetic.slice(1))}
FROM businesses b
WHERE ${businessFilter}
ON CONFLICT(business_id, term) DO UPDATE SET
  phonetic = excluded.phonetic,
  phonetic_prefix = excluded.phonetic_prefix,
  phonetic_tail = excluded.phonetic_tail
WHERE support_vocabulary_terms.phonetic IS NOT excluded.phonetic
  OR support_vocabulary_terms.phonetic_prefix IS NOT excluded.phonetic_prefix
  OR support_vocabulary_terms.phonetic_tail IS NOT excluded.phonetic_tail;`;
}

function catalogVocabularySql(entry) {
  const terms = vocabularyTermsFor([
    entry.businessName,
    entry.category,
    ...entry.products.flatMap((product) => [product.name, product.description]),
    ...entry.services.flatMap((service) => [service.name, service.description]),
  ]);

  return terms.map((term) => vocabularyInsertSql(`b.name = ${quote(entry.businessName)}`, term));
}

function tradeVocabularySql(entry) {
  const terms = vocabularyTermsFor([
    entry.name,
    "trades",
    entry.subcategory,
    ...entry.services.flatMap((service) => [service.name, service.description]),
  ]);

  return terms.map((term) => vocabularyInsertSql(`b.id = ${quote(entry.businessId)}`, term));
}

function noChangeGuard(columns, table) {
  return columns.map((column) => `${table}.${column} IS NOT excluded.${column}`).join("\n   OR ");
}

function productSql(entry) {
  const statements = [];

  for (const product of entry.products) {
    statements.push(
      `INSERT INTO products (id, business_id, name, description, price, created_at)
SELECT ${quote(product.id)}, b.id, ${quote(product.name)}, ${quote(product.description)}, ${product.price}, ${SEED_EPOCH}
FROM businesses b
WHERE b.name = ${quote(entry.businessName)}
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  name = excluded.name,
  description = excluded.description,
  price = excluded.price
WHERE ${noChangeGuard(["business_id", "name", "description", "price"], "products")};`,
    );
  }

  return statements;
}

function catalogServiceSql(entry) {
  const statements = [];

  for (const service of entry.services) {
    statements.push(
      `INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at)
SELECT ${quote(service.id)}, b.id, ${quote(service.name)}, ${quote(service.description)}, ${service.basePrice ?? "NULL"}, ${SEED_EPOCH}, ${SEED_EPOCH}
FROM businesses b
WHERE b.name = ${quote(entry.businessName)}
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  name = excluded.name,
  description = excluded.description,
  base_price = excluded.base_price,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["business_id", "name", "description", "base_price"], "services")};`,
    );
  }

  return statements;
}

function normalizationSql(normalization) {
  return normalization.map(
    (entry) => `UPDATE businesses
SET phone = ${quote(entry.phone)},
    address = ${quote(entry.address)},
    updated_at = ${SEED_EPOCH}
WHERE name = ${quote(entry.businessName)}
  AND (phone IS NOT ${quote(entry.phone)} OR address IS NOT ${quote(entry.address)});`,
  );
}

function tradeSql(entry) {
  const subscriptionId = `seed-sub-${entry.accountId}`;
  const statements = [];

  statements.push(
    `INSERT INTO accounts (id, email, plan_id, created_at, updated_at)
VALUES (${quote(entry.accountId)}, ${quote(entry.email)}, 'trades', ${SEED_EPOCH}, ${SEED_EPOCH})
ON CONFLICT(id) DO UPDATE SET
  email = excluded.email,
  plan_id = excluded.plan_id,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["email", "plan_id"], "accounts")};`,
  );

  statements.push(
    `INSERT INTO subscriptions (id, account_id, plan_id, status, started_at, ends_at, grace_end, created_at, updated_at, billing_interval)
VALUES (${quote(subscriptionId)}, ${quote(entry.accountId)}, 'trades', 'active', ${SEED_SUBSCRIPTION_START}, ${SEED_SUBSCRIPTION_END}, NULL, ${SEED_EPOCH}, ${SEED_EPOCH}, 'monthly')
ON CONFLICT(id) DO UPDATE SET
  account_id = excluded.account_id,
  plan_id = excluded.plan_id,
  status = excluded.status,
  started_at = excluded.started_at,
  ends_at = excluded.ends_at,
  grace_end = excluded.grace_end,
  updated_at = excluded.updated_at,
  billing_interval = excluded.billing_interval
WHERE ${noChangeGuard(
      ["account_id", "plan_id", "status", "started_at", "ends_at", "grace_end", "billing_interval"],
      "subscriptions",
    )};`,
  );

  statements.push(
    `INSERT INTO businesses (id, account_id, name, category, subcategory, phone, email, address, timezone, delivery, hidden_at, retained_until, created_at, updated_at)
VALUES (${quote(entry.businessId)}, ${quote(entry.accountId)}, ${quote(entry.name)}, 'trades', ${quote(entry.subcategory)}, ${quote(entry.phone)}, NULL, ${quote(entry.address)}, 'America/Mexico_City', ${entry.delivery ? 1 : 0}, NULL, NULL, ${SEED_EPOCH}, ${SEED_EPOCH})
ON CONFLICT(id) DO UPDATE SET
  account_id = excluded.account_id,
  name = excluded.name,
  category = excluded.category,
  subcategory = excluded.subcategory,
  phone = excluded.phone,
  address = excluded.address,
  timezone = excluded.timezone,
  delivery = excluded.delivery,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(
      ["account_id", "name", "category", "subcategory", "phone", "address", "timezone", "delivery"],
      "businesses",
    )};`,
  );

  for (let day = 1; day <= 6; day += 1) {
    statements.push(
      `INSERT INTO hours (id, business_id, day, open_minute, close_minute)
VALUES (${quote(`seed-hour-${entry.businessId}-${day}`)}, ${quote(entry.businessId)}, ${day}, ${entry.hours.openMinute}, ${entry.hours.closeMinute})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  day = excluded.day,
  open_minute = excluded.open_minute,
  close_minute = excluded.close_minute
WHERE ${noChangeGuard(["business_id", "day", "open_minute", "close_minute"], "hours")};`,
    );
  }

  for (const service of entry.services) {
    statements.push(
      `INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at)
VALUES (${quote(service.id)}, ${quote(entry.businessId)}, ${quote(service.name)}, ${quote(service.description)}, ${service.basePrice ?? "NULL"}, ${SEED_EPOCH}, ${SEED_EPOCH})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  name = excluded.name,
  description = excluded.description,
  base_price = excluded.base_price,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["business_id", "name", "description", "base_price"], "services")};`,
    );

    statements.push(
      `INSERT INTO work_entries (id, business_id, title, description, created_at, updated_at)
VALUES (${quote(service.workEntry.id)}, ${quote(entry.businessId)}, ${quote(service.workEntry.title)}, ${quote(service.workEntry.description)}, ${SEED_EPOCH}, ${SEED_EPOCH})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  title = excluded.title,
  description = excluded.description,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["business_id", "title", "description"], "work_entries")};`,
    );
  }

  return statements;
}

function laundryWorkEntrySql(entries, lookup) {
  const statements = [];

  for (const entry of entries) {
    const business = lookup?.byName.get(entry.businessName);

    if (business === undefined) {
      throw new Error(`missing business for work entry: ${entry.businessName}`);
    }

    statements.push(
      `INSERT INTO work_entries (id, business_id, title, description, created_at, updated_at)
VALUES (${quote(entry.id)}, ${quote(business.id)}, ${quote(entry.title)}, ${quote(entry.description)}, ${SEED_EPOCH}, ${SEED_EPOCH})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  title = excluded.title,
  description = excluded.description,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["business_id", "title", "description"], "work_entries")};`,
    );
  }

  return statements;
}

export function buildSeedSql(
  catalog,
  { normalization = [], trades = [], laundryWorkEntries = [], lookup = null } = {},
) {
  const statements = [];

  for (const entry of catalog) {
    statements.push(...productSql(entry));
    statements.push(...catalogServiceSql(entry));
  }

  statements.push(...normalizationSql(normalization));

  for (const entry of trades) {
    statements.push(...tradeSql(entry));
  }

  statements.push(...laundryWorkEntrySql(laundryWorkEntries, lookup));

  for (const entry of catalog) {
    statements.push(...catalogVocabularySql(entry));
  }

  for (const entry of trades) {
    statements.push(...tradeVocabularySql(entry));
  }

  return statements.join("\n\n");
}

function assetRelativePath(assetPath) {
  return assetPath.replace(/^\.dev\/seed-assets\//, "");
}

function assetFilePath(assetPath, assetsDir = ASSETS_DIR) {
  return resolve(assetsDir, assetRelativePath(assetPath));
}

function assetSize(assetPath, assetsDir) {
  const filePath = assetFilePath(assetPath, assetsDir);

  if (!existsSync(filePath)) {
    throw new Error(`missing image asset: ${assetPath}`);
  }

  return statSync(filePath).size;
}

export function buildMediaEntries({
  images = imageEntries(),
  lookup,
  trades = TRADES_CATALOG,
  assetsDir = ASSETS_DIR,
  requireAssets = true,
} = {}) {
  if (lookup === undefined || lookup === null) {
    throw new Error("business lookup is required");
  }

  const tradesById = new Map(trades.map((entry) => [entry.businessId, entry]));
  const media = [];
  const flyers = [];
  const photos = [];
  const files = [];

  const addFile = (assetPath, r2Key) => {
    files.push({
      r2Key,
      filePath: assetFilePath(assetPath, assetsDir),
      mime: MEDIA_CONTENT_TYPE,
    });
  };

  const sizeOf = (assetPath) => (requireAssets ? assetSize(assetPath, assetsDir) : 0);

  for (const image of images.products) {
    const business = lookup.byName.get(image.businessName);

    if (business === undefined) {
      throw new Error(`missing business for product image: ${image.businessName}`);
    }

    const mediaId = seededUuid(`product:${image.id}`);
    const r2Key = `media/v1/${business.accountId}/businesses/${business.id}/product-photo/${mediaId}.jpg`;

    media.push({
      id: mediaId,
      ownerId: business.accountId,
      businessId: business.id,
      kind: "product-photo",
      r2Key,
      mime: MEDIA_CONTENT_TYPE,
      size: sizeOf(image.assetPath),
      createdAt: SEED_EPOCH,
    });

    photos.push({
      id: `seed-photo-${image.id}`,
      businessId: business.id,
      workEntryId: null,
      productId: image.productId ?? image.id,
      kind: "product",
      mediaId,
      createdAt: SEED_EPOCH,
    });

    addFile(image.assetPath, r2Key);
  }

  for (const image of images.work) {
    const business =
      image.businessId === undefined
        ? lookup.byName.get(image.businessName)
        : {
            id: image.businessId,
            accountId: tradesById.get(image.businessId)?.accountId,
          };

    if (business === undefined || business.id === undefined || business.accountId === undefined) {
      throw new Error(`missing business for work image: ${image.id}`);
    }

    const mediaId = seededUuid(`work:${image.id}`);
    const r2Key = `media/v1/${business.accountId}/businesses/${business.id}/product-photo/${mediaId}.jpg`;

    media.push({
      id: mediaId,
      ownerId: business.accountId,
      businessId: business.id,
      kind: "product-photo",
      r2Key,
      mime: MEDIA_CONTENT_TYPE,
      size: sizeOf(image.assetPath),
      createdAt: SEED_EPOCH,
    });

    photos.push({
      id: `seed-photo-${image.id}`,
      businessId: business.id,
      workEntryId: image.workEntryId ?? image.id,
      productId: null,
      kind: "work",
      mediaId,
      createdAt: SEED_EPOCH,
    });

    addFile(image.assetPath, r2Key);
  }

  for (const image of images.flyers) {
    const trade = tradesById.get(image.businessId);

    if (trade === undefined) {
      throw new Error(`missing trades business for flyer: ${image.businessId}`);
    }

    const mediaId = seededUuid(`flyer:${image.id}`);
    const r2Key = `media/v1/${trade.accountId}/businesses/${trade.businessId}/flyer/${mediaId}.jpg`;

    media.push({
      id: mediaId,
      ownerId: trade.accountId,
      businessId: trade.businessId,
      kind: "flyer",
      r2Key,
      mime: MEDIA_CONTENT_TYPE,
      size: sizeOf(image.assetPath),
      createdAt: SEED_EPOCH,
    });

    flyers.push({
      id: `seed-flyer-${trade.businessId}`,
      businessId: trade.businessId,
      mediaId,
      replacedAt: SEED_EPOCH,
      createdAt: SEED_EPOCH,
      updatedAt: SEED_EPOCH,
    });

    addFile(image.assetPath, r2Key);
  }

  return { media, flyers, photos, files };
}

export function buildMediaSql({ media, flyers, photos }) {
  const statements = [];

  for (const row of media) {
    statements.push(
      `INSERT INTO media (id, owner_id, kind, r2_key, mime, size, created_at, business_id)
VALUES (${quote(row.id)}, ${quote(row.ownerId)}, ${quote(row.kind)}, ${quote(row.r2Key)}, ${quote(row.mime)}, ${row.size}, ${row.createdAt}, ${quote(row.businessId)})
ON CONFLICT(id) DO UPDATE SET
  owner_id = excluded.owner_id,
  kind = excluded.kind,
  r2_key = excluded.r2_key,
  mime = excluded.mime,
  size = excluded.size,
  business_id = excluded.business_id
WHERE ${noChangeGuard(["owner_id", "kind", "r2_key", "mime", "size", "business_id"], "media")};`,
    );
  }

  for (const row of flyers) {
    statements.push(
      `INSERT INTO flyers (id, business_id, media_id, url, replaced_at, created_at, updated_at)
VALUES (${quote(row.id)}, ${quote(row.businessId)}, ${quote(row.mediaId)}, NULL, ${row.replacedAt}, ${row.createdAt}, ${row.updatedAt})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  media_id = excluded.media_id,
  replaced_at = excluded.replaced_at,
  updated_at = excluded.updated_at
WHERE ${noChangeGuard(["business_id", "media_id", "replaced_at"], "flyers")};`,
    );
  }

  for (const row of photos) {
    statements.push(
      `INSERT INTO photos (id, business_id, work_entry_id, product_id, kind, media_id, url, created_at)
VALUES (${quote(row.id)}, ${quote(row.businessId)}, ${quote(row.workEntryId)}, ${quote(row.productId)}, ${quote(row.kind)}, ${quote(row.mediaId)}, NULL, ${row.createdAt})
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  work_entry_id = excluded.work_entry_id,
  product_id = excluded.product_id,
  kind = excluded.kind,
  media_id = excluded.media_id
WHERE ${noChangeGuard(
        ["business_id", "work_entry_id", "product_id", "kind", "media_id"],
        "photos",
      )};`,
    );
  }

  return statements.join("\n\n");
}

export function buildLookup(businesses, accounts = [], flyers = [], media = []) {
  const byName = new Map();
  const byId = new Map();

  for (const row of businesses) {
    const entry = { id: row.id, name: row.name, accountId: row.account_id ?? row.accountId };

    byName.set(entry.name, entry);
    byId.set(entry.id, entry);
  }

  return {
    byName,
    byId,
    accountEmails: new Map(accounts.map((row) => [row.email, row.id])),
    flyerByBusiness: new Map(flyers.map((row) => [row.business_id, row.id])),
    mediaByKey: new Map(media.map((row) => [row.r2_key, row.id])),
  };
}

export function preflightProblems(lookup, images = imageEntries()) {
  const problems = [];

  for (const entry of SEED_CATALOG) {
    if (!lookup.byName.has(entry.businessName)) {
      problems.push(`missing business: ${entry.businessName}`);
    }
  }

  for (const entry of BUSINESS_NORMALIZATION) {
    if (!lookup.byName.has(entry.businessName)) {
      problems.push(`missing normalization business: ${entry.businessName}`);
    }
  }

  for (const entry of LAUNDRY_WORK_ENTRIES) {
    if (!lookup.byName.has(entry.businessName)) {
      problems.push(`missing laundry business: ${entry.businessName}`);
    }
  }

  for (const entry of TRADES_CATALOG) {
    const existingByName = lookup.byName.get(entry.name);

    if (existingByName !== undefined && existingByName.id !== entry.businessId) {
      problems.push(`business name already belongs to ${existingByName.id}: ${entry.name}`);
    }

    const existingAccount = lookup.accountEmails.get(entry.email);

    if (existingAccount !== undefined && existingAccount !== entry.accountId) {
      problems.push(`email already belongs to ${existingAccount}: ${entry.email}`);
    }

    const existingFlyer = lookup.flyerByBusiness.get(entry.businessId);

    if (existingFlyer !== undefined && existingFlyer !== `seed-flyer-${entry.businessId}`) {
      problems.push(`business already has a flyer: ${entry.businessId}`);
    }
  }

  for (const image of [...images.products, ...images.work, ...images.flyers]) {
    if (image.kind === "product" && !lookup.byName.has(image.businessName)) {
      problems.push(`missing product business: ${image.businessName}`);
    }
  }

  return problems;
}

export function openLocalDatabase(path) {
  if (!existsSync(path)) {
    throw new Error(`local D1 not found at ${path}; run the dev server once or set LOCAL_D1_PATH`);
  }

  const db = new DatabaseSync(path);

  db.exec("PRAGMA busy_timeout = 5000");

  return db;
}

export function queryLocal(db, sql) {
  return db.prepare(sql).all();
}

export function applyLocalDatabase(db, sql) {
  db.exec("BEGIN");

  try {
    db.exec(sql);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function loadLocalLookup(path) {
  const db = openLocalDatabase(path);

  try {
    return buildLookup(
      queryLocal(db, "SELECT id, name, account_id FROM businesses"),
      queryLocal(db, "SELECT id, email FROM accounts"),
      queryLocal(db, "SELECT id, business_id FROM flyers"),
      queryLocal(db, "SELECT id, r2_key FROM media"),
    );
  } finally {
    db.close();
  }
}

function wrangler(args, { capture = false } = {}) {
  return spawnSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: API_DIR,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });
}

function query(sql) {
  const result = wrangler(
    ["d1", "execute", STAGING_DB, "--remote", "--env", "staging", "--command", sql, "--json"],
    { capture: true },
  );

  if (result.status !== 0) {
    throw new Error(
      `D1 query failed with exit ${result.status}: ${result.stderr || result.stdout || ""}`,
    );
  }

  const parsed = JSON.parse(result.stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;

  return first?.results ?? [];
}

function loadStagingLookup() {
  return buildLookup(
    query("SELECT id, name, account_id FROM businesses"),
    query("SELECT id, email FROM accounts"),
    query("SELECT id, business_id FROM flyers"),
    query("SELECT id, r2_key FROM media"),
  );
}

function uploadFile(bucket, file) {
  const result = wrangler(
    [
      "r2",
      "object",
      "put",
      `${bucket}/${file.r2Key}`,
      "--remote",
      "--file",
      file.filePath,
      "--content-type",
      file.mime,
    ],
    { capture: true },
  );

  if (result.status !== 0) {
    throw new Error(`R2 upload failed for ${file.r2Key}: ${result.stderr ?? ""}`);
  }
}

function countTables(rows) {
  return rows.map((row) => ({
    table: row.table_name,
    rows: row.rows,
  }));
}

function localCounts(db) {
  return countTables(
    queryLocal(
      db,
      `SELECT 'accounts' AS table_name, COUNT(*) AS rows FROM accounts
       UNION ALL SELECT 'businesses', COUNT(*) FROM businesses
       UNION ALL SELECT 'products', COUNT(*) FROM products
       UNION ALL SELECT 'services', COUNT(*) FROM services
       UNION ALL SELECT 'hours', COUNT(*) FROM hours
       UNION ALL SELECT 'work_entries', COUNT(*) FROM work_entries
       UNION ALL SELECT 'media', COUNT(*) FROM media
       UNION ALL SELECT 'flyers', COUNT(*) FROM flyers
       UNION ALL SELECT 'photos', COUNT(*) FROM photos
       UNION ALL SELECT 'media_insights', COUNT(*) FROM media_insights
       UNION ALL SELECT 'plans', COUNT(*) FROM plans
       UNION ALL SELECT 'subscriptions', COUNT(*) FROM subscriptions`,
    ),
  );
}

function stagingCounts() {
  const catalog = query(
    `SELECT 'accounts' AS table_name, COUNT(*) AS rows FROM accounts
     UNION ALL SELECT 'businesses', COUNT(*) FROM businesses
     UNION ALL SELECT 'products', COUNT(*) FROM products
     UNION ALL SELECT 'services', COUNT(*) FROM services`,
  );

  const directory = query(
    `SELECT 'hours' AS table_name, COUNT(*) AS rows FROM hours
     UNION ALL SELECT 'work_entries', COUNT(*) FROM work_entries`,
  );

  const media = query(
    `SELECT 'media' AS table_name, COUNT(*) AS rows FROM media
     UNION ALL SELECT 'flyers', COUNT(*) FROM flyers
     UNION ALL SELECT 'photos', COUNT(*) FROM photos
     UNION ALL SELECT 'media_insights', COUNT(*) FROM media_insights`,
  );

  const billing = query(
    `SELECT 'plans' AS table_name, COUNT(*) AS rows FROM plans
     UNION ALL SELECT 'subscriptions', COUNT(*) FROM subscriptions`,
  );

  return countTables([...catalog, ...directory, ...media, ...billing]);
}

function applyStagingSql(sql) {
  const file = join(tmpdir(), `aqui-suena-demo-catalog-${Date.now()}.sql`);

  writeFileSync(file, `${sql}\n`);

  const result = wrangler(
    ["d1", "execute", STAGING_DB, "--remote", "--env", "staging", "--file", file],
    { capture: true },
  );

  if (result.status !== 0) {
    throw new Error(`D1 seed failed with exit ${result.status}: ${result.stderr ?? ""}`);
  }

  process.stdout.write(result.stdout ?? "");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const problems = demoProblems();

  if (problems.length > 0) {
    console.error("Demo catalog is invalid:");

    for (const problem of problems) console.error(`- ${problem}`);

    process.exitCode = 1;

    return;
  }

  const images = imageEntries();

  if (args.printImages) {
    console.log(JSON.stringify(images, null, 2));

    return;
  }

  const lookup =
    args.env === "staging" ? loadStagingLookup() : loadLocalLookup(resolveLocalDatabasePath());

  const preflight = preflightProblems(lookup, images);

  if (preflight.length > 0) {
    console.error("Demo catalog preflight failed:");

    for (const problem of preflight) console.error(`- ${problem}`);

    process.exitCode = 1;

    return;
  }

  const dataSql = buildSeedSql(SEED_CATALOG, {
    normalization: BUSINESS_NORMALIZATION,
    trades: TRADES_CATALOG,
    laundryWorkEntries: LAUNDRY_WORK_ENTRIES,
    lookup,
  });

  let mediaEntries = null;
  let mediaSql = "";

  if (!args.skipImages) {
    mediaEntries = buildMediaEntries({ images, lookup, requireAssets: args.apply });
    mediaSql = buildMediaSql(mediaEntries);
  }

  const sql = [dataSql, mediaSql].filter((part) => part.length > 0).join("\n\n");
  const productCount = SEED_CATALOG.flatMap((entry) => entry.products).length;
  const serviceCount =
    SEED_CATALOG.flatMap((entry) => entry.services).length +
    TRADES_CATALOG.flatMap((entry) => entry.services).length;

  if (!args.apply) {
    console.log(sql);
    console.log(
      `\nDry run only (${args.env}). This would upsert ${productCount} products, ${serviceCount} services, ${TRADES_CATALOG.length} trades businesses, ${BUSINESS_NORMALIZATION.length} normalized businesses and ${mediaEntries?.media.length ?? 0} media rows.`,
    );

    if (mediaEntries !== null) {
      console.log(
        `Images: ${images.products.length} product photos, ${images.work.length} work photos, ${images.flyers.length} flyers. Assets under .dev/seed-assets.`,
      );
    }

    console.log("Re-run with --apply to write.");

    return;
  }

  if (mediaEntries !== null) {
    const bucket = args.env === "staging" ? STAGING_BUCKET : localBucketName();

    console.log(`Uploading ${mediaEntries.files.length} images to ${bucket}...`);

    for (const file of mediaEntries.files) uploadFile(bucket, file);
  }

  if (args.env === "staging") {
    applyStagingSql(sql);
    console.log("\nStaging demo catalog rows:");
    console.table(stagingCounts());
  } else {
    const db = openLocalDatabase(resolveLocalDatabasePath());

    try {
      applyLocalDatabase(db, sql);
      console.log("\nLocal demo catalog rows:");
      console.table(localCounts(db));
    } finally {
      db.close();
    }
  }
}

const entryPoint = process.argv[1] === undefined ? "" : resolve(process.argv[1]);

if (entryPoint === fileURLToPath(import.meta.url)) {
  await main();
}
