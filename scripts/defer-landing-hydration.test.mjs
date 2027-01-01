import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import {
  applyLandingHydrationDeferral,
  LANDING_DEFER_FALLBACK_MS,
  transformLandingHtml,
} from "./defer-landing-hydration.mjs";

const dirs = [];

function scratchDir() {
  const dir = mkdtempSync(path.join(tmpdir(), "defer-hydration-test-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  while (dirs.length > 0) {
    rmSync(dirs.pop(), { recursive: true, force: true });
  }
});

const PAGE = `<!DOCTYPE html><html><head><meta charSet="utf-8"/><link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/b.js"/><script src="/_next/static/chunks/a.js" async=""></script><script src="/_next/static/chunks/b.js" async=""></script><script src="/_next/static/chunks/legacy.js" noModule=""></script><script>self.__next_f.push([1,"payload"])</script><script>(globalThis["TURBOPACK"]=globalThis["TURBOPACK"]||[]).push({});</script><script>(function(){window.__payer=1})()</script></head><body><div id="root"></div></body></html>`;

describe("transformLandingHtml", () => {
  it("extracts the external Next scripts and injects the deferred loader", () => {
    const result = transformLandingHtml(PAGE);

    assert.deepEqual(result.scripts, ["/_next/static/chunks/a.js", "/_next/static/chunks/b.js"]);
    assert.equal(result.html.includes('<script src="/_next/static/chunks/a.js"'), false);
    assert.equal(result.html.includes('<script src="/_next/static/chunks/b.js" async'), false);
    assert.equal(result.html.includes("noModule="), true);
    assert.equal(result.html.includes('as="script"'), false);
    assert.equal(result.html.includes(JSON.stringify(result.scripts)), true);
    assert.equal(result.html.includes(String(LANDING_DEFER_FALLBACK_MS)), true);
    assert.equal(result.html.includes("pointerdown"), true);
    assert.equal(result.html.includes("aqui-suena:hydrated"), true);
    assert.equal(result.html.includes("window.__AQUI_SUENA_HYDRATED__"), true);
    assert.equal(result.html.indexOf("</head>") > result.html.indexOf("var srcs="), true);
    assert.equal(result.html.includes('data-aqui-deferred="1"'), true);
    assert.equal(result.html.includes("runDeferredInline"), true);
    assert.equal(result.html.includes("window.__payer=1"), true);
    assert.equal(
      result.html.includes('<script type="text/plain" data-aqui-deferred="1">self.__next_f.push'),
      true,
    );
    assert.equal(
      result.html.includes('data-aqui-deferred="1">(function(){window.__payer=1})()'),
      false,
    );
  });

  it("uses the requested fallback delay and mobile breakpoint", () => {
    const result = transformLandingHtml(PAGE, { fallbackMs: 1234, mobileMaxWidth: 600 });

    assert.equal(result.html.includes("var fallbackMs=1234"), true);
    assert.equal(result.html.includes("(max-width: 600px)"), true);
  });

  it("is a no-op when there are no external scripts or no head marker", () => {
    const inlineOnly = "<html><head><script>1</script></head><body></body></html>";
    assert.deepEqual(transformLandingHtml(inlineOnly), { html: inlineOnly, scripts: [] });

    const noHead = '<script src="/_next/static/chunks/a.js"></script>';
    assert.deepEqual(transformLandingHtml(noHead), { html: noHead, scripts: [] });
  });

  it("is idempotent once the scripts were extracted", () => {
    const first = transformLandingHtml(PAGE);
    const second = transformLandingHtml(first.html);

    assert.deepEqual(second.scripts, []);
    assert.equal(second.html, first.html);
  });
});

describe("applyLandingHydrationDeferral", () => {
  it("skips when the build is not a static export or the index is missing", () => {
    const dir = scratchDir();
    const indexPath = path.join(dir, "index.html");
    const manifestPath = path.join(dir, "manifest.json");
    writeFileSync(indexPath, PAGE);
    writeFileSync(manifestPath, "{}");

    assert.equal(
      applyLandingHydrationDeferral({ env: { STATIC_EXPORT: "0" }, indexPath, manifestPath })
        .status,
      "skipped",
    );
    assert.equal(
      applyLandingHydrationDeferral({
        env: { STATIC_EXPORT: "1" },
        indexPath: path.join(dir, "missing.html"),
        manifestPath,
      }).status,
      "skipped",
    );
    assert.equal(readFileSync(indexPath, "utf8"), PAGE);
  });

  it("fails when a static export has no preview manifest", () => {
    const dir = scratchDir();
    const indexPath = path.join(dir, "index.html");
    writeFileSync(indexPath, PAGE);

    assert.throws(
      () =>
        applyLandingHydrationDeferral({
          env: { STATIC_EXPORT: "1" },
          indexPath,
          manifestPath: path.join(dir, "missing.json"),
        }),
      /landing preview manifest/,
    );
    assert.equal(readFileSync(indexPath, "utf8"), PAGE);
  });

  it("fails when Next scripts are present but none could be deferred", () => {
    const dir = scratchDir();
    const indexPath = path.join(dir, "index.html");
    const manifestPath = path.join(dir, "manifest.json");
    writeFileSync(indexPath, '<script src="/_next/static/chunks/a.js"></script>');
    writeFileSync(manifestPath, "{}");

    assert.throws(
      () =>
        applyLandingHydrationDeferral({
          env: { STATIC_EXPORT: "1" },
          indexPath,
          manifestPath,
        }),
      /deferred none/,
    );
  });

  it("rewrites index.html when the preview manifest exists", () => {
    const dir = scratchDir();
    const indexPath = path.join(dir, "index.html");
    const manifestPath = path.join(dir, "manifest.json");
    writeFileSync(indexPath, PAGE);
    writeFileSync(manifestPath, "{}");

    const result = applyLandingHydrationDeferral({
      env: { STATIC_EXPORT: "1" },
      indexPath,
      manifestPath,
    });

    assert.equal(result.status, "deferred");
    assert.equal(result.scripts.length, 2);
    assert.equal(readFileSync(indexPath, "utf8").includes("var srcs="), true);
    assert.equal(existsSync(indexPath), true);
  });
});
