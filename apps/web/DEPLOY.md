# Deploying the web app to Cloudflare Workers

The web app is a multi-route static export (`/`, `/search`, `/assistant`,
`/business`, `/business/products`, `/business/services`, `/product`, `/service`,
`/menu`, `/report`, `/login`, `/register`, `/verify-email`, `/forgot-password`,
`/recovery-sent`, `/reset-password`, `/password-updated`): it has no server
routes and does its data work in the browser. It is built as a static export
(`output: "export"`, enabled with `STATIC_EXPORT=1`) and served by an
asset-only Cloudflare Worker (`apps/web/wrangler.jsonc`, no `main` script):
static asset requests are free and the Worker has no runtime variables or
secrets. The routes call the API Worker over tRPC (player, directory, ads and
support procedures) and fetch audio through the `/stream` proxy, so the API
Worker URL must be baked into the export at build time.

The staging Worker is `aqui-suena-staging` and its origin is
`https://aqui-suena-staging.17labs.workers.dev`. Production web will use the
reserved name `aqui-suena` when it is created.

## Prerequisites

1. The API Worker is deployed and you know its URL (see
   `packages/api/DEPLOY.md`).
2. `wrangler` is authenticated once. It is a root devDependency, so
   `pnpm install` already provides it — only the login is manual:

   ```bash
   pnpm exec wrangler login
   ```

3. For staging builds locally, Infisical is authenticated
   (`pnpm exec infisical login`) so the build can read the staging secrets.

### Build-time variables

`NEXT_PUBLIC_*` values are inlined into the static bundle, so changing one
requires a rebuild. These variables are build-time only; they are not Worker
runtime variables or secrets.

| Variable                        | Staging value / source                              |
| ------------------------------- | --------------------------------------------------- |
| `STATIC_EXPORT`                 | `1` (set by the deploy script and Workers Builds)   |
| `NEXT_PUBLIC_API_BASE_URL`      | `https://aqui-suena-api-staging.17labs.workers.dev` |
| `NEXT_PUBLIC_SUPABASE_URL`      | Infisical `staging` (Workers Builds build variable) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Infisical `staging` (Workers Builds build variable) |

Keep the Workers Builds build variables in sync with the same values in
Infisical `staging`. Build variables are available only to the build, deploy
and Preview commands in CI; setting a value in Workers Builds does not give the
deployed Worker a runtime binding.

## Deploy locally

```bash
pnpm deploy:web
```

The script loads Infisical `staging` automatically when `NEXT_PUBLIC_API_BASE_URL`
is not already set. To run it explicitly under Infisical:

```bash
pnpm exec infisical run --env staging -- pnpm deploy:web
```

It builds the static export with `STATIC_EXPORT=1` and
`NEXT_PUBLIC_API_BASE_URL` baked in, then runs `wrangler deploy` from
`apps/web` with `apps/web/wrangler.jsonc`. The config serves
`assets.directory: "./out"` with `html_handling: "auto-trailing-slash"` (matching
Next's exported `.html` routes) and `not_found_handling: "404-page"`.

The web build runs `scripts/generate-landing-preview.mjs` before `next build`,
then `scripts/prune-static-export.mjs` and `scripts/defer-landing-hydration.mjs`
after it, and finally `generate-landing-preview.mjs --clean`. For static exports
with an absolute API base URL the generator fetches `ads.carousel` and the
first flyer, writes a 480 px WebP (JPEG fallback) same-origin preview plus a
manifest (preview plus first ad for SSR initial data) that the landing page
reads, and cleans both files from the source tree once the export has copied
the preview. `defer-landing-hydration.mjs` rewrites `out/index.html` so the
server-rendered mobile landing (inside `.landing-static-shell--mobile` with the
desktop/tablet skeleton in `--desktop`) stays static: Next chunks and the
inline RSC/Turbopack payloads load on the first mobile gesture or after a 5 s
fallback (desktop/tablet hydrate on `DOMContentLoaded`) and the first queued
click is replayed after hydration. The build needs outbound access to the API
URL; a failed fetch or encoder skips the preview without failing the build,
and the landing keeps its client-side early-ads bootstrap.
`apps/web/public/_headers` is copied to the export root and configures Workers
static-asset cache headers (immutable hashed `/_next/static/*`, one-day test
streams and root icons).

`pnpm build:desktop:web` still uses the same static export for the Tauri bundle;
do not add route handlers under `apps/web/app`.

## Workers Builds

The staging Worker is connected to `AngelLoredoAlvarez/aqui-suena` in Workers
Builds. Production branch `main`; non-production branches run preview builds.

- Root directory: `/`
- Build command: `pnpm --filter web build`
- Deploy command: `pnpm exec wrangler deploy --config apps/web/wrangler.jsonc`
- Preview command: `pnpm exec wrangler preview --config apps/web/wrangler.jsonc`
- Build variables: `STATIC_EXPORT=1`,
  `NEXT_PUBLIC_API_BASE_URL=https://aqui-suena-api-staging.17labs.workers.dev`,
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Preview builds: enabled for branches other than `main`

The Worker name in `apps/web/wrangler.jsonc` must match the Worker name in the
Cloudflare dashboard (`aqui-suena-staging`). Build settings live in Workers
Builds, not in the Wrangler config; configure them under **Settings** > **Build**
or through the Builds API with a user-owned API token that has **Workers Builds
Configuration** (edit) and **Workers Scripts** (read). The Wrangler OAuth login
does not include the Builds Configuration scope.

Free plan limits: 3,000 build minutes per month, one concurrent build, a
20-minute build timeout, and 90-day build and log retention. No paid features
are enabled.

## Workers Previews

`apps/web/wrangler.jsonc` enables Worker Previews with `preview_urls: true` and
an empty `previews` block (the Worker is asset-only and has no Preview-specific
runtime settings or bindings). Preview builds are enabled in Workers Builds for
non-`main` branches; pushes to those branches create or update a Preview without
changing production.

- Preview URL: `<preview-name>-aqui-suena-staging.17labs.workers.dev`
- Deployment URL: `<deployment-id>-aqui-suena-staging.17labs.workers.dev`

`<preview-name>` defaults to the git branch name. `*.workers.dev` Preview URLs
include `X-Robots-Tag: noindex`; they are public by default, so protect private
content with Cloudflare Access if needed. Free plan limits: 100 Previews per
Worker and 100 deployments per Preview; Cloudflare deletes the oldest Preview or
deployment automatically.

Previews serve the same staging static assets and call the staging API and
upload media to the staging R2 bucket. The staging API Worker
`ALLOWED_ORIGINS` and `packages/api/r2-cors.json` allow the one-wildcard origin
`https://*-aqui-suena-staging.17labs.workers.dev`, and the Supabase Auth
redirect allow list includes the matching preview callback.

## CORS

The API Worker refuses requests from an unknown `Origin` with 403. The staging
allowlist in `packages/api/wrangler.toml` includes the staging Worker origin
and its Preview wildcard, as well as the local web and Tauri origins. Keep the
defaults and update both staging files if the Worker name or `workers.dev`
subdomain changes:

- `packages/api/wrangler.toml` `[env.staging.vars]` `ALLOWED_ORIGINS` — redeploy
  with `pnpm --filter @aqui-suena/api exec wrangler deploy --env staging`.
- `packages/api/r2-cors.json` — apply with
  `pnpm --filter @aqui-suena/api exec wrangler r2 bucket cors set aqui-suena-r2-staging --file r2-cors.json`.
