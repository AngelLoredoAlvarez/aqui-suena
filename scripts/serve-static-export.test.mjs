import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import {
  cacheHeadersFor,
  contentTypeFor,
  createStaticHandler,
  DEFAULT_HEADERS_FILE,
  DEFAULT_ROOT,
  DEFAULT_STATIC_PORT,
  parseHeadersFile,
  resolveStaticFile,
  startStaticServer,
} from "./serve-static-export.mjs";

const HEADERS = `/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/landing-preview.webp
  Cache-Control: public, max-age=86400
`;

describe("parseHeadersFile", () => {
  it("reads one rule per pattern with its indented headers", () => {
    assert.deepEqual(parseHeadersFile(HEADERS), [
      {
        pattern: "/_next/static/*",
        headers: { "Cache-Control": "public, max-age=31536000, immutable" },
      },
      { pattern: "/landing-preview.webp", headers: { "Cache-Control": "public, max-age=86400" } },
    ]);
  });

  it("ignores blank lines and malformed entries", () => {
    assert.deepEqual(parseHeadersFile("\n  Cache-Control: orphan\n/icon.png\n  Cache-Control\n"), [
      { pattern: "/icon.png", headers: {} },
    ]);
  });
});

describe("cacheHeadersFor", () => {
  const rules = parseHeadersFile(HEADERS);

  it("matches prefix patterns and exact paths", () => {
    assert.equal(
      cacheHeadersFor("/_next/static/chunks/app.js", rules)["Cache-Control"],
      "public, max-age=31536000, immutable",
    );
    assert.equal(
      cacheHeadersFor("/landing-preview.webp", rules)["Cache-Control"],
      "public, max-age=86400",
    );
    assert.deepEqual(cacheHeadersFor("/index.html", rules), {});
  });
});

describe("contentTypeFor", () => {
  it("maps the export asset types", () => {
    assert.equal(contentTypeFor("index.html"), "text/html; charset=utf-8");
    assert.equal(contentTypeFor("chunk.JS"), "text/javascript; charset=utf-8");
    assert.equal(contentTypeFor("landing-preview.webp"), "image/webp");
    assert.equal(contentTypeFor("stream.m4a"), "audio/mp4");
    assert.equal(contentTypeFor("unknown.bin"), "application/octet-stream");
  });
});

describe("resolveStaticFile", () => {
  let root;

  before(() => {
    root = mkdtempSync(join(tmpdir(), "static-export-"));
    mkdirSync(join(root, "_next", "static", "chunks"), { recursive: true });
    mkdirSync(join(root, "owner"), { recursive: true });
    writeFileSync(join(root, "index.html"), "<html></html>");
    writeFileSync(join(root, "owner", "index.html"), "<html>owner</html>");
    writeFileSync(join(root, "owner", "plan.html"), "<html>plan</html>");
    writeFileSync(join(root, "_next", "static", "chunks", "app.js"), "console.log(1)");
  });

  after(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("resolves a directory index and a direct file", () => {
    assert.equal(resolveStaticFile(root, "/"), join(root, "index.html"));
    assert.equal(resolveStaticFile(root, "/owner"), join(root, "owner", "index.html"));
    assert.equal(resolveStaticFile(root, "/owner/"), join(root, "owner", "index.html"));
    assert.equal(
      resolveStaticFile(root, "/_next/static/chunks/app.js?v=1"),
      join(root, "_next", "static", "chunks", "app.js"),
    );
  });

  it("falls back to the .html file for a rewrite-free route", () => {
    assert.equal(resolveStaticFile(root, "/owner/plan"), join(root, "owner", "plan.html"));
  });

  it("returns null for missing files and path traversal attempts", () => {
    assert.equal(resolveStaticFile(root, "/missing"), null);
    assert.equal(resolveStaticFile(root, "/../../etc/passwd"), null);
    assert.equal(resolveStaticFile(root, "/%2e%2e/%2e%2e/etc/passwd"), null);
    assert.equal(resolveStaticFile(root, "/%E0%A4%A"), null);
  });
});

describe("static export server", () => {
  let root;
  let server;
  let base;

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "static-export-srv-"));
    writeFileSync(join(root, "index.html"), "<html><body>landing</body></html>");
    writeFileSync(join(root, "font.woff2"), Buffer.from([0, 1, 2, 3]));
    mkdirSync(join(root, "_next", "static"), { recursive: true });
    writeFileSync(join(root, "_next", "static", "app.js"), "console.log('chunk')");

    server = await startStaticServer({ port: 0, root, headersFile: join(root, "missing.id") });
    const address = server.address();
    base = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server?.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("serves the index with HTML content type", async () => {
    const response = await fetch(`${base}/`);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(await response.text(), "<html><body>landing</body></html>");
  });

  it("gzips compressible assets when the client accepts gzip", async () => {
    const response = await fetch(`${base}/_next/static/app.js`, {
      headers: { "accept-encoding": "gzip" },
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-encoding"), "gzip");
    assert.equal(response.headers.get("vary"), "Accept-Encoding");
    assert.match(await response.text(), /console\.log\('chunk'\)/u);
  });

  it("leaves binary assets uncompressed", async () => {
    const response = await fetch(`${base}/font.woff2`, {
      headers: { "accept-encoding": "gzip" },
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-encoding"), null);
  });

  it("answers 404 for unknown routes", async () => {
    const response = await fetch(`${base}/missing`);

    assert.equal(response.status, 404);
    assert.equal(await response.text(), "not found");
  });

  it("applies the cache rules from the headers file", async () => {
    const rules = parseHeadersFile(HEADERS);
    const handler = createStaticHandler({ root, rules });
    const headers = {};

    await new Promise((resolveCall) => {
      const request = { url: "/_next/static/app.js", headers: {} };
      const response = {
        writeHead(_status, values) {
          Object.assign(headers, values);
        },
        end() {
          resolveCall();
        },
      };

      handler(request, response);
    });

    assert.equal(headers["Cache-Control"], "public, max-age=31536000, immutable");
  });
});

describe("server defaults", () => {
  it("points at the web static export and its headers file", () => {
    assert.match(DEFAULT_ROOT, /apps[\\/]web[\\/]out$/u);
    assert.match(DEFAULT_HEADERS_FILE, /apps[\\/]web[\\/]public[\\/]_headers$/u);
    assert.equal(DEFAULT_STATIC_PORT, 4173);
  });
});
