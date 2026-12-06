import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(import.meta.dirname, "..");
const API_DIR = resolve(REPO, "packages/api");
const STAGING_DB = "aqui-suena-db-staging";

export const SEED_CATALOG = [
  {
    businessName: "Comida Casera Riquísima",
    category: "food",
    products: [
      {
        id: "seed-comida-casera-riquisima-comida-corrida",
        name: "Comida corrida",
        description: "Sopa, guisado, arroz y tortillas",
        price: 8500,
      },
      {
        id: "seed-comida-casera-riquisima-enchiladas-verdes",
        name: "Enchiladas verdes",
        description: "Tortillas rellenas de pollo con salsa verde",
        price: 7500,
      },
      {
        id: "seed-comida-casera-riquisima-pollo-en-mole",
        name: "Pollo en mole",
        description: "Pollo bañado en mole poblano",
        price: 9500,
      },
    ],
    services: [],
  },
  {
    businessName: "Comida Casera con Sabor a Perú",
    category: "food",
    products: [
      {
        id: "seed-comida-peru-lomo-saltado",
        name: "Lomo saltado",
        description: "Res salteada con papas y arroz",
        price: 12000,
      },
      {
        id: "seed-comida-peru-arroz-con-pollo",
        name: "Arroz con pollo",
        description: "Arroz verde con pollo y ensalada",
        price: 10000,
      },
      {
        id: "seed-comida-peru-causa-limena",
        name: "Causa limeña",
        description: "Papa amarilla rellena de pollo",
        price: 8000,
      },
    ],
    services: [],
  },
  {
    businessName: "Desayunos La Estación",
    category: "food",
    products: [
      {
        id: "seed-desayunos-estacion-chilaquiles",
        name: "Chilaquiles verdes",
        description: "Con crema, queso y cebolla",
        price: 8500,
      },
      {
        id: "seed-desayunos-estacion-huevos-rancheros",
        name: "Huevos rancheros",
        description: "Con salsa roja y frijoles",
        price: 9000,
      },
      {
        id: "seed-desayunos-estacion-cafe-de-olla",
        name: "Café de olla",
        description: "Con canela y piloncillo",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "El Sazón de Ale",
    category: "food",
    products: [
      {
        id: "seed-sazon-ale-enchiladas-suizas",
        name: "Enchiladas suizas",
        description: "Con salsa verde, crema y queso gratinado",
        price: 9000,
      },
      {
        id: "seed-sazon-ale-tacos-dorados",
        name: "Tacos dorados",
        description: "Con lechuga, crema y salsa",
        price: 8000,
      },
      {
        id: "seed-sazon-ale-agua-fresca",
        name: "Agua fresca",
        description: "Sabor del día",
        price: 3000,
      },
    ],
    services: [],
  },
  {
    businessName: "El Sazón de Ale — Desayunos",
    category: "food",
    products: [
      {
        id: "seed-sazon-ale-desayunos-molletes",
        name: "Molletes",
        description: "Pan con frijoles, queso y pico de gallo",
        price: 6500,
      },
      {
        id: "seed-sazon-ale-desayunos-hot-cakes",
        name: "Hot cakes",
        description: "Con miel y mantequilla",
        price: 7000,
      },
      {
        id: "seed-sazon-ale-desayunos-licuado",
        name: "Licuado de plátano",
        description: "Con leche y avena",
        price: 4500,
      },
    ],
    services: [],
  },
  {
    businessName: "La Hojarasca",
    category: "food",
    products: [
      {
        id: "seed-hojarasca-ensalada-casa",
        name: "Ensalada de la casa",
        description: "Con pollo, verduras y aderezo",
        price: 9500,
      },
      {
        id: "seed-hojarasca-sandwich-pollo",
        name: "Sándwich de pollo",
        description: "Con pan artesanal y papas",
        price: 8500,
      },
      {
        id: "seed-hojarasca-jugo-verde",
        name: "Jugo verde",
        description: "Con nopal, piña y apio",
        price: 4000,
      },
    ],
    services: [],
  },
  {
    businessName: "Lonchería Sofía",
    category: "food",
    products: [
      {
        id: "seed-loncheria-sofia-torta-milanesa",
        name: "Torta de milanesa",
        description: "Con aguacate, queso y verduras",
        price: 7500,
      },
      {
        id: "seed-loncheria-sofia-sincronizada",
        name: "Sincronizada",
        description: "Tortilla con jamón y queso",
        price: 6000,
      },
      {
        id: "seed-loncheria-sofia-refresco",
        name: "Refresco",
        description: "Lata de 355 ml",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "Monchis Food",
    category: "food",
    products: [
      {
        id: "seed-monchis-hamburguesa",
        name: "Hamburguesa clásica",
        description: "Con carne, queso y papas",
        price: 11000,
      },
      {
        id: "seed-monchis-papas",
        name: "Papas a la francesa",
        description: "Porción individual",
        price: 4500,
      },
      {
        id: "seed-monchis-malteada",
        name: "Malteada",
        description: "Sabor chocolate o vainilla",
        price: 5500,
      },
    ],
    services: [],
  },
  {
    businessName: "Pollos Camperos El Gordo",
    category: "food",
    products: [
      {
        id: "seed-pollos-gordo-pollo-entero",
        name: "Pollo entero asado",
        description: "Con tortillas y salsa",
        price: 22000,
      },
      {
        id: "seed-pollos-gordo-medio-pollo",
        name: "Medio pollo asado",
        description: "Con tortillas y salsa",
        price: 12000,
      },
      {
        id: "seed-pollos-gordo-arroz",
        name: "Complemento de arroz",
        description: "Porción individual",
        price: 3000,
      },
    ],
    services: [],
  },
  {
    businessName: "Repostería La Dulce",
    category: "food",
    products: [
      {
        id: "seed-reposteria-dulce-pastel-chocolate",
        name: "Pastel de chocolate",
        description: "Pastel húmedo de chocolate",
        price: 25000,
      },
      {
        id: "seed-reposteria-dulce-concha-vainilla",
        name: "Concha de vainilla",
        description: "Concha esponjosa con costra de vainilla",
        price: 2500,
      },
      {
        id: "seed-reposteria-dulce-galletas-nuez",
        name: "Galletas de nuez",
        description: "Paquete de seis piezas",
        price: 6000,
      },
    ],
    services: [],
  },
  {
    businessName: 'Tacos "El Profe"',
    category: "food",
    products: [
      {
        id: "seed-tacos-profe-pastor",
        name: "Taco de pastor",
        description: "Con piña, cebolla y cilantro",
        price: 2500,
      },
      {
        id: "seed-tacos-profe-suadero",
        name: "Taco de suadero",
        description: "Con cebolla y cilantro",
        price: 2800,
      },
      {
        id: "seed-tacos-profe-quesadillas",
        name: "Orden de quesadillas",
        description: "Tres piezas con queso",
        price: 7000,
      },
    ],
    services: [],
  },
  {
    businessName: "Tamales Doña Alicia",
    category: "food",
    products: [
      {
        id: "seed-tamales-alicia-rajas",
        name: "Tamal de rajas",
        description: "Con queso y salsa verde",
        price: 2500,
      },
      {
        id: "seed-tamales-alicia-mole",
        name: "Tamal de mole",
        description: "Con pollo y mole",
        price: 2800,
      },
      {
        id: "seed-tamales-alicia-atole",
        name: "Atole de vainilla",
        description: "Vaso de 12 oz",
        price: 3000,
      },
    ],
    services: [],
  },
  {
    businessName: "Lavandería León",
    category: "trades",
    products: [],
    services: [
      {
        id: "seed-lavanderia-leon-lavado-kilo",
        name: "Lavado por kilo",
        description: "Ropa lavada y doblada",
        basePrice: 3500,
      },
      {
        id: "seed-lavanderia-leon-edredon",
        name: "Lavado de edredón",
        description: "Edredón matrimonial",
        basePrice: 12000,
      },
      {
        id: "seed-lavanderia-leon-planchado",
        name: "Planchado por pieza",
        description: "Camisa o blusa",
        basePrice: 2000,
      },
    ],
  },
];

export function parseArgs(argv) {
  let apply = false;
  let env = "staging";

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

    throw new Error(`unknown argument: ${String(arg)}`);
  }

  if (env !== "staging") {
    throw new Error("this seed is staging only; use --env staging");
  }

  return { apply, env };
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

    if (entry.products.length === 0 && entry.services.length === 0) {
      problems.push(`empty catalog entry: ${entry.businessName}`);
    }

    for (const product of entry.products) {
      if (!/^seed-[a-z0-9-]+$/.test(product.id)) {
        problems.push(`invalid id: ${product.id}`);
      }

      if (ids.has(product.id)) {
        problems.push(`duplicate id: ${product.id}`);
      }

      ids.add(product.id);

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

      if (
        service.basePrice !== null &&
        (!Number.isInteger(service.basePrice) || service.basePrice <= 0)
      ) {
        problems.push(`invalid price: ${service.id}`);
      }
    }
  }

  return problems;
}

function quote(value) {
  if (value === null) return "NULL";

  return `'${String(value).replaceAll("'", "''")}'`;
}

function nowSql() {
  return "CAST(strftime('%s','now') AS INTEGER)";
}

export function buildSeedSql(catalog) {
  const statements = [];

  for (const entry of catalog) {
    for (const product of entry.products) {
      statements.push(
        `INSERT INTO products (id, business_id, name, description, price, created_at)
SELECT ${quote(product.id)}, b.id, ${quote(product.name)}, ${quote(product.description)}, ${product.price}, ${nowSql()}
FROM businesses b
WHERE b.name = ${quote(entry.businessName)}
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  name = excluded.name,
  description = excluded.description,
  price = excluded.price;`,
      );
    }

    for (const service of entry.services) {
      statements.push(
        `INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at)
SELECT ${quote(service.id)}, b.id, ${quote(service.name)}, ${quote(service.description)}, ${service.basePrice ?? "NULL"}, ${nowSql()}, ${nowSql()}
FROM businesses b
WHERE b.name = ${quote(entry.businessName)}
ON CONFLICT(id) DO UPDATE SET
  business_id = excluded.business_id,
  name = excluded.name,
  description = excluded.description,
  base_price = excluded.base_price,
  updated_at = excluded.updated_at;`,
      );
    }
  }

  return statements.join("\n\n");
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
    throw new Error(`D1 query failed with exit ${result.status}: ${result.stderr ?? ""}`);
  }

  const parsed = JSON.parse(result.stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;

  return first?.results ?? [];
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const problems = catalogProblems(SEED_CATALOG);

  if (problems.length > 0) {
    console.error("Catalog seed is invalid:");

    for (const problem of problems) console.error(`- ${problem}`);

    process.exitCode = 1;

    return;
  }

  const sql = buildSeedSql(SEED_CATALOG);

  if (!args.apply) {
    console.log(sql);
    console.log(
      `\nDry run only. This would upsert ${SEED_CATALOG.flatMap((entry) => entry.products).length} products and ${SEED_CATALOG.flatMap((entry) => entry.services).length} services in staging.`,
    );
    console.log("Re-run with --apply to write to aqui-suena-db-staging.");

    return;
  }

  const file = join(tmpdir(), `aqui-suena-staging-catalog-${Date.now()}.sql`);

  writeFileSync(file, `${sql}\n`);

  const result = wrangler(
    ["d1", "execute", STAGING_DB, "--remote", "--env", "staging", "--file", file],
    { capture: true },
  );

  if (result.status !== 0) {
    throw new Error(`D1 seed failed with exit ${result.status}: ${result.stderr ?? ""}`);
  }

  process.stdout.write(result.stdout ?? "");

  const counts = query(
    "SELECT 'products' AS table_name, COUNT(*) AS rows FROM products WHERE id LIKE 'seed-%' UNION ALL SELECT 'services', COUNT(*) FROM services WHERE id LIKE 'seed-%'",
  );

  console.log("\nSeeded staging catalog rows:");
  console.table(counts);
}

const entryPoint = process.argv[1] === undefined ? "" : resolve(process.argv[1]);

if (entryPoint === fileURLToPath(import.meta.url)) {
  main();
}
