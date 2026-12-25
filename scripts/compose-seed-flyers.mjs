import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { flyerAssetPath, TRADES_CATALOG, workAssetPath } from "./seed-demo-data.mjs";

const REPO = resolve(import.meta.dirname, "..");
const ASSETS_DIR = resolve(REPO, ".dev", "staging-seed-assets");
const FLYERS_DIR = join(ASSETS_DIR, "flyers");

const PALETTES = {
  electrician: { accent: "#f59e0b", dark: "#1f2937" },
  plumber: { accent: "#0ea5e9", dark: "#0c4a6e" },
  carpenter: { accent: "#d97706", dark: "#451a03" },
  painter: { accent: "#14b8a6", dark: "#134e4a" },
  welder: { accent: "#f97316", dark: "#292524" },
  hvac: { accent: "#06b6d4", dark: "#164e63" },
};

const SUBCATEGORY_LABELS = {
  electrician: "Electricista",
  plumber: "Plomería",
  carpenter: "Carpintería",
  painter: "Pintura",
  welder: "Herrería",
  hvac: "Aire acondicionado",
};

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function money(cents) {
  if (cents === null) return "A cotizar";

  return `$${(cents / 100).toFixed(2)}`;
}

function clock(minute) {
  const hours = Math.floor(minute / 60);
  const minutes = minute % 60;

  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

function wrap(text, maxChars) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current.length === 0 ? word : `${current} ${word}`;

    if (candidate.length > maxChars && current.length > 0) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current.length > 0) lines.push(current);

  return lines;
}

function textBlock(lines, x, y, options) {
  const { size, weight = "400", fill = "#0f172a", lineHeight = Math.round(size * 1.25) } = options;

  return lines
    .map(
      (line, index) =>
        `<text x="${x}" y="${y + index * lineHeight}" font-family="DejaVu Sans" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapeXml(line)}</text>`,
    )
    .join("\n");
}

function serviceRows(services) {
  const rows = [];
  let y = 900;

  for (const service of services) {
    const lines = wrap(service.name, 34);
    const height = Math.max(1, lines.length) * 38 + 16;

    rows.push(
      textBlock(lines, 92, y, { size: 30, weight: "700", fill: "#0f172a", lineHeight: 38 }),
    );
    rows.push(
      `<text x="932" y="${y}" text-anchor="end" font-family="DejaVu Sans" font-size="30" font-weight="700" fill="#0f172a">${escapeXml(money(service.basePrice))}</text>`,
    );

    if (service.basePrice === null) {
      rows.push(
        `<text x="932" y="${y + 30}" text-anchor="end" font-family="DejaVu Sans" font-size="19" fill="#475569">según diagnóstico y material</text>`,
      );
    }

    y += height + 18;
  }

  return { rows: rows.join("\n"), nextY: y };
}

function flyerSvg(trade, heroBase64) {
  const palette = PALETTES[trade.palette] ?? PALETTES.electrician;
  const label = SUBCATEGORY_LABELS[trade.subcategory] ?? "Servicios";
  const { rows, nextY } = serviceRows(trade.services);
  const delivery = trade.delivery ? "Servicio a domicilio" : "Atención en taller";
  const hours = `Lun–Sáb ${clock(trade.hours.openMinute)}–${clock(trade.hours.closeMinute)}`;
  const addressLines = wrap(trade.address, 46);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536" viewBox="0 0 1024 1536">
  <defs>
    <linearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${palette.dark}" stop-opacity="0.05"/>
      <stop offset="1" stop-color="${palette.dark}" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1536" fill="#f8fafc"/>
  <image x="0" y="0" width="1024" height="700" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${heroBase64}"/>
  <rect x="0" y="0" width="1024" height="700" fill="url(#heroFade)"/>
  <rect x="0" y="640" width="1024" height="896" rx="44" fill="#f8fafc"/>
  <rect x="64" y="700" width="896" height="10" rx="5" fill="${palette.accent}"/>
  ${textBlock([trade.name], 64, 790, { size: 54, weight: "700" })}
  ${textBlock([`${label} · ${trade.tagline}`], 64, 838, { size: 27, fill: "#475569" })}
  <rect x="64" y="870" width="896" height="${Math.max(220, nextY - 870)}" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  ${rows}
  ${textBlock([hours], 64, 1240, { size: 28, weight: "700" })}
  ${textBlock([delivery], 64, 1280, { size: 26, fill: palette.dark })}
  ${textBlock([`Tel. ${trade.phone}`], 64, 1332, { size: 30, weight: "700" })}
  ${textBlock(addressLines, 64, 1378, { size: 24, fill: "#475569", lineHeight: 32 })}
  <rect x="64" y="1460" width="896" height="2" fill="#e2e8f0"/>
  ${textBlock(["Rioverde, San Luis Potosí"], 64, 1502, { size: 22, fill: "#64748b" })}
</svg>`;
}

function main() {
  mkdirSync(FLYERS_DIR, { recursive: true });

  for (const trade of TRADES_CATALOG) {
    const hero = workAssetPath(trade.services[0].workEntry.id);
    const heroPath = resolve(REPO, hero);

    if (!existsSync(heroPath)) {
      throw new Error(`missing hero image for ${trade.name}: ${hero}`);
    }

    const heroBase64 = readFileSync(heroPath).toString("base64");
    const svg = flyerSvg(trade, heroBase64);
    const target = resolve(REPO, flyerAssetPath(trade.businessId));
    const svgPath = target.replace(/\.jpg$/, ".svg");
    const pngPath = target.replace(/\.jpg$/, ".png");

    writeFileSync(svgPath, svg);
    execFileSync("rsvg-convert", ["-w", "1024", "-h", "1536", "-f", "png", "-o", pngPath, svgPath]);
    execFileSync("magick", [pngPath, "-strip", "-quality", "86", target]);

    if (statSync(target).size > 1_000_000) {
      execFileSync("magick", [pngPath, "-strip", "-quality", "72", target]);
    }

    console.log(`flyer: ${target} (${statSync(target).size} bytes)`);
  }
}

main();
