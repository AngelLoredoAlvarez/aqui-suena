import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import {
  SEED_CATALOG as DEMO_CATALOG,
  DETAIL_PHOTO_VARIANTS,
  imageEntries,
  imageProblems,
  normalizationProblems,
  tradesProblems,
} from "./seed-demo-data.mjs";
import {
  applyLocalDatabase,
  buildLookup,
  buildMediaEntries,
  buildMediaSql,
  buildSeedSql,
  catalogProblems,
  parseArgs,
  preflightProblems,
  resolveLocalDatabasePath,
  SEED_CATALOG,
} from "./seed-staging-catalog.mjs";

const MINI_CATALOG = [
  {
    businessName: "Demo Food",
    category: "food",
    products: [
      {
        id: "seed-demo-food-taco",
        name: "Taco de prueba",
        description: "Con queso",
        price: 2500,
      },
      {
        id: "seed-demo-food-agua",
        name: "Agua fresca",
        description: "Vaso de 12 oz",
        price: 1000,
      },
      {
        id: "seed-demo-food-flan",
        name: "Flan de prueba",
        description: "Con caramelo",
        price: 1500,
      },
    ],
    services: [],
  },
];

const MINI_NORMALIZATION = [
  {
    businessName: "Demo Food",
    phone: "+52 487 100 0000",
    address: "Calle Demo #1, Zona Centro, Rioverde, San Luis Potosí",
  },
];

const MINI_TRADES = [
  {
    accountId: "dev-trade-demo",
    email: "dev+trade-demo@aqui-suena.test",
    businessId: "seed-biz-demo",
    name: "Demo Trades",
    subcategory: "electrician",
    phone: "+52 487 100 0001",
    address: "Calle Demo #2, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 480, closeMinute: 1080 },
    tagline: "Demo",
    palette: "electrician",
    services: [
      {
        id: "seed-svc-demo-fixed",
        name: "Servicio fijo",
        description: "Servicio con precio fijo.",
        basePrice: 50000,
        workEntry: {
          id: "seed-work-demo-fixed",
          title: "Servicio fijo",
          description: "Trabajo con precio fijo.",
        },
      },
      {
        id: "seed-svc-demo-quote",
        name: "Servicio a cotizar",
        description: "Precio a cotizar según diagnóstico y material.",
        basePrice: null,
        workEntry: {
          id: "seed-work-demo-quote",
          title: "Servicio a cotizar",
          description: "Trabajo a cotizar.",
        },
      },
    ],
  },
];

const MINI_IMAGES = {
  products: [
    {
      kind: "product",
      id: "seed-demo-food-taco",
      businessName: "Demo Food",
      assetPath: ".dev/seed-assets/products/seed-demo-food-taco.jpg",
    },
    {
      kind: "product",
      id: "seed-demo-food-agua",
      businessName: "Demo Food",
      assetPath: ".dev/seed-assets/products/seed-demo-food-agua.jpg",
    },
    {
      kind: "product",
      id: "seed-demo-food-flan",
      businessName: "Demo Food",
      assetPath: ".dev/seed-assets/products/seed-demo-food-flan.jpg",
    },
  ],
  work: [
    {
      kind: "work",
      id: "seed-work-demo-fixed",
      businessId: "seed-biz-demo",
      businessName: "Demo Trades",
      assetPath: ".dev/seed-assets/work/seed-work-demo-fixed.jpg",
    },
  ],
  flyers: [
    {
      kind: "flyer",
      id: "seed-biz-demo",
      businessId: "seed-biz-demo",
      businessName: "Demo Trades",
      assetPath: ".dev/seed-assets/flyers/seed-biz-demo.jpg",
      heroAssetPath: ".dev/seed-assets/work/seed-work-demo-fixed.jpg",
    },
  ],
};

function miniLookup() {
  return buildLookup([{ id: "biz-food", name: "Demo Food", account_id: "acc-food" }], [], [], []);
}

function schema(db) {
  db.exec(`
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      plan_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE subscriptions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ends_at INTEGER,
      grace_end INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      billing_interval TEXT NOT NULL
    );

    CREATE TABLE businesses (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      timezone TEXT NOT NULL,
      delivery INTEGER NOT NULL,
      hidden_at INTEGER,
      retained_until INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE products (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE services (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      base_price INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE hours (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      day INTEGER NOT NULL,
      open_minute INTEGER NOT NULL,
      close_minute INTEGER NOT NULL
    );

    CREATE TABLE work_entries (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE media (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      r2_key TEXT NOT NULL UNIQUE,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      business_id TEXT
    );

    CREATE TABLE flyers (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL UNIQUE,
      media_id TEXT UNIQUE,
      url TEXT,
      replaced_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE photos (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      work_entry_id TEXT,
      product_id TEXT,
      kind TEXT NOT NULL,
      media_id TEXT UNIQUE,
      url TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE support_vocabulary_terms (
      business_id TEXT NOT NULL,
      term TEXT NOT NULL,
      phonetic TEXT NOT NULL,
      phonetic_prefix TEXT NOT NULL,
      phonetic_tail TEXT NOT NULL,
      PRIMARY KEY (business_id, term)
    );
  `);
}

function miniDatabase() {
  const db = new DatabaseSync(":memory:");

  schema(db);
  db.prepare(
    "INSERT INTO accounts (id, email, plan_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
  ).run("acc-food", "food@aqui-suena.test", "community", 0, 0);

  db.prepare(
    `INSERT INTO businesses
      (id, account_id, name, category, subcategory, phone, email, address, timezone, delivery,
       hidden_at, retained_until, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    "biz-food",
    "acc-food",
    "Demo Food",
    "food",
    null,
    "+52 487 100 0000",
    null,
    "Calle Demo #1, Zona Centro, Rioverde, San Luis Potosí",
    "America/Mexico_City",
    1,
    null,
    null,
    0,
    0,
  );

  return db;
}

describe("parseArgs", () => {
  it("defaults to a staging dry run", () => {
    assert.deepEqual(parseArgs([]), {
      apply: false,
      env: "staging",
      printImages: false,
      skipImages: false,
    });
  });

  it("requires an explicit --apply to write", () => {
    assert.deepEqual(parseArgs(["--apply"]), {
      apply: true,
      env: "staging",
      printImages: false,
      skipImages: false,
    });
  });

  it("accepts local and staging explicitly", () => {
    assert.deepEqual(parseArgs(["--env", "local", "--apply"]), {
      apply: true,
      env: "local",
      printImages: false,
      skipImages: false,
    });

    assert.deepEqual(parseArgs(["--env", "staging", "--print-images"]), {
      apply: false,
      env: "staging",
      printImages: true,
      skipImages: false,
    });
  });

  it("refuses production, dev and unknown environments", () => {
    assert.throws(() => parseArgs(["--env", "production"]), /local or staging only/);
    assert.throws(() => parseArgs(["--env", "dev"]), /local or staging only/);
  });

  it("rejects unknown flags", () => {
    assert.throws(() => parseArgs(["--force"]), /unknown argument/);
  });
});

describe("resolveLocalDatabasePath", () => {
  it("defaults to .dev/d1 and honors LOCAL_D1_PATH", () => {
    assert.equal(resolveLocalDatabasePath({}, "/repo"), "/repo/.dev/d1/aqui-suena.sqlite");
    assert.equal(
      resolveLocalDatabasePath({ LOCAL_D1_PATH: "/tmp/db.sqlite" }, "/repo"),
      "/tmp/db.sqlite",
    );
  });
});

describe("demo catalog data", () => {
  it("covers the 13 visible businesses with unique deterministic ids", () => {
    assert.equal(SEED_CATALOG.length, 13);

    const businessNames = SEED_CATALOG.map((entry) => entry.businessName);
    const ids = SEED_CATALOG.flatMap((entry) => [
      ...entry.products.map((product) => product.id),
      ...entry.services.map((service) => service.id),
    ]);

    assert.equal(new Set(businessNames).size, businessNames.length);
    assert.equal(new Set(ids).size, ids.length);

    for (const id of ids) assert.match(id, /^seed-[a-z0-9-]+$/);
  });

  it("gives every food business at least three priced products", () => {
    const food = SEED_CATALOG.filter((entry) => entry.category === "food");

    assert.equal(food.length, 12);

    for (const entry of food) {
      assert.ok(entry.products.length >= 3, entry.businessName);

      for (const product of entry.products) {
        assert.ok(Number.isInteger(product.price) && product.price > 0, product.id);
      }
    }
  });

  it("covers hamburgers, tacos, desserts and drinks", () => {
    const products = SEED_CATALOG.flatMap((entry) =>
      entry.products.map((product) => ({ ...product, businessName: entry.businessName })),
    );

    const hamburgers = products.filter((product) => /hamburguesa/i.test(product.name));

    assert.ok(hamburgers.some((product) => product.businessName === "Lonchería Sofía"));
    assert.ok(hamburgers.some((product) => product.businessName === "El Sazón de Ale"));
    assert.ok(hamburgers.some((product) => product.businessName === "Monchis Food"));
    assert.ok(products.some((product) => /taco/i.test(product.name)));
    assert.ok(products.some((product) => /flan|pastel|concha|galleta/i.test(product.name)));
    assert.ok(
      products.some((product) => /agua|refresco|chicha|café|jugo|atole/i.test(product.name)),
    );
  });

  it("has no catalog problems", () => {
    assert.deepEqual(catalogProblems(SEED_CATALOG), []);
  });

  it("has normalized contacts, valid trades and three images per product and service", () => {
    assert.deepEqual(normalizationProblems(), []);
    assert.deepEqual(tradesProblems(), []);
    assert.deepEqual(imageProblems(), []);

    const images = imageEntries();

    assert.equal(
      images.products.length,
      DEMO_CATALOG.flatMap((entry) => entry.products).length * DETAIL_PHOTO_VARIANTS,
    );
    assert.equal(images.work.length, 21 * DETAIL_PHOTO_VARIANTS);
    assert.equal(images.flyers.length, 6);
  });

  it("reports a product or work entry missing one of its carousel photos", () => {
    const images = imageEntries();

    const missingVariant = DETAIL_PHOTO_VARIANTS;

    const problems = imageProblems({
      ...images,
      products: images.products.filter((image) => image.variant !== missingVariant),
      work: images.work.filter((image) => image.variant !== missingVariant),
    });

    assert.ok(
      problems.some((problem) =>
        problem.includes(
          "every product needs 3 photos: seed-comida-casera-riquisima-comida-corrida",
        ),
      ),
    );
    assert.ok(
      problems.some((problem) => problem.includes("every service work entry needs 3 photos")),
    );
  });
});

describe("catalogProblems", () => {
  it("reports duplicate ids, invalid prices and empty entries", () => {
    const problems = catalogProblems([
      {
        businessName: "A",
        category: "food",
        products: [
          { id: "seed-a", name: "Uno", description: "Uno", price: 1000 },
          { id: "seed-a", name: "Dos", description: "Dos", price: 0 },
          { id: "seed-a-tres", name: "Tres", description: "Tres", price: 1000 },
        ],
        services: [],
      },
      { businessName: "A", category: "food", products: [], services: [] },
    ]);

    assert.ok(problems.some((problem) => problem.includes("duplicate business")));
    assert.ok(problems.some((problem) => problem.includes("duplicate id")));
    assert.ok(problems.some((problem) => problem.includes("invalid price")));
    assert.ok(problems.some((problem) => problem.includes("empty catalog entry")));
  });

  it("reports duplicate product names inside a business", () => {
    const problems = catalogProblems([
      {
        businessName: "A",
        category: "food",
        products: [
          { id: "seed-a-uno", name: "Taco", description: "Uno", price: 1000 },
          { id: "seed-a-dos", name: "Taco", description: "Dos", price: 1000 },
          { id: "seed-a-tres", name: "Agua", description: "Tres", price: 1000 },
        ],
        services: [],
      },
    ]);

    assert.ok(problems.some((problem) => problem.includes("duplicate product name")));
  });
});

describe("tradesProblems", () => {
  it("requires quote-required services to explain the quote", () => {
    const problems = tradesProblems([
      {
        ...MINI_TRADES[0],
        services: [
          MINI_TRADES[0].services[0],
          {
            ...MINI_TRADES[0].services[1],
            description: "Sin precio definido.",
          },
        ],
      },
    ]);

    assert.ok(problems.some((problem) => problem.includes("must say cotizar")));
  });

  it("rejects an invalid phone and address", () => {
    const problems = tradesProblems([
      {
        ...MINI_TRADES[0],
        phone: "4871000001",
        address: "Sin número",
      },
    ]);

    assert.ok(problems.some((problem) => problem.includes("invalid phone")));
    assert.ok(problems.some((problem) => problem.includes("invalid address")));
  });
});

describe("buildSeedSql", () => {
  const lookup = miniLookup();
  const sql = buildSeedSql(MINI_CATALOG, {
    normalization: MINI_NORMALIZATION,
    trades: MINI_TRADES,
    lookup,
  });

  it("upserts products, services, trades and normalization without deleting", () => {
    assert.match(sql, /INSERT INTO products/);
    assert.match(sql, /INSERT INTO services/);
    assert.match(sql, /INSERT INTO accounts/);
    assert.match(sql, /INSERT INTO subscriptions/);
    assert.match(sql, /INSERT INTO businesses/);
    assert.match(sql, /INSERT INTO hours/);
    assert.match(sql, /INSERT INTO work_entries/);
    assert.match(sql, /UPDATE businesses/);
    assert.match(sql, /ON CONFLICT\(id\) DO UPDATE/);
    assert.doesNotMatch(sql, /DELETE/i);
    assert.doesNotMatch(sql, /DROP/i);
  });

  it("uses fixed epoch seconds and no-op guards", () => {
    assert.match(sql, /1796850000/);
    assert.match(sql, /products\.business_id IS NOT excluded\.business_id/);
    assert.match(sql, /services\.base_price IS NOT excluded\.base_price/);
    assert.match(sql, /subscriptions\.status IS NOT excluded\.status/);
  });

  it("keeps quote-required services at NULL and says cotizar", () => {
    assert.match(sql, /'Servicio a cotizar'/);
    assert.match(sql, /Precio a cotizar según diagnóstico y material/);
    assert.match(sql, /NULL, 1796850000, 1796850000/);
  });

  it("syncs normalized vocabulary terms for seeded businesses", () => {
    assert.match(sql, /INSERT INTO support_vocabulary_terms/);
    assert.match(sql, /'taco'/);
    assert.match(sql, /'queso'/);
    assert.match(sql, /'keso'/);
    assert.match(sql, /'servicio'/);
    assert.match(sql, /'servikio'/);
    assert.match(sql, /ON CONFLICT\(business_id, term\) DO UPDATE/);
    assert.match(sql, /b\.name = 'Demo Food'/);
    assert.match(sql, /b\.id = 'seed-biz-demo'/);
  });

  it("escapes single quotes in names and descriptions", () => {
    const escaped = buildSeedSql([
      {
        businessName: "Negocio O'Higgins",
        category: "food",
        products: [
          {
            id: "seed-negocio-o-higgins-producto",
            name: "Producto O'Higgins",
            description: "Descripción con 'comillas'",
            price: 1000,
          },
          {
            id: "seed-negocio-o-higgins-segundo",
            name: "Segundo",
            description: "Descripción",
            price: 1000,
          },
          {
            id: "seed-negocio-o-higgins-tercero",
            name: "Tercero",
            description: "Descripción",
            price: 1000,
          },
        ],
        services: [],
      },
    ]);

    assert.match(escaped, /'Negocio O''Higgins'/);
    assert.match(escaped, /'Producto O''Higgins'/);
    assert.match(escaped, /'Descripción con ''comillas'''/);
  });
});

describe("buildMediaEntries", () => {
  const lookup = miniLookup();

  const entries = buildMediaEntries({
    images: MINI_IMAGES,
    lookup,
    trades: MINI_TRADES,
    requireAssets: false,
  });

  it("builds deterministic media keys for products, work and flyers", () => {
    assert.equal(entries.media.length, 5);
    assert.equal(entries.photos.length, 4);
    assert.equal(entries.flyers.length, 1);

    const product = entries.media.find(
      (row) => row.kind === "product-photo" && row.businessId === "biz-food",
    );
    const work = entries.media.find(
      (row) => row.kind === "product-photo" && row.businessId === "seed-biz-demo",
    );
    const flyer = entries.media.find((row) => row.kind === "flyer");

    assert.match(
      product?.r2Key ?? "",
      /^media\/v1\/acc-food\/businesses\/biz-food\/product-photo\/[0-9a-f-]+\.jpg$/,
    );
    assert.match(
      work?.r2Key ?? "",
      /^media\/v1\/dev-trade-demo\/businesses\/seed-biz-demo\/product-photo\/[0-9a-f-]+\.jpg$/,
    );
    assert.match(
      flyer?.r2Key ?? "",
      /^media\/v1\/dev-trade-demo\/businesses\/seed-biz-demo\/flyer\/[0-9a-f-]+\.jpg$/,
    );
  });

  it("links product photos to products and work photos to work entries", () => {
    const productPhoto = entries.photos.find((row) => row.kind === "product");
    const workPhoto = entries.photos.find((row) => row.kind === "work");

    assert.equal(productPhoto?.productId, "seed-demo-food-taco");
    assert.equal(productPhoto?.workEntryId, null);
    assert.equal(workPhoto?.workEntryId, "seed-work-demo-fixed");
    assert.equal(workPhoto?.productId, null);
  });

  it("is deterministic across runs", () => {
    const second = buildMediaEntries({
      images: MINI_IMAGES,
      lookup,
      trades: MINI_TRADES,
      requireAssets: false,
    });

    assert.deepEqual(second, entries);
  });

  it("links variant photos to their base product and work entry with unique media keys", () => {
    const variantImages = {
      products: [
        MINI_IMAGES.products[0],
        {
          ...MINI_IMAGES.products[0],
          id: "seed-demo-food-taco-2",
          productId: "seed-demo-food-taco",
          variant: 2,
          assetPath: ".dev/seed-assets/products/seed-demo-food-taco-2.jpg",
        },
      ],
      work: [
        MINI_IMAGES.work[0],
        {
          ...MINI_IMAGES.work[0],
          id: "seed-work-demo-fixed-2",
          workEntryId: "seed-work-demo-fixed",
          variant: 2,
          assetPath: ".dev/seed-assets/work/seed-work-demo-fixed-2.jpg",
        },
      ],
      flyers: [],
    };

    const variantEntries = buildMediaEntries({
      images: variantImages,
      lookup,
      trades: MINI_TRADES,
      requireAssets: false,
    });

    const productPhotos = variantEntries.photos.filter((row) => row.kind === "product");

    const workPhotos = variantEntries.photos.filter((row) => row.kind === "work");

    assert.equal(productPhotos.length, 2);
    assert.deepEqual(
      productPhotos.map((row) => row.productId),
      ["seed-demo-food-taco", "seed-demo-food-taco"],
    );
    assert.notEqual(productPhotos[0]?.mediaId, productPhotos[1]?.mediaId);
    assert.deepEqual(
      workPhotos.map((row) => row.workEntryId),
      ["seed-work-demo-fixed", "seed-work-demo-fixed"],
    );
    assert.notEqual(workPhotos[0]?.mediaId, workPhotos[1]?.mediaId);
    assert.equal(new Set(variantEntries.media.map((row) => row.r2Key)).size, 4);
  });
});

describe("buildMediaSql", () => {
  const lookup = miniLookup();

  const entries = buildMediaEntries({
    images: MINI_IMAGES,
    lookup,
    trades: MINI_TRADES,
    requireAssets: false,
  });

  const sql = buildMediaSql(entries);

  it("inserts media, flyers and photos without deleting", () => {
    assert.match(sql, /INSERT INTO media/);
    assert.match(sql, /INSERT INTO flyers/);
    assert.match(sql, /INSERT INTO photos/);
    assert.match(sql, /ON CONFLICT\(id\) DO UPDATE/);
    assert.doesNotMatch(sql, /DELETE/i);
    assert.doesNotMatch(sql, /DROP/i);
  });
});

describe("applyLocalDatabase", () => {
  it("writes the data and media SQL once and is a no-op on the second run", () => {
    const db = miniDatabase();

    const lookup = buildLookup(
      [{ id: "biz-food", name: "Demo Food", account_id: "acc-food" }],
      [],
      [],
      [],
    );

    const dataSql = buildSeedSql(MINI_CATALOG, {
      normalization: MINI_NORMALIZATION,
      trades: MINI_TRADES,
      lookup,
    });

    const media = buildMediaEntries({
      images: MINI_IMAGES,
      lookup,
      trades: MINI_TRADES,
      requireAssets: false,
    });

    const sql = `${dataSql}\n\n${buildMediaSql(media)}`;

    applyLocalDatabase(db, sql);

    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM products").get().n, 3);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM services").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM work_entries").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM media").get().n, 5);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM flyers").get().n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM photos").get().n, 4);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM subscriptions").get().n, 1);

    const before = Number(db.prepare("SELECT total_changes() AS n").get().n);

    applyLocalDatabase(db, sql);

    const after = Number(db.prepare("SELECT total_changes() AS n").get().n);

    assert.equal(after, before);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM products").get().n, 3);
    db.close();
  });
});

describe("preflightProblems", () => {
  it("reports a missing catalog business", () => {
    const problems = preflightProblems(buildLookup([]), MINI_IMAGES);

    assert.ok(
      problems.some((problem) => problem.includes("missing business: Comida Casera Riquísima")),
    );
    assert.ok(problems.some((problem) => problem.includes("missing product business: Demo Food")));
  });
});
