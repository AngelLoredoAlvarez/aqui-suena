<p align="center">
  <img src="docs/assets/icon.png" width="96" alt="Aquí Suena" />
</p>

<h1 align="center">Aquí Suena</h1>

<p align="center">
  <strong>Open-stream radio with autoplay + local business discovery.</strong><br />
  One shared UI across web, mobile and desktop, by <a href="https://github.com/AngelLoredoAlvarez">17Labs</a>.
</p>

<p align="center">
  <a href="https://aqui-suena-web-staging.pages.dev"><img alt="Live demo" src="https://img.shields.io/badge/LIVE_DEMO-staging-FF8A65?style=for-the-badge&logo=cloudflarepages&logoColor=white"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
  <img alt="Expo 58" src="https://img.shields.io/badge/Expo_58-000020?style=for-the-badge&logo=expo&logoColor=white">
  <img alt="Tauri" src="https://img.shields.io/badge/Tauri-24C8DB?style=for-the-badge&logo=tauri&logoColor=white">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white">
  <img alt="3,000+ tests" src="https://img.shields.io/badge/tests-3%2C000%2B-14B8A6?style=for-the-badge&logo=vitest&logoColor=white">
</p>

<p align="center">
  <a href="https://github.com/AngelLoredoAlvarez"><img src="docs/assets/17labs-mark.gif" width="150" alt="17Labs" /></a>
</p>

> [!TIP]
> **Live demo (staging):** https://aqui-suena-web-staging.pages.dev
>
> **Status:** in development. Staging only; there is no production deployment yet.

## 🎬 Demo

<a href="docs/assets/demo-landing.gif"><img src="docs/assets/demo-landing.gif" alt="Landing with the radio player, sponsored directory and ads carousel"></a>

|                                                                        🏪 Business detail                                                                        |                                                                          🤖 AI assistant                                                                           |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <a href="docs/assets/demo-business.gif"><img src="docs/assets/demo-business.gif" width="480" alt="Business detail with products, hours and contact actions"></a> | <a href="docs/assets/demo-assistant.gif"><img src="docs/assets/demo-assistant.gif" width="480" alt="AI assistant answering a question about a local business"></a> |

<sub>Click any demo to open it at full size.</sub>

## 📻 What it does

- 📻 **Radio player.** Autoplay of open streams with a mirror fallback. Playback keeps running while you browse the directory.
- 🏪 **Local business directory.** Listings with contact details, products, services, hours and promotional flyers. Search by name, category or product, with open/delivery filters and paid-plan-first ranking.
- 📣 **Ads carousel.** Sponsored flyers ranked by plan, with swipe gestures and a fullscreen viewer with zoom.
- 🤖 **AI assistant.** Answers questions about the registered businesses (what they sell, opening hours, prices, services) using the plan catalog, D1 directory and product data, D1 media and semantic catalog embeddings, FTS5 plus cosine retrieval and Workers AI, with guardrails, deterministic cards and a fail-closed neuron budget.
- 💳 **Plans and billing.** Three business plans, Conekta payments and CFDI 4.0 invoicing through a PAC (sandbox).

## 🤖 How the assistant works

1. Flyers, work photos and product photos are indexed per business (OCR and embeddings, D1 `media_insights` + FTS5 `media_insights_fts`). Visible products and businesses also get semantic catalog embeddings in D1 `support_catalog_embeddings`.
2. A question is routed to the right source: the directory (hours, open now, plan catalog, product search with typo tolerance and compound queries), the media evidence index, or the semantic catalog fallback when lexical product/directory search misses.
3. Retrieval is hybrid: FTS5 keyword search plus cosine similarity for media, and `0.6 * cosine + 0.4 * keyword coverage` with a threshold, top-K limit and deterministic tie-breaking for the semantic catalog; conversation follow-ups can reuse recent turns when enabled.
4. Directory and product answers are rendered deterministically from structured D1 data, without calling the model. Free-form answers go through the model, are validated afterwards (unsupported prices, phones and times are rejected or removed) and are formatted into plain-text blocks.
5. Low-confidence product, directory-product and validation fallback outcomes return an optional bounded `suggestions` list in `support.chat`, built deterministically with es/en labels from the visible vocabulary, category groups and visible matched candidates without AI calls or budget usage; the shared chat surface renders them below the latest assistant reply on web, tablet and native, sending the selected query on tap and hiding them when the next turn starts.
6. The optional learned-variant feedback loop (flag `supportLearnedVariants`, default off in code and enabled in staging) aggregates normalized unresolved and accepted-correction signals in D1 into a bounded lexicon with provisional thresholds, visibility validation, 24-hour/30-day retention and automatic stale purge, without consuming AI budget.
7. Scope gate, es-MX language policy, text and image moderation, report content and a fail-closed daily/monthly AI budget wrap the whole flow; semantic catalog matches only select structured candidates or filters and never invent facts.

Details: [`docs/specs/SPEC-support-chatbot.md`](docs/specs/SPEC-support-chatbot.md) and [`docs/specs/SPEC-support-media-context.md`](docs/specs/SPEC-support-media-context.md).

## 🏗️ Architecture at a glance

```mermaid
flowchart LR
  subgraph Clients
    W[Web · Next.js]
    M[Mobile · Expo]
    D[Desktop · Tauri]
  end
  UI[packages/ui · Tamagui + playback core]
  W --- UI
  M --- UI
  D --- UI
  W -->|tRPC| API[Hono API · Cloudflare Worker]
  M -->|tRPC| API
  D -->|tRPC| API
  API --> DB[(D1 / SQLite · Drizzle)]
  API --> R2[(R2 media)]
  API --> AI[(Vectorize + Workers AI)]
  API --> EXT[Conekta · PAC · Resend · Supabase]
```

## 🧰 Tech stack

| Area                 | Tools                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------- |
| 🧱 Monorepo          | Turborepo, pnpm                                                                         |
| 🖥️ Clients           | Next.js 16 (App Router), Expo SDK 58 (Expo Router), Tauri, React Native Web             |
| 🎨 UI                | Tamagui, shared `packages/ui` and `packages/player`                                     |
| 🔌 API               | tRPC, Hono, Valibot, ts-pattern                                                         |
| 🗄️ Data              | Cloudflare D1 (SQLite), Drizzle ORM, R2                                                 |
| 🧠 AI                | Workers AI, AI Gateway, optional Cloudflare Vectorize (plan catalog)                    |
| 🔐 Auth and services | Supabase, Conekta, Facturama (PAC sandbox), Resend                                      |
| ✅ Quality           | Biome, dependency-cruiser, Playwright e2e and unit suites, gitleaks, required CI checks |

## ✅ Quality gates

- ✅ More than 3,800 automated tests across the API, UI, mobile, web, db, player and config packages (plus 86 repository script tests).
- 🔒 `main` is protected: changes land through pull requests with `verify` and `scan` passing.
- 🧪 Typecheck, Biome, architecture rules (`pnpm arch`) and per-package coverage thresholds run in CI on every pull request.

## 🚧 Current scope

- ✅ **Built:** player, directory, search, ads carousel, assistant (guardrails, conversation context, media evidence, semantic catalog retrieval, low-confidence suggestions backend and chat UI, learned-variant feedback loop behind the `supportLearnedVariants` flag, default off in code and enabled in staging, and reply formatting), memberships with enforced entitlements, billing, CFDI, transactional email and authentication UI routes.
- 🚧 **Not built yet:** network signup/verification provider integration, owner portal, push notifications and offline handling.

## 🔐 Running it locally

Secrets are injected with Infisical and the variables are declared in `.env.schema`, so a full local run needs access to an Infisical project (or equivalent values for those variables). To explore the product without setting anything up, use the live demo above.

The rest of this README covers the commands, layout, deploys and conventions.

---

## ⚡ Quick path

1. Install: `pnpm install` (requires Node 24, see `.nvmrc`; pnpm 12.29.0)
2. Run everything: `pnpm dev` → API on :3001, web on :3000, Metro on :8081 and the desktop window. Add `--android` to open mobile on an emulator. If a service is already listening on its port, `pnpm dev` reuses it instead of restarting it; the desktop window still opens and waits for :3000 to answer (Ctrl-C stops only what this invocation started).
3. Run a single client: `pnpm dev:web`, `pnpm dev:mobile`, `pnpm dev:desktop` (this one starts its own web).
4. Verify: `pnpm build && pnpm typecheck && pnpm exec biome check .`

## 🗂️ Layout

| Path              | What lives there                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`        | Next.js 16 App Router + React Native Web                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `apps/mobile`     | Expo SDK 58 + Expo Router                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `apps/desktop`    | Tauri shell that wraps the web static export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `packages/config` | Canonical `tamagui.config` (tokens, themes, fonts, media) plus the shared breakpoint and canvas-width constants                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `packages/ui`     | Shared Tamagui provider + landing components (player card + station sheet, ads carousel, flyer lightbox viewer + zoom, optimized image, landing shell, support chat, business/product detail, report content, guest menu (phone screen, tablet/desktop dialog, controller, 17Labs card and shared Labs mark), i18n, state helpers) — no `next/link`, no web-only CSS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `packages/player` | Playback core (`usePlayer`, mirror fallback, error mapper) + desktop tray integration (menu model, sync, close-to-tray)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `packages/api`    | tRPC contract (radio, directory, search, ads, plans, subscriptions, billing and payments, media, account and support) + Hono backend (Node + Cloudflare Worker) + `/stream` proxy + transactional email (sender wired; subscription lifecycle, renewal reminders, payment pending/receipt and CFDI delivery are live; account welcome/verification wait on signup) + AI support chatbot (plan catalog, directory hours/open-now and weekday schedules, business profiles, product search with categories/typos/compound queries, media context, semantic catalog retrieval and admin backfill endpoints, guardrails, conversation context behind a flag, low-confidence suggestions, learned-variant feedback behind a flag enabled in staging, reply formatting; Vectorize plan RAG + AI Gateway optional)                                                                                                                                                                                                                                                                                                                                                                   |
| `packages/db`     | Drizzle schema (SQLite/D1: `stations`, `listen_sessions`, `accounts`, `account_preferences`, `plans`, `subscriptions` (with `grace_end`), `subscription_reminders`, `payments`, `payment_events`, `cfdi_invoices`, `businesses` (with `hidden_at`/`retained_until`, cascading directory children), `services`, `work_entries`, `products`, `photos`, `flyers`, `hours`, `media` (nullable business scope, unique object key), `media_insights` (per-image support context, FTS5 keyword index kept by the application), `support_vocabulary_terms` (D1 typo-tolerance index), `support_product_groups`/`support_product_group_terms` (data-driven category groups), `support_catalog_embeddings` (semantic catalog vectors), `support_feedback_events`/`support_suggestion_offers`/`support_learned_variants` (bounded learned-variant feedback with retention), `ai_usage` (daily AI budget counters), `assistant_stats` (daily assistant citation/impression counters), `content_reports` (report queue: target, reason, hashed IP and review state), `support_conversations` and `support_messages` (server-persisted chat context with hashed credentials and retention)) |

## 🛠️ Scripts

| Command                             | Effect                                                                                                                                                                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Everything: API on :3001, web on :3000, Metro on :8081 and the desktop window (`--android` opens the app on the emulator, `--emulator` only starts it). Reuses any service already listening on its port instead of restarting it. |
| `pnpm dev:web`                      | Web dev server                                                                                                                                                                                                                     |
| `pnpm dev:api`                      | API only, needed by web and desktop audio                                                                                                                                                                                          |
| `pnpm dev:desktop`                  | Desktop shell via Tauri dev (serves the web app on :3000)                                                                                                                                                                          |
| `pnpm dev:mobile`                   | Mobile via Expo Go                                                                                                                                                                                                                 |
| `pnpm dev:mobile:lan`               | Mobile via Expo Go with LAN IP injected (use when api/web already running)                                                                                                                                                         |
| `pnpm dev:mobile:android`           | Mobile on the Android emulator (boots an available AVD and opens the app; api/web must already be running)                                                                                                                         |
| `pnpm dev:mobile:build`             | Development build on the emulator, with lock-screen controls and background audio                                                                                                                                                  |
| `pnpm build:desktop:web`            | Static export of the web app for the Tauri bundle                                                                                                                                                                                  |
| `pnpm build:mobile:staging`         | Release Android APK pointing at the deployed backend (see `apps/mobile/STAGING.md`)                                                                                                                                                |
| `pnpm deploy:web`                   | Deploy the web static export to Cloudflare Pages                                                                                                                                                                                   |
| `pnpm deploy:api`                   | Bookmark, apply pending D1 migrations and deploy the API Worker (`--env production --yes` for prod)                                                                                                                                |
| `pnpm --filter desktop build`       | Packaged desktop app (Tauri; builds that export first)                                                                                                                                                                             |
| `pnpm build` / `test` / `typecheck` | Turbo pipelines across workspaces                                                                                                                                                                                                  |
| `pnpm lint`                         | `biome check --write .`                                                                                                                                                                                                            |
| `pnpm arch`                         | Dependency-cruiser architecture check                                                                                                                                                                                              |

## 📦 Dependency policy

Direct dependencies track their latest published release, except the packages an Expo SDK owns: those stay at the version declared in `expo/bundledNativeModules.json`, because bumping one of them forks the native module set away from the SDK. `scripts/expo-managed-versions.test.mjs` fails when a manifest or the shared catalog drifts from that pin, and `scripts/tauri-version-parity.test.mjs` fails when the Tauri CLI, the JS API and the Rust crate stop sharing one minor version. The pnpm pin is recorded in `package.json`, `README.md` and `pnpm-lock.yaml` together.

## 🎧 Mobile playback

`pnpm dev` does not start the emulator by default. To boot an available
emulator and open the app on it, run `pnpm dev -- --android` (or
`pnpm dev -- --emulator` to boot one and leave the app closed). The emulator
is reused if already running.

When several AVDs are installed, set `ANDROID_AVD=<name>` to pick one; with a
single AVD it is detected automatically, so the command stays machine-agnostic.

`--android` also opens the app when Metro was already running and gets reused:
the script tunnels `:8081` with `adb reverse` and deep-links Expo Go at the
server, since the reused Expo process never received `--android` itself.

Expo Go runs `expo-audio` for foreground playback, but it ships its own fixed Android manifest and cannot declare the `AudioControlsService` that lock-screen controls and background audio need. The driver detects that case and skips lock-screen activation, so Expo Go never logs a service binding failure.

Those two features need a development build: `pnpm dev:mobile:build` installs the app with the `expo-audio` config plugin applied, which declares the service. It starts its own Metro, so stop `pnpm dev` first, or pass `--no-bundler` when Metro is already running.

## 🖥️ Desktop packaging

Tauri embeds a **static export** of `apps/web` (`apps/web/out`), built by `pnpm build:desktop:web`. A static bundle has no backend of its own, so:

- the stream proxy lives in `packages/api`; the web server build keeps `/api/stream` working with a rewrite to it (`API_ORIGIN`, default `http://localhost:3001`);
- the packaged app bakes an absolute API base at build time: `NEXT_PUBLIC_API_BASE_URL`. Unset, the build warns and falls back to `http://localhost:3001`, which is a development artifact, not a release.

Because the export cannot host dynamic route handlers, `apps/web/app/**/route.ts` files would break packaging: backend work belongs in `packages/api`.

Both the dashboard build and the export compile from `apps/web`, and Next takes an exclusive lock on `.next`, so `pnpm build` orders them: `desktop#build` waits for `web#build`. The export runs last, which leaves `.next` holding the static export; run `pnpm --filter web build` if you need the server build there.

## ☁️ Deploys

| Target                       | Command                                                                                                                                         | Where                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Web (staging)                | `PAGES_PROJECT=aqui-suena-web-staging NEXT_PUBLIC_API_BASE_URL=https://aqui-suena-api-staging.angel-loredo-alvarez.workers.dev pnpm deploy:web` | Cloudflare Pages (`https://aqui-suena-web-staging.pages.dev`)                             |
| API / stream proxy (staging) | `pnpm --filter @aqui-suena/api run deploy` (with `--env staging`)                                                                               | Cloudflare Worker (`https://aqui-suena-api-staging.angel-loredo-alvarez.workers.dev`)     |
| Mobile staging               | `pnpm build:mobile:staging`                                                                                                                     | Local release APK for Android; EAS builds Android in the cloud and documents the iOS flow |

The web app builds as a static export with `NEXT_PUBLIC_API_BASE_URL` baked, so the browser calls the deployed Worker for audio. See `apps/web/DEPLOY.md`, `packages/api/DEPLOY.md`, and `apps/mobile/STAGING.md`.

## 🧭 Routes

Landing `/` is the player + sponsored directory shell + ads carousel on both
platforms, rendered from shared code. There are no station screens by product
decision: the player switches stations in place via its selector. The tablet/web
sidebar search is built: one term matches the business name, the free-text
category or a product, with category/open/delivery filters and paid-plan-first
ranking, and it keeps the last five searches locally under "Recientes" while the
empty field is focused. The mobile header search pill pushes `/search` on native
and web: category grid, recent searches, filters, results and the empty state,
with category taps browsing through `search.businesses`. Playback is provided
above the router on both apps, so the stream keeps running while the directory
is searched and returns untouched. Directory detail routes (`/business`,
`/product`), the assistant (`/assistant`), contact actions and report content
(`/report`) are built on web and mobile, and the landing links open them. The
header menu opens the phone menu screen (`/menu`) or the tablet/desktop dialog;
its report action routes to `/report`, and the tablet/web brand lockup returns
to the landing from any non-landing route. Authentication forms ship as shared UI on
web and mobile: `/login`, `/register`, `/verify-email`, `/forgot-password`,
`/recovery-sent`, `/reset-password` and `/password-updated` render the shared
header and the persistent player dock; credential submission remains a provider
seam (see `docs/specs/SPEC-auth-forms.md`). Their cards follow the design widths
per breakpoint (register pairs email and password on tablet) and stay centered
between the header and the player dock, which shares the header's centered
1440 px canvas and side margins. The Google and Facebook buttons center the badge and label as one group, the legal notice shrinks to one line on phones, and the auth scroll area uses the shared auto-hiding scrollbar. The menu's "Tengo un negocio" and "Iniciar sesión" actions navigate
to `/register` and `/login` on every surface (landing overlay, shared header
dialog and phone menu screen).

## 🚀 Web performance

The web landing ships a static export that starts its data and image work before hydration:

- An inline bootstrap runs only on `/`: it fetches `ads.carousel` and prefetches the first flyer, and the carousel query consumes that payload once. A failed or invalid payload falls back to a normal request.
- The root layout preconnects to the deployed API origin (plain and anonymous CORS) when `NEXT_PUBLIC_API_BASE_URL` is absolute.
- The first flyer requests `fetchpriority="high"`; adjacent flyers are not prefetched at full size by the carousel.
- The shell imports shared UI through package subpaths, so assistant, search, support chat and detail panels stay out of the landing's first-load JavaScript.

The carousel keeps its approved 5 s auto-advance. Lighthouse LCP on the landing is bounded by that rotation because a later flyer with a larger contained area renews the LCP candidate; changing it is a product decision.

## 📚 Docs and planning

| Doc                                               | Purpose                                                                |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| `docs/specs/SPEC-ads-display.md`                  | Sponsor carousel during listening                                      |
| `docs/specs/SPEC-business-directory.md`           | Listings: products, services, photos, hours, flyers                    |
| `docs/specs/SPEC-landing.md`                      | Responsive landing shell: directory, carousel, dock, theme, guest menu |
| `docs/specs/SPEC-live-listener-count.md`          | Superseded decision record for the heartbeat                           |
| `docs/specs/SPEC-media-storage.md`                | Media storage: R2 upload + image optimization (free tier)              |
| `docs/specs/SPEC-memberships.md`                  | Three business plans, entitlements, and carousel priority              |
| `docs/specs/SPEC-notifications.md`                | Push notifications: campaigns and owner triggers Comercios-only        |
| `docs/specs/SPEC-offline.md`                      | Offline/no-connection handling                                         |
| `docs/specs/SPEC-owner-portal.md`                 | Owner portal: listings, billing, media/PDF viewer, spot preview        |
| `docs/specs/SPEC-radio-playback.md`               | MVP spec: autoplay, fallback, status, test-stations harness            |
| `docs/specs/SPEC-radio-spots.md`                  | Audio spots: Comercios & Catálogo only, flag off until launch          |
| `docs/specs/SPEC-splash-screens.md`               | Splash animations, platform behavior and timing policy                 |
| `docs/specs/SPEC-support-chatbot.md`              | Support chatbot scope and constraints                                  |
| `docs/specs/SPEC-support-chat-guardrails.md`      | Chat scope, es-MX language, moderation and conversation links          |
| `docs/specs/SPEC-support-conversation-context.md` | Server-persisted chat context: ownership, retention and history        |
| `docs/specs/SPEC-support-reply-formatting.md`     | Plain-text answer formatting: paragraphs, bullets and Markdown removal |
| `docs/specs/SPEC-native-keyboard-handling.md`     | Native text inputs above the software keyboard                         |
| `docs/specs/SPEC-support-media-context.md`        | Chatbot media context: flyers, work photos, product photos             |
| `docs/specs/SPEC-auth-forms.md`                   | Login, signup, verification and password-recovery forms                |
| `CAPABILITY-MAP.md`                               | Module map                                                             |
| `odd/tasks/`                                      | Per-task execution trackers                                            |
| `odd/tasks/backlog.md`                            | Cross-feature TODO list                                                |

## 📈 Status

### Current state (2026-12-15)

- **API** ships the public player surface, the business directory and search, memberships with enforced entitlements, billing, media storage, fiscal archives (XML, PDF and acuse), transactional email and the support assistant with its D1 retrieval indexes. API 2808 tests across 289 files; the UI, mobile, web, db, player and config suites add 716, 111, 36, 89, 66 and 17 tests; `typecheck`, `biome`, `pnpm arch` and `check:singletons` are green in CI on every pull request.
- **Clients**: web and mobile render the responsive landing shell (sponsored directory, ads carousel and player dock) from shared `packages/ui` code; desktop is a dev-only Tauri shell. Both clients also ship the support assistant (`/assistant`), business/product detail (`/business`, `/product`), report content (`/report`), the web/mobile search routes, the guest header menu (phone `/menu` screen or tablet/desktop dialog with the 17Labs contact card) and the shared authentication forms/routes (`/login`, `/register`, verification and recovery). Native tablets render the assistant with the wide composition (sidebar search and business list plus the chat panel); phones keep the search above the chat. The assistant restores its recent text conversation when a stored credential exists. The owner portal and billing view are not built.
- **Environments**: staging only (Worker + D1 + R2 + Pages). Production has no deployment, no company CSD and no payment provider, so production-only work is not tracked here.
- **Proven on staging**: media round trip (presign → R2 → confirm → list → delete), account provisioning on a first request, account deletion with fiscal tombstone, CFDI issuing through the sandbox PAC, delivery by email with both attachments, invoice history with signed downloads, cancellation with motive `03`, the fifteen-minute cancellation sweep firing on its own, one-off Conekta charges (card, cash, SPEI) with the renewal scheduler, cancellation with motive `01` (substitution), support media insights (84 public ready rows), semantic catalog embeddings (63 vectors) and the semantic product/dining ordering checks.
- **Not proven anywhere**: archiving a _real_ acuse (the sandbox returns a canned one, which the code now rejects), receiver acceptance or rejection, and the positive ficta.
- **Not built**: the signup/verification provider flow, owner portal, push notifications, and offline handling. The authentication screens and their validation ship as UI with a provider seam.

### History

- **Authentication forms (2026-12-11)**: shared login, signup, email-verification and password-recovery screens ship in `packages/ui/src/auth` with fitted field and action labels, responsive phone/tablet/web composition and pure validation. Web and mobile expose `/login`, `/register`, `/verify-email`, `/forgot-password`, `/recovery-sent`, `/reset-password` and `/password-updated`, each with the shared header and the persistent player dock. Credential submission and social sign-in remain provider seams. See `docs/specs/SPEC-auth-forms.md`.
- **Plan enforcement, visibility and UI consistency (2026-12-11)**: plan entitlements are enforced at creation and photo moves (service, work-entry, total-photo, per-product-photo and per-work-photo quotas), Comunidad flyer replacement enforces the 15-day cooldown, CFDI issuing requires the resolved paid plan, and paywalled failures use `FORBIDDEN` with the `UPGRADE_REQUIRED` hint. Business updates persist `hidden_at`/`retained_until` and public child reads reject hidden parents. The header brand returns to the landing, responsive sizes share one config, times render in 12-hour format with shared weekly-hours grouping, and shared defaults/dead code were consolidated.
- **Assistant product labels (2026-12-14)**: matching terms stay separate from the visible product label. Product queries retain their folded surface words in `displayTerms`, so Spanish and English directory and product replies render "hot cakes" or "hotcakes" instead of truncated canonical stems, while matching, typo tolerance and joined/split forms keep their behavior. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T2).
- **Assistant fuzzy rules (2026-12-14)**: conservative four-character fuzzy matching, bidirectional joined/split product-name matching, language-aware Spanish/English plural variants and phonetic folding, and versioned locale resources for stopwords, intent patterns and chat variants. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T3).
- **Assistant vocabulary index (2026-12-14)**: support vocabulary now derives from visible product and service names and descriptions, business names and category fields; a D1-backed normalized candidate index (`support_vocabulary_terms`) serves bounded per-token lookups, syncs on product/service/business writes and the demo seed, has a live fallback when empty or unavailable, and exposes `POST /admin/backfill-support-vocabulary`; category groups moved to seeded data tables. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T4).
- **Assistant vocabulary backfill batching (2026-12-14)**: vocabulary sync writes terms with multi-row inserts inside one D1 batch, and `POST /admin/backfill-support-vocabulary` processes a bounded cursor-paginated batch per invocation (default 25, max 50) to stay under Worker/D1 per-invocation request limits. Task plan in `odd/tasks/assistant-fuzzy-search.md`.
- **Assistant compound product queries (2026-12-14)**: product queries split on connectors into segments that a single business must cover across its products, so "comida corrida con agua fresca" finds a business selling both while single product phrases still match within one product; generic category words stay in product phrases such as "comida corrida" and compound labels join with the locale conjunction. Query rewrite product terms must be grounded in the original message tokens and are normalized through the product query pipeline instead of being copied raw into matching terms or labels.
- **Conversation follow-up scope (2026-12-14)**: standalone questions that start with a definite article ("el viernes quiero desayunar comida corrida con agua fresca") no longer inherit the previous user turn; only explicitly referential phrasing ("el primero", "el de tacos", demonstratives) keeps follow-up context, preventing stale days and duplicated product labels.
- **Assistant semantic catalog retrieval (2026-12-15)**: optional semantic retrieval embeds visible products and businesses into `support_catalog_embeddings` (migration `0024`) with the shared 768-dimension budgeted embedding adapter, ranks candidates with `0.6 * cosine + 0.4 * keyword coverage` (threshold 0.3, top 5, bounded pool), and uses matches only as structured product or directory filters. Catalog writes invalidate stored vectors, model changes filter old vectors, and `POST /admin/backfill-support-catalog` re-embeds changed or missing entries in bounded cursor batches. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T5).
- **Assistant low-confidence suggestions (2026-12-15)**: the `support.chat` contract accepts an optional bounded `suggestions` list with localized es/en labels and deterministic `corrected_query`, `product` and `category` entries built from the visible vocabulary, product category groups and visible matched candidates with no AI calls or budget usage. Suggestions attach to product misses, directory product-filter misses and validation fallbacks, never invent facts, exclude hidden businesses through the existing vocabulary/profile sources, and omit the field on normal, blocked, error and budget outcomes. The chat surface that renders them is delivered in T7. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T6).
- **Assistant low-confidence suggestion UI (2026-12-15)**: low-confidence replies render up to four suggestion chips below the latest assistant bubble on web, tablet and native. Chips reuse the existing composer chip style, wrap long labels within the chat width, expose the localized `Sugerencias` / `Suggestions` accessible group label, send the selected `query` through the normal chat flow, disable while a turn is pending and disappear once the next user turn starts; restored history does not show suggestions because they are not persisted. Shared components live in `packages/ui/src/support-chat/`, with UI unit tests and Playwright web/mobile viewport coverage. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T7).
- **Assistant learned-variant lexicon (2026-12-15)**: the optional D1-only feedback loop records normalized unresolved suggestion pairs and accepted next-turn corrections without storing raw messages, account ids or IPs (`support_feedback_events`, conversation-scoped `support_suggestion_offers`), aggregates them in the 15-minute worker maintenance job, and promotes only frequent, confident mappings (`frequency >= 3`, `confidence >= 0.6`) whose canonical term remains visible into `support_learned_variants` (migration `0025`, cap 500, 24-hour feedback retention, 30-day stale retention, automatic purge). Learned variants feed deterministic query correction and hidden/deleted businesses are excluded at write and read time. The feature is gated by `supportLearnedVariants` (code/fallback default off); staging deployment applied migration `0025` and the staging Flagship app enables the flag for validation. Task plan in `odd/tasks/assistant-fuzzy-search.md` (T8).

The radio-playback MVP is done and published to main (scaffold, UI foundation, status API mock, player core, PlayerCard, web + native autoplay, headed e2e, visual design). The stack now matches the T4 Stack (Hono, Valibot, D1/SQLite, ts-pattern, jotai, Supabase; Million.js/PattyCake deferred — webpack-only, Turbopack-incompatible; revisit if compatible options emerge). Business-plan documentation now defines three tiers — Comunidad, Oficios & Servicios, and Comercios & Catálogo — fully implemented; the previous FREE/PREMIUM track is historical. New features tracked with their specs:

- Push notifications (docs/specs/SPEC-notifications.md): Web Push + Expo + Tauri, delivery on free tiers; campaigns and automated owner triggers are exclusive to Comercios & Catálogo (the top, most expensive plan) — pending.
- Offline/no-connection handling (docs/specs/SPEC-offline.md): player retry, TanStack Query offline cache, service worker — pending.
- Cloudflare media storage (docs/specs/SPEC-media-storage.md): R2 upload, D1 media repository, `media` tRPC router — DONE.
- Chatbot with Cloudflare Workers AI: support domain, D1 media and semantic catalog retrieval, optional Vectorize plan index, AI Gateway wiring and global `supportAssistant` kill switch — DONE.
- Support chat guardrails and conversation links (docs/specs/SPEC-support-chat-guardrails.md): scope gate, es-MX language and application-name policy, text/image moderation, deterministic business/product/flyer cards capped at three visible with a "Ver todos los negocios" expander, and the report-content flow with its admin review queue — DONE (T1–T7); task plan in `odd/tasks/support-chat-guardrails.md`. T8 functional staging validation is complete: off-topic, es-MX, moderation, links, reports and both adult-image rejection paths are validated; the Cloudflare CSAM Scanning Tool remains deferred because no custom domain/zone was acquired.
- Support conversation context (docs/specs/SPEC-support-conversation-context.md): persist conversations server-side so the assistant answers follow-ups from recent turns, with opaque credentials, bounded context, retention and history restore — DONE (PR #213); the `supportConversations` flag is default off in code and enabled in staging; full staging checklist validation and privacy-copy approval for production remain pending; task plan in `odd/tasks/support-conversation-context.md`.
- Native keyboard handling (docs/specs/SPEC-native-keyboard-handling.md): the native assistant route wraps the screen in `KeyboardAvoidingView` with `behavior="padding"` (off on web), `keyboardVerticalOffset=0`, the chat log uses `keyboardShouldPersistTaps="handled"`, and the bottom safe-area padding collapses while the keyboard is visible via `useKeyboardVisible`; Android keeps `softwareKeyboardLayoutMode: "resize"` — DONE; Pixel_7 verification passed, Pixel_Tablet composer passed and the Gboard toolbar overlay is accepted as a known tablet IME limitation, iOS pending; task plan in `odd/tasks/native-keyboard-handling.md`.
- Support media context (docs/specs/SPEC-support-media-context.md): index flyer OCR and multimodal embeddings for work and product photos in D1, retrieve with FTS5/cosine, and ground support answers in the evidence; plan in `odd/tasks/support-media-context.md` — P0 foundation, ingestion, triggers, write controls, the FTS5 keyword index, hybrid retrieval, grounded answers, post-validation, the plan-priority highlighted block, the fail-closed daily/monthly AI neuron budget, owner on-demand image descriptions, transient listener image queries, click tracking, the web/mobile assistant UI and the bounded `POST /admin/backfill-media-insights` and `POST /admin/reingest-media-insights` operations are DONE; staging now holds 84 ready public insights (19 flyers, 44 product photos, 21 work photos), while the owner-facing metrics report, aggregate outcome metrics and remaining P5 phases are pending.
- Staging demo catalog seed: `scripts/seed-staging-catalog.mjs` is a local/staging, dry-run-by-default, idempotent upsert for demo products and services; it ran in staging on 2026-12-06 and created 36 products across 12 food businesses plus 3 services in Lavandería León.
- Demo catalog expansion (2026-12-09): the same seed now targets `--env local|staging`, normalizes contacts, adds 8 food products and six trades businesses (electrician, plumber, carpenter, painter, welder, HVAC) with 18 services (fixed and quote-required). It also persists 44 product photos, 21 work photos and 6 composed flyers through deterministic R2 keys and D1 media/flyer/photo rows. The API adds the admin-only `POST /admin/reingest-media-insights` operation for existing public insights. Local D1 holds 19 businesses, 44 products, 21 services, 84 media, 19 flyers and 65 photos; staging received the same catalog on 2026-12-09.
- Support directory and hours (docs/specs/SPEC-support-chatbot.md): direct D1 directory read, server-side `openNow` from the business timezone, bounded open-business evidence, full directory listings for "qué negocios hay"-style questions, day-specific schedules with product filtering, dining phrasing (desayunar, comer, cenar, almorzar) routed to the open-now path, relative days (`hoy`, `mañana`, `pasado mañana`) and calendar dates ("24 de diciembre", "el 24/12") with next-occurrence resolution, typo-tolerant business names, deterministic no-open, no-day-match and empty-directory fallbacks, and deterministic directory reply rendering that does not call the model (one business block with name, address, optional phone and 12-hour hours, grouped weekly hours with explicit closed days, overflow note, 20px between businesses) — DONE; task plans in `odd/tasks/support-directory-hours.md`, `odd/tasks/assistant-directory-day-hours.md` and `odd/tasks/assistant-relative-days-and-typos.md`.
- Support plan catalog and business profiles (docs/specs/SPEC-support-chatbot.md): complete plan catalog for count/list questions with audience, benefits and price per plan; bounded business profile with products, services, contact data and 12-hour hours for named businesses, triggered by product/service, existence, contact and location questions such as "¿existe…?", "teléfono de…" or "¿dónde queda…?"; validation accepts 12-hour and 24-hour model replies — DONE; directory questions keep their open-now pack when no profile matches; task plan in `odd/tasks/support-plan-and-business-profiles.md`.
- Support product search (docs/specs/SPEC-support-chatbot.md): product questions without a named business read matching products from the visible catalog, including desire phrasing such as "quiero una torta de milanesa" and category queries such as "postres"; answers are rendered deterministically without the chat model, grouping businesses with address, phone and directory hours, and the UI turns those entries into cards with business-only links; the highlighted paid block stays limited to businesses that sell the same product or category — DONE; account and billing wording stays out of the product path; task plans in `odd/tasks/assistant-product-matching.md` and `odd/tasks/assistant-product-categories.md`.
- Support reply formatting (docs/specs/SPEC-support-reply-formatting.md): the prompt asks for plain text with short paragraphs, one blank line between blocks and one `•` item per line; `formatSupportReply` normalizes bullets, ordered items, inline lists, blank lines and removes Markdown markers before the reply is returned and persisted; directory replies use a preserved `‣` business marker and `|`-separated fields that the shared `SupportMessageText` renderer turns into a business-list block with the name on the first line, `Dirección:`/`Teléfono:`/`Horarios:` detail lines and 20px between businesses; stored assistant history is normalized on read, so old conversations render formatted without a backfill; the renderer builds paragraph, bullet, business-list and ordered blocks for web and native — DONE.
- Image pipeline: `OptimizedImage` (lazy loading + blur placeholder) ships and is used by the ads carousel; native renders through expo-image with a stable cache key, landing flyers use a stable public API image URL so the web and desktop caches survive carousel refetches, and adjacent flyer images are prefetched while the current one is visible. A `priority` image also reads the element on mount (`complete` + `naturalWidth`), so one that finishes loading before hydration attaches `onLoad` still becomes visible instead of staying transparent. Responsive size variants, WebP/AVIF generation and the offline service-worker cache are still pending.

Next, tracked in `odd/tasks/backlog.md` and the `free-test-stations` feature:

- Safe test-stations harness: 3 self-hosted dev channels + proof file — DONE (channels live in player-landing, SPEC + .gitignore in place).
- Desktop wide (1440) composition — DONE: from the `md` breakpoint up the landing uses the 1440px canvas with a header row and the player as a full-width bottom dock bar; the station selector sits below the status text, and web adds a 44px move button at the far right. The station selector becomes a 480px popover at the dock's right edge, with a pointer-transparent container so outside clicks close it. The same horizontal dock is used on mobile, tablet and web, with the design's 64px circular play button in primary/onPrimary colors. See `docs/specs/SPEC-radio-playback.md` (Responsive composition).
- **Native carousel gestures (2026-11-30)**: the native app navigates the carousel by dragging through a PanResponder twin of the web pointer-event hook, claiming the responder at the capture phase only after ~10 px of horizontal movement; taps keep opening the fullscreen flyer viewer with its pinch zoom instead of phantom-navigating. `swipeDirection` now ignores non-finite deltas, so platform events without the expected coordinate fields can never navigate, and both hook implementations expose one shared `{ dragging, swiped, handlers }` contract the card spreads without knowing the platform.
- **Carousel drag peek with unified motion (2026-11-30)**: the flyer panel is now a three-slide strip (previous/current/next, wrap-aware) whose track follows the finger, so the neighbor flyer peeks in while dragging; navigation commits on release at the shared 40 px threshold and the track continues the finger's motion into the new flyer, while rejected drags spring back. Buttons and auto-advance use the same positional motion (quickLessBouncy 220 ms, no bounce) from the relevant edge, retiring the remount fade/slide transition; native drives the shared Animated.Value on the UI thread and stops a running settle when a new drag starts.
- **Flyer fit (2026-11-25)**: carousel flyers render with `object-fit: contain` instead of `cover`. Uploaded flyers have arbitrary aspect ratios (0.48–1.0 in the seeded set) while the panel ratio differs per breakpoint (tablet 0.569, web 0.698, mobile 0.749), so covering hid 15–43 % of the ad (name, prices, phone). The letterbox uses `surface2`; the design export's `fit=cover` is superseded.
- **Flyer viewer (2026-11-25)**: pressing a flyer opens a fullscreen viewer with the whole flyer; 1×–3× zoom via pinch and drag on both platforms, plus ctrl/meta + wheel, double click and `+`/`-`/`0` on web. A floating pill adds zoom in/out/reset, save and share actions: web saves `flyer-<business>.<ext>` from a blob; native saves the cached file to the photo library with `expo-media-library` (write-only permission on iOS and Android 10 or older, with a settings shortcut when the permission cannot be requested again; Android 11+ saves through MediaStore without a runtime permission) and shares the same cached file through `expo-sharing`. Escape, a tap or the close button dismiss it, and auto-advance pauses while it is open.
- **Native flyer gestures and search chips (2026-12-02)**: the native viewer keeps the pinch and pan it starts — it renders outside the carousel's drag surface, so the capture-phase pan no longer steals the gesture, and the zoom surface refuses responder termination while active. A navigating swipe now suppresses the press that ends it only for 350 ms instead of leaving the press flag stuck, so tapping the flyer again after a swipe or after closing the viewer reopens it. The mobile search category grid labels now shrink their font size through the shared fitting helper, measured on layout and weighted by the system font scale, so they render complete inside their buttons at narrow widths and large accessibility text sizes.
- **Web touch gestures (2026-12-02)**: the mobile browser now matches the native feel. The flyer viewer handles two-finger pinch with Pointer Events, reusing the shared pinch math and clamps, and blocks the browser page zoom inside the viewer (`touch-action: none` plus iOS `gesturestart`). The carousel strip declares `touch-action: pan-y`, so horizontal swipes reach the app while vertical scrolling stays native. Validated with a Chromium touch pinch e2e; real iOS/Android devices remain the final check.
- **Business card category chip (2026-11-27)**: the tablet/web/desktop sidebar list shows the localized business category chip beside the open/closed badge on each card, sharing one pill style and keeping the name fitted to the remaining width.
- **Business card category colors (2026-11-30)**: each sidebar category chip now carries the theme color of its business type (food amber, health green, auto parts/hardware/clothing blue, beauty/trades/professional violet, computing cyan; "other" stays muted) with bright shades on Noche and deep shades on Brasa — additive `category*` tokens in the shared Tamagui config. The localized text stays on the chip, so color is a second cue, never the only one.
- **Sidebar drag panning (2026-11-30)**: on web, the category chips row and the business list pan by pointer drag — the content follows the pointer from its first move and holds where the release lands, and the click ending a real drag is swallowed so panning never selects a chip or card by accident. The chips row also maps the plain vertical mouse wheel onto its horizontal scroll (browsers only do that with Shift held). Native already drags these lists on touch, so only the web path is wired (a shared `useDragScroll` hook next to the hover scrollbar utilities).
- **Business search (2026-12-01)**: the tablet/web sidebar search field queries `search.businesses` with a 300 ms debounce. It matches the business name, the free-text category and product names (accent- and case-insensitive), applies a chip for every taxonomy category plus open/delivery, ranks paid plans first, shows the count/source/paid-first status line, the matched product with its price and an empty state with a clear action. Selecting a category chip with no term browses the directory for that category, so categories without sponsored inventory still list their businesses. The result cards do not surface the business plan. The assistant CTA is pending.
- **Mobile search (2026-12-01)**: the native app's header search pill opens `/search`, a search screen with the shared field (300 ms debounce), a two-column category grid (the ten giros from the shared taxonomy), recent searches from AsyncStorage with the recorded Nombre/Categoría badge, filter chips, the count/source/paid-first status line, result cards and the empty state. Category taps and typed taxonomy labels browse the category; `search.businesses` now accepts an empty `q` when a category or subcategory is present and returns the visible businesses in that filter with `match: "category"`.
- **Web mobile search route (2026-12-01)**: the web mobile header search pill navigates to `/search` like the native app. Playback moved to an app-level `PlaybackProvider` mounted above the router on web and native, so the audio element and player state survive the route change: opening and leaving the search never stops or restarts the stream. Playback still starts only when the landing mounts, so a direct `/search` load does not autoplay. E2E covers open/query/back, the browser back gesture, playback continuity and the direct-load gate.
- **Android tablet fix (2026-12-01)**: the debug build crashed at startup on the Pixel Tablet because the sidebar search input received a string corner radius on an `AndroidTextInput` float prop. The input now pins a numeric `rounded={0}` (the wrapper owns the pill); verified headed on the tablet, including the landing and `/search`.
- **Recent searches (2026-12-01)**: the tablet/web sidebar keeps the last five searches locally (`localStorage` on web, AsyncStorage on native) and lists them under "Recientes" while the empty field is focused. Each row shows a clock icon, the term and a Nombre/Categoría badge recorded when the search runs (Categoría when the term matches a localized giro/subcategory label at that moment); selecting a row fills the field and runs the search, and clearing keeps the focus so the list comes back. Entries dedupe by case and accents, newest first, and a denied store is ignored.
- Landing v2 shell — DONE (2026-11-23): mobile header/search/assistant/language/menu + carousel + dock; tablet/web header + 300/380 px sponsored directory + carousel detail panel with contact rows/actions + dock; web theme toggle persists Noche/Brasa. Navigation, the assistant, business detail and contact actions were still inert at that point; later entries cover those routes. Unit tests, the web build, and Playwright at 390×844, 1024×768 and 1440×900 were green. See `docs/specs/SPEC-landing.md`.
- Ads carousel now serves real ranked inventory by plan (Comercios > Oficios > Comunidad, recency tie-break) via `ads.carousel` (F1+F2 complete); no static seed, empty state shown when no sponsors. Carousel now expands 1/2/3 appearances per cycle with consecutive-repeat avoidance (Task 1 (b)).
- Business plan Task 1 complete (2026-11-09): business count caps, downgrade/grace helpers, DB schema (hiddenAt/retainedUntil, grace status + graceEnd), 90-day cleanup, email warnings (grace period), and renewal/downgrade notifications (EmailSender port + notifiers) all implemented. The sender is wired through the composition root; `subscriptions.cancel` and `billing.requestInvoice` are the live call sites. Only plan selection/billing views (Task 2) and directory data/owner forms (Task 3) remain.
- Directory security P0 complete (2026-11-10): every directory mutation requires business ownership (a foreign or missing resource answers `NOT_FOUND`), hidden businesses are excluded from public reads and child lists while their owner keeps access, and the eight child foreign keys cascade on business deletion so the 90-day retention cleanup works. The cascade migration was applied to the staging D1 on 2026-11-10, and the production D1 was created on 2026-11-16 with the full schema applied. See `odd/tasks/fix-p0-directory-security.md`.
- Billing period math corrected (2026-11-10): subscription periods clamp month-end in UTC (`2026-01-31 + 1 month = 2026-02-28`, or February 29 in a leap year) and renewal reminders count UTC calendar days, so DST no longer shifts the `renewal_7d` boundary. See `odd/tasks/fix-billing-period-math.md`.
- Plan resolution corrected (2026-11-10): `resolvePlan` no longer downgrades every non-active subscription to `community`. A cancellation keeps the paid plan until the end of the billing period (exclusive at `endsAt`) and a failed renewal keeps it while the 7-day grace window is open (inclusive at `graceEnd`), as `docs/specs/SPEC-memberships.md` requires; the resolver takes an injectable clock and its exhaustive status switch fails the build if a status is added. See `odd/tasks/fix-resolve-plan-grace.md`.
- Persistence validation and API error codes corrected (2026-11-10): D1 mappers parse persisted plan/category/status enums and raise a logged `DataIntegrityError` instead of trusting casts; `media.confirm` verifies the owner/kind key prefix and the real object metadata before persisting; client-caused failures map to `BAD_REQUEST`/`NOT_FOUND`/`CONFLICT`, and missing or foreign entities no longer return `null`/`false`. See `odd/tasks/fix-persistence-validation.md`.
- Production wiring closed (2026-11-10): `POST /admin/seed-plans` idempotently seeds the D1 plan catalog from the same constant the in-memory repository uses, and media storage is an explicit dependency — `/health` reports `media: configured|unconfigured`, missing storage answers `503`, and the Worker no longer falls back to an in-memory fake. See `odd/tasks/feat-production-wiring.md`.
- Transactional email templates complete (2026-11-11): 12 templates (es-MX/en) live in `packages/api/design/email-templates/` with runtime rendering in `packages/api/src/infrastructure/email/`, migrated to a typed renderer with missing-variable guards and HTML escaping, and wired through domain notifiers for subscription lifecycle, account lifecycle and receipts. Accounts now persist `locale` (default `es-MX`). `ResendEmailSender` and the notifiers are instantiated in `packages/api/src/server/composition/email.ts` and wired through `createApp`/`createAppRouter`. Live triggers: `subscriptions.cancel` (2026-11-11), `billing.requestInvoice` (2026-11-18), the payment pending/receipt emails and renewal reminders with Conekta and the cron, and the renewal-failed, grace-expired and plan-downgrade notices (2026-11-19). The account welcome and verification emails remain pending on signup.
- Listener status is real (2026-11-13): `listener.getStatus` resolves the station and stream URL from D1 (or the in-memory harness locally), answers `NOT_FOUND` for unknown ids and serves a deterministic simulated count computed in the endpoint. A heartbeat was evaluated and discarded for D1 write cost; `docs/specs/SPEC-live-listener-count.md` records the decision.
- API hygiene tracks closed (2026-11-13): keyset/offset pagination across the list endpoints, structured request logs with `x-request-id`, one shared admin guard, no repository singleton, and a shared `FakeD1Database` test double.
- Mobile staging is demo-ready (2026-11-13): the app points at the staging Worker and Pages origins, Infisical session failures explain themselves, and EAS internal builds produce an installable Android APK. The iOS flow is documented in `apps/mobile/STAGING.md` but has not been built yet (it needs a paid Apple Developer account).
- Native safe areas fixed and verified (2026-11-16): the landing and player dock respect the Android system bars through a native-only inset hook, and the web resolves to zero. Verified on a physical Android device with the `caf3c458` staging build. The same hook covers iOS, which cannot be verified without a Mac or a paid Apple Developer account.
- Account provisioning (2026-11-17): `createContext` ensures the `accounts` row for every authenticated session, keyed by `app_metadata.account_id ?? user.id`, re-syncing a changed email without touching plan, locale, billing email or the fiscal columns. One read per request, one write per account lifetime, and two racing first requests leave one row. Verified on staging 10/10. See `odd/tasks/feat-account-provisioning.md`.
- Account deletion (2026-11-17): an owner erases their own account through `account.delete`; the Supabase user goes first, then media objects and rows, then businesses with their children, and the `accounts` row survives as an anonymized tombstone because `subscriptions`, `payments` and `cfdi_invoices` are kept for fiscal retention. The freed email can sign up again. Verified on staging 12/12. See `odd/tasks/feat-account-deletion.md`.
- CFDI issuing (2026-11-17): `billing.requestInvoice` issues a fiscally valid CFDI through a PAC (`InvoiceIssuer` port, Facturama sandbox), archives the XML in R2 and records every attempt in `cfdi_invoices` as `issued` or `failed`. Issuing requires a paid plan; saving fiscal data does not. Proven against the sandbox, with three provider assumptions pinned by tests. See `odd/tasks/feat-billing-cfdi.md`.
- Project hygiene (2026-11-18): the directory child resources share one ownership protocol, the 17 single-id procedures take `{ id }` instead of a bare string, `FiscalProfile` moved to the account domain with a cruiser rule that forbids the reverse, the subscription suite split per use case, and specs and closed plans moved under `docs/`. See `odd/tasks/refactor-project-hygiene.md`.
- CFDI cancellation (2026-11-18): an owner can cancel an issued invoice with motive `02` or `03`. The row is claimed with a compare-and-set before the PAC is called, the article 29-A window is enforced in Mexico City time, the provider's six states map to four outcomes, and the acuse is archived in R2. Reading the history refreshes pending rows, so the positive ficta is not missed. See `odd/tasks/feat-cfdi-cancellation.md`.
- CFDI delivery by email (2026-11-18): a stamped invoice now reaches the owner with the provider PDF and the archived XML attached, so the fiscal document travels with the message instead of hanging from a link that expires. `IssueInvoice` downloads the PDF, archives it in R2 next to the XML (`cfdi_invoices.pdf_key`, migration `0004`), records both keys in one insert and then notifies; every delivery failure is logged and never fails the request, and a deleted account is never emailed. See `odd/tasks/feat-cfdi-email.md`.
- CFDI substitution (2026-11-19): cancelling with motive `01` stamps a substitute CFDI first — relation `04` in the payload and `uuidReplacement` on the cancellation — and records the replacement in `cfdi_invoices.substitution_uuid` (migration `0011`), so a retry reuses it instead of stamping twice. A failed stamp returns the original to `issued` and never reaches the PAC. `billing.invoices.cancel` keeps its contract and the invoice summary exposes the replacement UUID. See `odd/tasks/feat-cfdi-substitution.md`.
- Conekta payments (2026-11-19): one-off Conekta charges per billing period with the project's own renewal scheduler (not Conekta recurring subscriptions). Card, cash (Conekta Efectivo) and SPEI flow through `billing.checkout`; the RSA-signed webhook confirms each charge with idempotency plus amount/currency checks; and the fifteen-minute cron refreshes pending payments and renews due subscriptions. See `odd/tasks/feat-conekta-payments.md`.
- Renewal reminders and account preferences (2026-11-19): the fifteen-minute cron sends the 7-day, 1-day and failed-payment reminders through the renewal-reminder service with a D1 `subscription_reminders` log, and the `account_preferences` table now owns `locale` and `renewal_reminders_enabled` (migration `0010`).
- Security hardening (2026-11-20): Cloudflare rate limiting on the Worker (per-IP, including the `/admin/*` seeding endpoints), a constant-time admin token comparison, PII scrubbed from logs, a 1 MB cap on the Conekta webhook body, and Workers Logs + Traces enabled.
- Fiscal archive recovery (2026-11-20): the fifteen-minute cron re-fetches a stamped CFDI's XML and/or PDF from the PAC file endpoint when the row kept its `provider_id` but lost the R2 key (`xml_key`/`pdf_key` null). Only the recovered keys are written, so a partial recovery never erases an existing archive, and every attempt is stamped even on failure so a provider outage rotates the batch instead of pinning it. Unit-tested; a staging exercise still requires forcing an archive failure.
- Cron query indexes and reminder batching (2026-11-20): migration `0012` adds indexes for the scheduled sweep filters (`cfdi_invoices`, `payments`, `subscriptions` and `businesses`) and turns the full-table scans into bounded range reads. The renewal reminder sweep now selects only subscriptions that still owe the reminder due in the current UTC day window, so a full five-row batch no longer starves the subscriptions behind it; deleted accounts and owners with reminders disabled are filtered in the query.
- Reminders per billing period (2026-11-20): migration `0013` scopes `subscription_reminders` by `period_ends_at`, so a renewed subscription gets its own 7-day and 1-day reminders instead of inheriting the previous period's log. Existing rows backfill from the subscription's current end, with `sent_at` as the fallback.
- Desktop boot splash (2026-11-23): the Tauri shell marks the document before first paint and shows the Noche y Brasa splash (`WSplash`) from the static export while the webview boots; the design's splash animations run (2.4 s fill loop, arc/bar/bit/code/cursor) and the overlay fades out after 2 s, and the Tauri window background is `#0F1720` so no white frame leaks. Browser and PWA visitors keep the ungated landing. Covered by `apps/web/e2e/splash.spec.ts`; animation and timing policy: `docs/specs/SPEC-splash-screens.md`.
- Native boot splash (2026-11-23): the Expo shell keeps the system splash visible until Plus Jakarta Sans loads, then shows the `MSplash`/`TSplash` boot screen (logo, title, the design's arc/bar/fill/bit/code/cursor animations and 17Labs mark) for 2 s. The system splash uses the transparent `splash-logo-dark.png` on `#0F1720` through the `expo-splash-screen` plugin. The light `MSplashL`/`TSplashL` variants are still pending the theme switch. See `docs/specs/SPEC-splash-screens.md`.
- Web business navigation (2026-12-06): the business detail is reachable from every web viewport and entry point. The wide sidebar cards, the wide advertisement "Ver negocio" CTA, the search results and the assistant sidebar open `/business?id=<id>`; the assistant business and flyer links route to the detail instead of the landing; the business page renders the phone layout below 768 px and the shared wide two-column layout from 768 px, so the desktop webview keeps the listing; `/business/products` on a wide viewport forwards to the business detail, where products render inline. Covered by unit tests plus `apps/web/e2e/business-navigation.spec.ts` at 390×844, 1024×768 and 1280×900.
- Business card contact rows (2026-12-06): the wide landing card renders phone, WhatsApp, address and hours as informational rows, so opening the phone, WhatsApp or maps no longer happens by tapping the list; the pinned action buttons own those actions. The labels and values use the shared fitted-text sizing so they adapt to the available width. The Call action is hidden on web and desktop, where the browser cannot place a call, while WhatsApp and Get directions stay; native keeps Call. On web, WhatsApp carries the primary accent now that Call is absent.
- Responsive business detail card (2026-12-06): the mobile detail is a full-height sheet with a scrollable contact list (icon circles and a clock for hours), products CTA and pinned actions. The tablet/wide detail sizes itself to the viewport and content (380 px at tablet, 480 px with products at wide, full-width capped when it stands alone), with 100/220 px heroes that drop to 100 px on short viewports, breakpoint text sizes, fitted product/contact text and text-only contact rows (no icon circles), plus an internal contact scroll. Native tablet uses the wide layout from 768 px. The contact rows are informational and the card exposes WhatsApp and Get directions actions, with Call kept native-only; on web WhatsApp carries the primary accent. The wide detail places the back button beside the business name; phones use the shared header, which pairs the back button with the search button and no longer repeats the app title.
- Visual polish and loading skeletons (2026-12-06): the assistant business/flyer link cards open the business detail instead of the flyer viewer; the landing sidebar and `/search` result cards open the business detail; the landing legal footer (privacy, terms, report) was removed to move it to its own screen; the station loading label was removed; the persistent player dock now renders with its design margins on the tablet/wide business and product detail; and search, sponsored-list, carousel, business detail, products and product loading states render skeletons instead of "Buscando…"/"Cargando…" text, including the web viewport-resolution pass and always with the player dock in place; every skeleton fills the footprint of the component it replaces (detail cards, panels, result lists and the player dock). The mobile product card fills the height above the player with the WhatsApp CTA pinned to its bottom, and the business products list and the product detail use the shared header directly, without a duplicate page header for the business name, listing type or contact actions; the product detail keeps its bottom WhatsApp CTA. From 768 px the product detail switches to the tablet/web two-column layout (photo card left, info card right). Card, action and status labels use the shared fitted-text sizing, and the contact/products/search result scrolls use the shared scrollbar: hover on tablet/web, scroll on mobile web, native scrollbar on mobile, always hiding again when idle.

- Persistent top menu (2026-12-06): the shared header now renders on every non-landing route on web, tablet, desktop and native, while the landing keeps its own. On mobile non-landing views it shows the back button beside the landing search button, plus assistant, a compact ES language pill, theme and menu; the app title is not repeated. tablet/web keep the brand, search, assistant, language, theme and menu controls, including after client-side navigation from the landing. The web shell width and the first-paint header skeleton are CSS-driven, so refreshing at tablet/desktop no longer flashes the mobile header before growing. On web mobile and native phones the shared header is shown on the business products list and the product detail, and hidden on `/search` and `/assistant`, where the designs use their own back + business name + section header. The theme toggle was landing-only at that point because the manual theme was landing-local; it now lives in every header (see the 2026-12-09 entry). Page shells switched from 100vh roots to flex fills so the header never pushes the player dock out of the viewport.
- Theme toggle in every header (2026-12-09): the manual Noche/Brasa switch now renders in the shared header on all three breakpoints (web and native) and in the phone headers that replace it on `/search` and `/assistant`. Its icon reflects the action: sun while Noche is active, moon while Brasa is. Theme state moved from `PlayerLanding` to a shared `ThemePreferenceProvider` inside `UiProvider`, so every screen repaints on toggle; the web app persists the choice in `localStorage` and the native app in AsyncStorage, restoring it on boot. The mobile landing header swaps the "Buscar" pill for a 44 px search icon button, keeping the accessible name and leaving room for the theme control.
- **Header menu (2026-12-10)**: the header menu button now opens the guest menu. Phones navigate to a full `/menu` screen with the menu card and player dock, keeping the header's 8 px top and 12 px bottom spacing; tablet and desktop open the tablet-designed 400 px right-side dialog with backdrop, close button, Escape and backdrop dismissal. The menu lists Tengo un negocio, Iniciar sesión, Aviso de privacidad, Términos y condiciones and Reportar contenido; report content navigates to `/report`, the auth actions now open `/register` and `/login` (see Authentication forms below), and the legal destinations remain placeholders. A 17Labs card (tagline, description and email/WhatsApp/contact-phone rows) sits above the action buttons on phones and in the tablet/desktop dialog, sized to its content; the dialog is also content-sized instead of full height, and on phones the player dock and the 17Labs card share the same width. Its mark is the animated 17Labs terminal from the splash, shared across web and native with the same animation and the design's per-theme logo colors. Menu labels and the account-button hints use the shared fitted text so they shrink instead of overflowing or wrapping; below the 390 px reference width the whole menu text and the 17Labs mark scale down with the viewport. Language and theme remain in the header.
- Tablet assistant layout (2026-12-07): the native `/assistant` route uses the shared wide composition from 768 px. The landing sidebar with the search field, category chips and business list renders on the left, the chat panel on the right and the player dock below; phones keep the full-width assistant screen with the search above the chat. The route shares one chat controller across both layouts, so rotating the tablet keeps the conversation. Verified headed on the Pixel Tablet emulator with Expo Go; the sidebar cards load when the API is available.
- Assistant business card alignment (2026-12-08): business cards in assistant replies hug their content width up to the bubble and align to the left edge; name, kind and detail lines stay left-aligned in both the plain and the linked button card, so address, phone and hours no longer center. Covered by `apps/web/e2e/support-card-alignment.spec.ts`.
- Featured assistant cards (2026-12-08): the highlighted paid block renders as left-aligned cards with the summary, address, hours, a `Destacado` pill and an accent left border. The API emits a dedicated `★` marker, so summaries with hyphens no longer break into extra bullets, and the highlighted links are not repeated as generic cards below the message. Covered by unit tests plus `apps/web/e2e/support-card-alignment.spec.ts`.
- Assistant recommendation ordering (2026-12-08): broad product questions use one deterministic list with paid featured matches first, then non-paying product matches; catalog products resolve the plan from the active subscription. Named-business answers append a profile card with address, phone and hours before the highlighted recommendations, and both the main list and the highlighted alternatives are filtered by the queried food type; a second media retrieval by the remaining product terms finds relevant paid alternatives. Covered by API unit tests.
- Assistant link dedupe (2026-12-09): business cards hide every link for the same business, including product links, so a named-business answer no longer renders a stray product link card below the message. Covered by the shared UI test.
- Assistant business card dedupe (2026-12-09): the renderer shows one card per business name across regular and featured blocks, preferring the featured variant, and the deterministic profile card is only appended when the model answer does not already include that business card. Covered by API and UI tests.
- Assistant card guard (2026-12-09): model replies are stripped of `‣`/`★` card lines before deterministic cards are added, and a featured line only uses its last segment as the badge when it is not a `Field: value` detail. Covered by API and UI tests.
- Natural highlighted descriptions (2026-12-09): the highlighted block makes one model call per answer to write a short summary of what each paid business sells, validated against that business's own evidence and with a per-business fallback to the raw evidence summary. Selection, ordering and the `Destacado` label stay deterministic. Covered by API tests.
- Product recommendations with a day (2026-12-09): directory questions that name a food filter the list to product-catalog and media matches, including split names such as “hot cakes”/“hotcakes”; paid businesses are ordered first by active subscription, non-paying after, and a missing product returns a product-specific no-results answer instead of every open business. The natural display label keeps “hotcakes” instead of the canonical match stem. Covered by API tests.
- Assistant validation repair (2026-12-09): when the only validation violations are unsupported times, the time expressions are removed and the remaining answer is revalidated; a valid price answer is no longer replaced by the generic fallback. Invalid prices, phones and identifiers still fall back.
- Assistant typo tolerance (2026-12-09): product, category and business-name matching tolerates bounded spelling errors through a deterministic vocabulary-backed matcher ("hamburguezas", "hotkeks", "monchis") while exact, accent, plural and joined-name matching stay unchanged and short or generic tokens never fuzzy-match. When the product search returns zero matches, or a message with product-like terms has no product/directory intent and no profile/media evidence, one budgeted Workers AI call rewrites the query as validated strict JSON; invented entities, prices, hours, plans, unsafe or malformed output, an unavailable vocabulary and an exhausted budget fall back to the original query. Moderation and scope keep running on the original message. Covered by API tests.
- Assistant price ranking (2026-12-09): price adjectives are treated as query qualifiers instead of product terms, and a missing leading letter is tolerated and deduplicated, so "quiero cenar amburguesas, ¿cuáles son las hamburguesas más baratas?" resolves to the hamburguesa filter instead of an empty result. Explicit cheap or affordable queries order paid businesses first, cheapest within the paid group, then non-paying businesses, cheapest within the non-paying group, show the product and price, and use a bounded 100-product search so the cheapest option is considered; plan priority is the tie-breaker, the reply does not claim a global price order, non-price replies keep their order and card details, and the highlighted paid block still appears. Covered by API tests.
- Assistant mobile chrome (2026-12-11): web mobile and native phones now render the shared app header on `/assistant`, with the assistant conversation below it. The shared header now applies the same designed 8 px top margin on every route that renders it at phone and tablet widths, with no route-specific list; the web wide header keeps 0 to match the landing, and the landing and `/search` keep their own headers. The compact assistant header omits the theme toggle, the conversation keeps its own back + title row without a duplicate theme control, and the route no longer double-counts the safe-area top inset. Tablet and desktop keep the shared header with the theme toggle. Covered by shared UI and mobile header tests plus the 390×844 web check.
- Assistant header search icon (2026-12-15): on `/assistant` the shared header renders the search icon only in the mobile variant (mobile web and native phones); tablet and desktop assistant headers omit it while other non-landing tablet/desktop headers keep their search icon. Covered by shared UI, mobile header and web accessibility tests.
- Assistant message timestamps (2026-12-15): every user and assistant message in the assistant conversation renders a small localized date-and-time label below its bubble on web, tablet and native. User turns are stamped when sent and assistant turns when the reply arrives; the greeting is stamped on mount and restored history uses the server `createdAt`. Covered by shared UI formatter, hook and conversation tests.
- Assistant delivery filter and Mexican wording (2026-12-15): directory questions combine product, open-now and delivery (`a domicilio`/`delivery`) filters; `BuildDirectoryEvidence` drops businesses with `delivery = false` and the deterministic intro names open-now and delivery when active. Product queries ignore Mexican filter wording (`ahorita`, `orita`, `mandan`, `envían`, `entrega`, `delivery`) so "que tacos estan abiertos ahorita y mandan a domicilio" resolves to the taco product. Covered by API tests.

### Next

Ordered by what unblocks what; the live list is `odd/tasks/backlog.md`.

1. **Signup and verification provider integration** (`create-account` with birthdate, T&C and an 18+ attestation; the shared screens already ship as UI). It unblocks the account emails, the owner portal and anything plan-selection related.
2. **Owner portal** (`/owner`, `/owner/listings`, `/owner/billing`): directory forms, plan selection and invoice history with downloads. The API it consumes already ships.
3. **Push notifications**, **offline handling**, responsive image variants, ads countdown state, system-following themes, `ZStack` overlay cleanup.
4. **Windows/macOS signing and publishing**; desktop stays dev-only until then.
5. **Assistant follow-ups** from `odd/tasks/assistant-fuzzy-search.md`: T6 low-confidence suggestions backend (PR #271), T7 shared suggestion UI (PR #272), T8 learned-variant lexicon (PR #273, migration `0025`, staging flag enabled), T9 documentation closure (PR #274) and T10 final full-feature verification are complete.

## 🤝 Conventions

- Documents in English; Biome for lint/format (no ESLint/Prettier).
- **Reuse before writing:** analyze the current codebase first and reuse existing modules, helpers, ports, adapters, use cases, components, formatters, validators and tests; extend or compose them instead of writing repetitive code, and add new code only when the existing implementation cannot fit cleanly.
- Email design templates (`packages/api/design/email-templates/**/*.html`) disable
  `complexity/noImportantStyles`: the `@media` rules must override the inline
  `style` attributes those templates use, so `!important` is required there.
- Conventional Commits on feature branches.

### Branch protection and the quality gate

`main` is protected: changes land through a pull request, direct pushes and
force pushes are rejected, and the branch must be up to date before merging.
Required checks are `verify` (`.github/workflows/ci.yml`) and `scan`
(`.github/workflows/secret-scan.yml`). The `CI` workflow runs `biome check`,
`pnpm arch`, `pnpm -r typecheck`, `pnpm test`, per-package coverage thresholds
(`pnpm -r test:coverage`, enforced in api, ui, player, db, config, web and
mobile) and `pnpm check:singletons`, plus the desktop Rust tests and the web e2e
suite, on every push to `main` and on every pull request.

Flow:

1. Branch from `main` (`feature/<name>`, `fix/<name>`, `docs/<name>`, `chore/<name>`).
2. Commit with a Conventional Commit message.
3. Push the branch and open a pull request.
4. Wait for `verify` and `scan` to pass.
5. Merge from GitHub. A local `git merge` plus `git push origin main` is rejected.

### Environment variables (Varlock + Infisical)

`.env.schema` is the single source of truth for environment variables (types,
required/optional, defaults). Secrets live in Infisical and are injected at
runtime with `infisical run -- <command>`; no `.env` files are committed
(`.env*` is gitignored, except `.env.schema`).

Active environments: **dev** (local) and **staging** (Cloudflare). Production
is temporarily disabled (no Supabase project yet); `main` maps to `staging` in
`.infisical.yaml`. Infisical environments: `dev`, `staging`. Cloudflare
resources per environment:

- D1: `aqui-suena-db-staging` for staging and `aqui-suena-db` for production
  (the production database exists with the schema applied but no Worker
  deploys to it yet). Dev uses a local SQLite database at
  `.dev/d1/aqui-suena.sqlite`; there is no remote dev database.
- R2: `aqui-suena-media-dev` for local dev and `aqui-suena-media-staging` for
  staging.
- Worker: `aqui-suena-api-staging` (staging only; dev runs locally)
- Pages: `aqui-suena-web-staging`

`pnpm dev` on a feature branch uses the `dev` Infisical environment: the Node
API opens `.dev/d1/aqui-suena.sqlite`, applies pending migrations from
`packages/db/migrations`, seeds the plan catalog and, when the dev R2
credentials are present, stores media in `aqui-suena-media-dev`. Without those
credentials media falls back to the in-memory adapter. Override the database
path with `LOCAL_D1_PATH`; delete the file (and its `-wal`/`-shm` siblings) to
reset local data. `main` and `staging` map to the staging environment, so local
work belongs on a feature branch.

Auth uses the dev Supabase project: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_SECRET_KEY` and `SUPABASE_JWKS_URL` come from Infisical `dev`, and an
authenticated request provisions its account into the local D1. The web and
native sign-in flows are not wired yet.

- `pnpm varlock:load` — resolve and validate the current environment.
- `pnpm varlock:audit` — check that schema and code references agree.
- `pnpm varlock:codegen` — regenerate the auto-generated `env.d.ts` types.
- `pnpm exec infisical run -- pnpm dev` — run any command with secrets injected.

### Secret scanning (gitleaks)

`gitleaks` scans commits and the working tree for leaked credentials. The
pre-commit hook runs it on staged changes when the binary is installed; CI
(`.github/workflows/secret-scan.yml`) enforces it on every push and pull request.

Install the binary (not an npm package):

- macOS: `brew install gitleaks`
- Linux: download the latest release from
  https://github.com/gitleaks/gitleaks/releases, or
  `go install github.com/zricethezav/gitleaks/v8@latest` (add `~/go/bin` to
  `PATH`).
- Windows: `scoop install gitleaks` or `choco install gitleaks`.

Run manually:

- `pnpm gitleaks:scan` — scan the whole git history
- `pnpm gitleaks:dir` — scan the working tree

Configuration lives in `.gitleaks.toml`; allowlist generated/vendored paths
there. Use `// gitleaks:allow` on a line to suppress a single false positive.
