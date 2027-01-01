import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import { pruneStaticExport } from "./prune-static-export.mjs";

const roots = [];

function fixture(files) {
  const root = mkdtempSync(path.join(os.tmpdir(), "prune-export-"));
  roots.push(root);

  for (const [relative, contents] of Object.entries(files)) {
    const target = path.join(root, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, contents);
  }

  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("pruneStaticExport", () => {
  it("removes unreferenced media copies that duplicate root metadata images", () => {
    const out = fixture({
      "icon.png": "png",
      "_next/static/media/icon.abc123.png": "png",
      "index.html": '<link rel="icon" href="/icon.png?icon.abc123.png">',
    });

    assert.deepEqual(pruneStaticExport(out), ["icon.abc123.png"]);
    assert.equal(existsSync(path.join(out, "icon.png")), true);
    assert.equal(existsSync(path.join(out, "_next/static/media/icon.abc123.png")), false);
  });

  it("keeps media files that the export references by path", () => {
    const out = fixture({
      "icon.png": "png",
      "_next/static/media/icon.abc123.png": "png",
      "index.html": '<img src="/_next/static/media/icon.abc123.png">',
    });

    assert.deepEqual(pruneStaticExport(out), []);
    assert.equal(existsSync(path.join(out, "_next/static/media/icon.abc123.png")), true);
  });

  it("keeps media files without an identical root copy or with a different body", () => {
    const out = fixture({
      "icon.png": "png",
      "_next/static/media/icon.abc123.png": "other",
      "_next/static/media/icon.different.png": "jpeg",
    });

    assert.deepEqual(pruneStaticExport(out), []);
    assert.equal(readFileSync(path.join(out, "icon.png"), "utf8"), "png");
  });

  it("is a no-op when there is no static export", () => {
    const root = fixture({ "index.html": "ok" });

    assert.deepEqual(pruneStaticExport(root), []);
  });

  it("matches a root metadata image whose name contains several dots", () => {
    const out = fixture({
      "apple.touch.icon.png": "png",
      "_next/static/media/apple.touch.icon.9f8e7d.png": "png",
      "index.html": '<link rel="icon" href="/apple.touch.icon.png">',
    });

    assert.deepEqual(pruneStaticExport(out), ["apple.touch.icon.9f8e7d.png"]);
    assert.equal(
      existsSync(path.join(out, "_next/static/media/apple.touch.icon.9f8e7d.png")),
      false,
    );
  });
});
