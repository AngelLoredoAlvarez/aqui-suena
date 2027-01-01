// Serves the web static export (`apps/web/out`) the way the deployed Worker
// does: gzip for compressible assets and the cache rules declared in
// `apps/web/public/_headers`. Used by the deferred-hydration Playwright config
// because `next start` serves the server build, where the landing deferral
// transform does not exist.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const repoRoot = resolve(import.meta.dirname, "..");

export const DEFAULT_ROOT = resolve(repoRoot, "apps/web/out");
export const DEFAULT_HEADERS_FILE = resolve(repoRoot, "apps/web/public/_headers");
export const DEFAULT_STATIC_PORT = 4173;

const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".m4a": "audio/mp4",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

const COMPRESSIBLE = new Set([".css", ".html", ".js", ".json", ".map", ".svg", ".txt"]);

export function contentTypeFor(filePath) {
  return CONTENT_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}

export function parseHeadersFile(text) {
  const rules = [];
  let current = null;

  for (const line of text.split(/\r?\n/u)) {
    if (line.trim().length === 0) {
      continue;
    }

    if (!/^\s/u.test(line)) {
      current = { pattern: line.trim(), headers: {} };
      rules.push(current);
      continue;
    }

    const separator = line.indexOf(":");

    if (current === null || separator === -1) {
      continue;
    }

    current.headers[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }

  return rules;
}

export function cacheHeadersFor(requestPath, rules) {
  const headers = {};

  for (const rule of rules) {
    const matches = rule.pattern.endsWith("*")
      ? requestPath.startsWith(rule.pattern.slice(0, -1))
      : requestPath === rule.pattern;

    if (matches) {
      Object.assign(headers, rule.headers);
    }
  }

  return headers;
}

function insideRoot(root, candidate) {
  return candidate === root || candidate.startsWith(`${root}${sep}`);
}

export function resolveStaticFile(root, requestUrl) {
  const rawPath = (requestUrl ?? "/").split("?")[0] ?? "/";
  let decoded;

  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }

  const trimmed = decoded.replace(/\/+$/u, "");
  const relative = trimmed.length === 0 ? "index.html" : `.${trimmed}`;
  const direct = resolve(root, relative);

  if (!insideRoot(root, direct)) {
    return null;
  }

  const candidates =
    trimmed.length === 0 ? [direct] : [direct, `${direct}.html`, resolve(direct, "index.html")];

  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

export function createStaticHandler({ root = DEFAULT_ROOT, rules = [], compress = true } = {}) {
  return (request, response) => {
    const requestPath = (request.url ?? "/").split("?")[0] ?? "/";
    const file = resolveStaticFile(root, request.url);

    if (file === null) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("not found");
      return;
    }

    const body = readFileSync(file);
    const extension = extname(file).toLowerCase();
    const acceptsGzip = (request.headers["accept-encoding"] ?? "").includes("gzip");
    const headers = {
      "content-type": contentTypeFor(file),
      ...cacheHeadersFor(requestPath, rules),
    };

    if (compress && acceptsGzip && COMPRESSIBLE.has(extension)) {
      headers["content-encoding"] = "gzip";
      headers.vary = "Accept-Encoding";
      response.writeHead(200, headers);
      response.end(gzipSync(body));
      return;
    }

    response.writeHead(200, headers);
    response.end(body);
  };
}

export function startStaticServer({
  port = DEFAULT_STATIC_PORT,
  root = DEFAULT_ROOT,
  headersFile = DEFAULT_HEADERS_FILE,
  compress = true,
} = {}) {
  const rules = existsSync(headersFile) ? parseHeadersFile(readFileSync(headersFile, "utf8")) : [];
  const server = createServer(createStaticHandler({ root, rules, compress }));

  return new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(port, () => resolveListen(server));
  });
}

function isInvokedDirectly() {
  return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  const portIndex = process.argv.indexOf("--port");
  const port = portIndex === -1 ? DEFAULT_STATIC_PORT : Number(process.argv[portIndex + 1]);

  const server = await startStaticServer({ port });
  const address = server.address();

  console.log(
    `serving ${DEFAULT_ROOT} on http://localhost:${typeof address === "object" && address !== null ? address.port : port}`,
  );
}
