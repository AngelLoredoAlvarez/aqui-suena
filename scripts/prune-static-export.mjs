// Removes unreferenced metadata image copies from the static export.
// Next emits app/icon.png, app/apple-icon.png, app/favicon.ico and app/icon.svg
// at the export root and again under _next/static/media; HTML and RSC payloads
// reference the root paths, leaving the media copies as dead files.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEXT_EXTENSIONS = new Set([".html", ".txt", ".js", ".json", ".css"]);

function collectTextFiles(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const file = path.join(dir, entry);
    const stat = statSync(file);

    if (stat.isDirectory()) {
      collectTextFiles(file, files);
    } else if (TEXT_EXTENSIONS.has(path.extname(entry))) {
      files.push(file);
    }
  }

  return files;
}

export function pruneStaticExport(outDir) {
  const mediaDir = path.join(outDir, "_next/static/media");

  if (!existsSync(mediaDir)) {
    return [];
  }

  const text = collectTextFiles(outDir)
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");

  const removed = [];

  for (const name of readdirSync(mediaDir)) {
    const mediaFile = path.join(mediaDir, name);
    const extension = path.extname(name);
    const rootFile = path.join(outDir, `${name.slice(0, name.indexOf("."))}${extension}`);

    if (!existsSync(rootFile) || statSync(rootFile).size !== statSync(mediaFile).size) {
      continue;
    }

    if (readFileSync(rootFile).equals(readFileSync(mediaFile))) {
      if (!text.includes(`/_next/static/media/${name}`)) {
        rmSync(mediaFile);
        removed.push(name);
      }
    }
  }

  return removed;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";

if (invokedPath === fileURLToPath(import.meta.url)) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const removed = pruneStaticExport(path.join(repoRoot, "apps/web/out"));

  if (removed.length > 0) {
    console.log(`pruned unreferenced export media: ${removed.join(", ")}`);
  }
}
