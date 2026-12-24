# api

The backend of the monorepo, in one package: the shared tRPC contract _and_ the
fetch handler that serves it. This mirrors the T4 stack (`packages/api` is the
worker that deploys itself), so web, desktop and mobile call one backend and no
secret ever has to live inside a distributed binary. The same portable core
(`src/server/http/app.ts`) runs as a Node process (`src/server/main.ts`) and as a Cloudflare
Worker (`src/server/worker.ts`).

## Run

```bash
pnpm --filter @aqui-suena/api dev     # tsx watch, reloads on change
pnpm --filter @aqui-suena/api start   # production process
pnpm --filter @aqui-suena/api test    # vitest, node environment
pnpm --filter @aqui-suena/api test:coverage  # vitest + v8 coverage (text, lcov)
```

`tsx` runs the TypeScript sources directly, so the deployable ships sources
instead of a build artifact. It is a **runtime** dependency, not a dev one: a
production install without devDependencies still has to boot. `typecheck` is the
gate that proves the types, exactly like the other packages.

## Environment

| Variable                | Default                 | Purpose                                                                                                                                                                                                             |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                  | `3001`                  | TCP port. Must be an integer between 1 and 65535.                                                                                                                                                                   |
| `HOST`                  | `0.0.0.0`               | Bind address. Container platforms need every interface.                                                                                                                                                             |
| `ALLOWED_ORIGINS`       | see below               | Comma-separated extra origins for CORS.                                                                                                                                                                             |
| `RESEND_API_KEY`        | (optional)              | Enables transactional email. When unset, `createSubscriptionNotifier` and `createCfdiNotifier` return `undefined`, so the composition wires no notifier and no message leaves the process.                          |
| `RESEND_FROM`           | `onboarding@resend.dev` | Sender address. Until a domain is verified, Resend only accepts this address and only delivers to the account owner's inbox.                                                                                        |
| `EMAIL_APP_URL`         | `http://localhost:3000` | Origin every email link points at. It must be a deployment we actually serve: pointing it at a domain we do not own turns every CTA into a dead link.                                                               |
| `EMAIL_SUPPORT_ADDRESS` | the sender address      | Support address in the email footer.                                                                                                                                                                                |
| `OPENAI_API_KEY`        | (optional)              | Enables `omni-moderation-latest` for support text and images. When unset, text moderation falls back to the local es-MX lexicon and image moderation is not enforced; staging reports this as a validation blocker. |

## Routes

| Route                                | Method                        | Behavior                                                                                                       |
| ------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `/health`                            | `GET`                         | `{"status":"ok","media":"configured"\|"unconfigured"}`.                                                        |
| `/trpc/*`                            | `GET,POST`                    | The shared `appRouter` from `./router`.                                                                        |
| `/stream?url=`                       | `GET`                         | Proxies an allowlisted radio mirror, streamed.                                                                 |
| `/health/deep`                       | `GET`                         | Deep health for the Worker dependencies.                                                                       |
| `/images/*`                          | `GET`                         | Serves public flyer media with a one-day cache.                                                                |
| `/webhooks/conekta`                  | `POST`                        | Receives Conekta payment events after signature verification.                                                  |
| `/admin/seed-plans`                  | `POST` (Bearer `ADMIN_TOKEN`) | Idempotently upserts the plan catalog into D1.                                                                 |
| `/admin/seed-stations`               | `POST` (Bearer `ADMIN_TOKEN`) | Idempotently upserts the owned harness stations into D1.                                                       |
| `/admin/seed-vectors`                | any (Bearer `ADMIN_TOKEN`)    | Embeds active plans into the Vectorize index.                                                                  |
| `/admin/backfill-support-vocabulary` | `POST` (Bearer `ADMIN_TOKEN`) | Rebuilds the D1 support vocabulary index in bounded cursor batches; accepts `limit` and `cursor`.              |
| `/admin/backfill-support-catalog`    | `POST` (Bearer `ADMIN_TOKEN`) | Re-embeds visible catalog products and businesses in bounded cursor batches; accepts `limit` and `cursor`.     |
| `/admin/backfill-media-insights`     | `POST` (Bearer `ADMIN_TOKEN`) | Ingests public media that has no insight row yet, in bounded batches.                                          |
| `/admin/reingest-media-insights`     | `POST` (Bearer `ADMIN_TOKEN`) | Re-runs the ingest pipeline for existing public insights after catalog changes.                                |
| `/admin/purge-expired-businesses`    | any (Bearer `ADMIN_TOKEN`)    | Deletes businesses past their 90-day retention, their media objects and rows; answers `{ businesses, media }`. |
| `/admin/content-reports`             | `GET` (Bearer `ADMIN_TOKEN`)  | Lists content reports by `status` (`pending` by default) with `limit` and `offset`.                            |
| `/admin/content-reports/:id/resolve` | `POST` (Bearer `ADMIN_TOKEN`) | Sets `actioned` or `dismissed`; `block: true` hides the reported business.                                     |

Media storage is explicit: the Worker passes `R2ObjectStorage` only when the
three R2 credentials are complete. Missing or partial credentials leave media
unconfigured (`/health` says so) and media mutations answer
`SERVICE_UNAVAILABLE`; the router never substitutes `InMemoryObjectStorage`.
Only the local Node entry (`server/main.ts`) injects that adapter, on purpose.

### R2 CORS

The bucket needs CORS for browser uploads (native clients do not use it). The
versioned rules live in `packages/api/r2-cors.json` (localhost, Pages staging,
Tauri origins; `PUT`, `GET`, `HEAD`; `content-type` header; one-hour preflight
cache). Apply them per bucket after changing the file:

```bash
pnpm --filter @aqui-suena/api exec wrangler r2 bucket cors set aqui-suena-media-staging --file r2-cors.json
pnpm --filter @aqui-suena/api exec wrangler r2 bucket cors list aqui-suena-media-staging
```

Repeat with the production bucket when it exists.

### HTTP rate limiting

The Worker applies a coarse per-IP limit through the `RATE_LIMITER` binding. The
top-level `[[ratelimits]]` block covers the default environment; Wrangler does
not inherit it into environments, so `[env.staging]` declares its own block with
namespace `1002` (100 requests per 60 seconds). Keep the namespace distinct so
staging and production counters do not mix.

## Email (transactional)

The email stack is implemented and wired through the composition root. What exists:

- The 12 template definitions, runtime renderer (`renderEmail`) and copy files
  in `src/infrastructure/email/`.
- `ResendEmailSender` (`src/infrastructure/email/resend-email-sender.ts`), an
  adapter for the `EmailSender` port.
- `TemplateSubscriptionNotifier`, `TemplateAccountNotifier`,
  `TemplatePaymentNotifier` and `TemplateCfdiNotifier`, each covered by tests.
- `src/server/composition/email.ts`, which builds the sender plus the
  subscription and CFDI notifiers when `RESEND_API_KEY` is set and passes them
  through `createApp`/`createAppRouter`. `EMAIL_BILLING_URL` is exported there
  and injected as the invoice CTA, so the domain never hardcodes a frontend
  route.

`EmailMessage` carries optional attachments, which is how a stamped CFDI travels:
`IssueInvoice` downloads the provider PDF, archives it beside the XML in R2 and
sends both files through `TemplateCfdiNotifier`.

Live flows: the subscription lifecycle (cancel, downgrade, failed-renewal and
grace-expired), renewal reminders, payment receipt/pending and CFDI delivery
(`billing.requestInvoice`, template 8).

## Invoice cancellation

`billing.invoices.cancel` takes `{ id, motive }` (motives `01`–`04`; `01` stamps a substitute first). The row is
moved to `cancellation_pending` with a compare-and-set **before** the PAC is
called, so two concurrent requests cannot both reach the provider and a crash
between the answer and the write cannot lose the fiscal act. The article 29-A
window is enforced here in Mexico City time: a request after the annual return
month of the invoice's fiscal year answers `BAD_REQUEST` naming the deadline.

The provider's six states map to four outcomes — `canceled`, `acepted` and
`expired` (positive ficta) are all `cancelled`; `active` means not cancellable and
returns the row to `issued`; `rejected` keeps the invoice valid. A provider
refusal returns the row to `issued` with the reason recorded instead of leaving it
pending forever, and a lost acuse is logged, never fatal.

Two paths keep that state fresh. Reading the history refreshes up to five pending
rows — those whose receiver window closed or that nobody checked in fifteen
minutes — which keeps the first read accurate. A fifteen-minute cron
(`scheduled` in the Worker, see `[triggers]` in `wrangler.toml`) sweeps pending
rows across every account, so an account that never opens its history still gets
the positive ficta recorded. Both are bounded to five rows per run.

## Invoice history

`billing.invoices.list` returns the caller's invoices except PAC rejections
(offset pagination, newest first) with `status` and `hasXml`/`hasPdf`, and
`billing.invoices.downloadUrl` authorises one invoice and returns a five-minute
presigned R2 URL. The signature carries `response-content-disposition`, so R2
serves `CFDI-<uuid>.pdf|xml` as a named download and no object byte crosses the
Worker. A failed archive answers `CONFLICT`; a foreign or missing invoice answers
`NOT_FOUND`. What remains is the account welcome and verification emails, which
wait on the signup flow. Without `RESEND_API_KEY` no notifier is constructed, so
nothing is sent. That remaining wiring is tracked in `odd/tasks/backlog.md`.

## Listener status

`listener.getStatus` resolves the requested station from D1 (or the in-memory
station repository in the Node harness), answers `NOT_FOUND` for unknown ids and
returns the persisted `streamUrl`. `listeners` is a deterministic simulated
count computed in the endpoint (`domain/radio/simulated-listeners.ts`): no D1
writes, no feature flag. A heartbeat was evaluated and discarded for cost; see
`docs/specs/SPEC-live-listener-count.md`.

## Layout, and the one rule that keeps it safe

| Path                                 | Side   | Reachable from a browser or React Native  |
| ------------------------------------ | ------ | ----------------------------------------- |
| `src/client.ts`                      | shared | yes — the only safe entry for clients     |
| `src/domain/radio/listener.ts`       | shared | yes — schemas only (subpath `./listener`) |
| `src/shared/stream-proxy.ts`         | shared | yes — zero-import stream proxy core       |
| `src/server/http/app.ts`             | server | no — the portable fetch handler           |
| `src/server/worker.ts`               | server | no — Cloudflare Workers entry             |
| `src/server/trpc/router.ts`          | server | no — evaluates `initTRPC.create()`        |
| `src/server/server.ts`               | server | no — node:http bridge to `app.ts`         |
| `src/server/http/middleware/cors.ts` | server | no                                        |
| `src/server/env.ts`                  | server | no                                        |
| `src/infrastructure/email/`          | server | no — renderer, adapter and copy           |
| `design/email-templates/`            | design | no — SPEC, template contract and samples  |
| `src/server/main.ts`                 | server | no — starts the Node process              |

**Never re-export `server.ts`, `cors.ts`, `env.ts` or `main.ts` from
`index.ts`.** Clients import subpaths (`@aqui-suena/api/client`), so Metro and
Next only bundle what they actually reach; adding a server export to the root
would drag `node:http` into the mobile and web bundles. The dependency-cruiser
rule `client-never-imports-server-entry` fails the build if a client imports
anything other than the client-safe entries.

## Directory conventions

- **Reuse before writing:** search the existing domain ports, use cases,
  adapters, shared utilities, formatters and tests first. Extend or compose the
  existing implementation instead of creating a parallel helper or duplicate
  behavior; add new code only when the existing abstraction cannot fit cleanly.
- `src/domain/<context>/` holds one bounded context. Use a singular or mass noun
  when the folder models one concept (`billing`, `directory`, `email`, `media`,
  `radio`, `support`), and the plural of the feature when it groups several
  (`ads`, `accounts`, `subscriptions`, `payments`).
- `src/domain/plans/` is the shared kernel: the plan catalog and its
  entitlements. It imports no other domain module, so billing, directory, ads
  and support can all depend on it without coupling to each other.
- `src/domain/billing/` subdivides into `subscriptions/`, `payments/` and
  `invoices/`, each further split into `use-cases/` (orchestration), `model/`
  (value objects and repository interfaces) and `ports/` (adapter interfaces and
  notifiers). Billing may depend on directory (a downgrade hides businesses) and
  on accounts (an invoice reads the fiscal profile), never the reverse;
  `directory/rules/retention.ts` owns the hiding and retention helpers and a
  cruiser rule enforces the accounts → billing direction.
- `src/infrastructure/<context>/` mirrors the domain module it implements. One
  adapter per port; no business rules.
- `src/testing/` holds test-only doubles (`FakeEmailSender`, the `Fake*Notifier`
  classes). Production files must never import it; the `pnpm arch` rule
  `production-must-not-import-test-support` enforces that, with `.test.ts`
  files exempt. In-memory adapters that production also uses
  (`InMemoryObjectStorage`, `InMemory*Repository`) stay next to their port, not
  here.
- `src/server/composition/` is the only place that picks drivers. Both entry
  points share it: adding a repository means editing `repositories.ts` once.
- Directory mutations are owner-scoped: `domain/directory/rules/authorization.ts`
  owns `assertOwnsBusiness`, and the server adapter maps a denial to
  `NOT_FOUND` so a foreign resource never leaks its existence. Public
  `list`/`getById` reads filter `hidden_at IS NULL`; owner reads use
  `getByIdForOwner`/`listByAccount` and stay unfiltered. `businesses.getById`
  returns the visible business plus `isOpen` derived server-side from its hours,
  timezone and server clock (`isOpenNow`); `delivery` passes through unchanged
  and `businessDetailViewSchema` validates both fields for the detail card.
- Client-caused failures use typed domain errors, mapped once in
  `server/trpc/trpc.ts`: `ValidationError` → `BAD_REQUEST`, `NotFoundError` →
  `NOT_FOUND`, `ConflictError` → `CONFLICT`. A missing or foreign entity is
  `NOT_FOUND`, never `null`/`false`. Persisted values are parsed on read
  (`parsePlanId`, `parseBusinessCategory`, `parseSubscriptionStatus`,
  `parsePaymentStatus`); an unknown value raises `DataIntegrityError`, which is
  logged with its field and value and answered as a generic
  `INTERNAL_SERVER_ERROR`.
- `packages/api/design/` holds design artifacts (specs, the template contract,
  pre-rendered samples). Nothing there is imported at runtime.
- Layer rules are enforced by `pnpm arch`: `domain` cannot import
  `infrastructure` or `server`; `infrastructure` cannot import `server`;
  `directory` cannot import `billing`; `plans` cannot import any other domain
  module; and no file may form a dependency cycle. Tests are exempt from the
  layer rules because they may wire real adapters.

## Origin contract per platform

CORS is a browser mechanism, not authentication. The policy distinguishes three
shapes:

| Client                | Origin header            | Result                 |
| --------------------- | ------------------------ | ---------------------- |
| Web (dev)             | `http://localhost:3000`  | allowed                |
| Desktop (Linux/macOS) | `tauri://localhost`      | allowed                |
| Desktop (Windows)     | `http://tauri.localhost` | allowed                |
| Mobile (React Native) | none                     | allowed                |
| Anything else         | any other value          | `403`, no CORS headers |

A missing `Origin` is allowed on purpose: React Native's fetch sends none, and
rejecting it would break Android and iOS. Do not treat "no origin" as trusted —
authentication belongs on the route, not on CORS.

Production web domains are added through `ALLOWED_ORIGINS`; the three platform
origins stay on by default.

### Base URL per client

- **Web**: same-origin in the browser, so a relative `/trpc` works; the server
  build rewrites `/api/stream` to this server's `/stream`, so the browser keeps
  its old URL. Set `NEXT_PUBLIC_API_BASE_URL` when the API is on another host.
- **Desktop**: absolute URL from `NEXT_PUBLIC_API_BASE_URL`, baked at build time,
  because the packaged app runs on `tauri://localhost` and has no server of its
  own. The Tauri bundle is a static export, so it cannot host route handlers.
- **Mobile**: `EXPO_PUBLIC_API_BASE_URL`, inlined at bundle time. Changing it at
  runtime is impossible; it must be passed when the bundle is built. Native also
  needs `EXPO_PUBLIC_STREAM_BASE_URL` for the `/test-streams` fixtures served by
  the web deployment; see `apps/mobile/STAGING.md`.

## Why a static desktop client is safe here

The desktop bundle is a client. Anything that needs a secret — database access,
chatbot API keys — runs in this process. A key embedded in a distributable
binary is extractable, so "the backend runs inside the app" is never an option
for a public build, no matter how convenient it looks.

## Support conversation context

`support.chat` accepts optional `conversationId` and `conversationToken`
credentials and returns the conversation credentials, including the
server-provided `expiresAt`; the UI drops an expired credential locally without
a request. `support.history` restores the recent text turns. Conversations and
sanitized text turns live in `support_conversations` and `support_messages`;
listener images are never stored. The model receives at most the last 12 messages and 4,000 characters as
role messages, and short follow-ups inherit the previous user turn for the scope
gate and retrieval. Short answers to the deterministic directory clarification
(`de comida`, `plomería`, `ferretería`, `a domicilio`, `de tacos`, and similar)
also combine with the previous user turn from the stored assistant message and
resolve through the deterministic directory path, which orders paid businesses
first and renders every business as a clickable card. Assistant category chips
ask natural questions (`¿Qué negocios de comida hay?` and localized category
equivalents); those category overview questions return a single deterministic
guide paragraph that lists up to three real visible product or service names
registered for the category (with `y más` / `and more` only when more exist) and
invites more detail, instead of a business list or cards; categories without
registered offering names use a generic sentence without invented examples. The
`Todos` chip is removed. `Busca negocios` / `Find businesses` return the
directory clarification.

The `supportConversations` flag (Flagship, with
`SUPPORT_CONVERSATIONS_ENABLED` as the fallback) gates persistence and is off by
default in code and production, and enabled in staging. Retention is 24 hours; the scheduled worker cleanup
deletes expired rows and their messages, and account deletion removes the
account's conversations. Blocked, off-topic and failed turns create no rows.
Authentication binds a conversation to its account; anonymous conversations use
a 32-byte token whose SHA-256 hash is the only stored form. Enabling the flag in
production requires the privacy notice update to be approved.

## Support vocabulary and semantic catalog

The support assistant has two optional D1-backed retrieval indexes besides
media:

- **Vocabulary index:** `support_vocabulary_terms` stores folded terms with
  phonetic, prefix and tail keys derived from visible products, services,
  businesses and categories, with a live-catalog fallback. The composed D1
  repositories sync it on catalog writes, and
  `POST /admin/backfill-support-vocabulary?limit=&cursor=` rebuilds it in
  bounded batches.
- **Semantic catalog index:** `support_catalog_embeddings` stores one
  768-dimension `embeddinggemma-2` vector per visible business and product with
  its document, model and content hash (migration
  `0024_support_catalog_embeddings.sql`). `RetrieveSupportCatalog` scores
  candidates with `0.6 * max(0, cosine) + 0.4 * keyword coverage`, drops scores
  below 0.3, returns at most 5 and breaks ties by kind and target id. The chat
  uses matches only as structured product or directory filters; writes
  invalidate a business's vectors, retrieval filters by the active model, and
  `POST /admin/backfill-support-catalog?limit=&cursor=` re-embeds missing,
  changed or old-model entries in bounded batches (default 10, max 25). Run the
  backfill once after deploy and after catalog edits; without AI or embeddings
  the lexical path keeps answering.

## Low-confidence suggestions

Low-confidence `support.chat` outcomes include an optional `suggestions` array
in the Valibot contract (`supportSuggestionSchema`), bounded to four entries,
80-character labels and 120-character queries. Each entry is
`{ kind: "corrected_query" | "product" | "category", label, query }` with
Spanish/English labels from `SUPPORT_SUGGESTION_STRINGS` and data-driven
category group labels. `buildSupportSuggestions` in
`src/domain/support/answer/support-suggestions.ts` is deterministic and consumes
the existing visible vocabulary, product query parser and fuzzy matcher with no
AI calls or budget usage. Suggestions attach to product search misses,
directory product-filter misses and AI validation fallbacks (with visible
profile product candidates); successful, blocked, off-topic, error, budget and
no-open paths omit the field. Vocabulary failures degrade to the existing
low-confidence reply. The shared chat UI in `packages/ui/src/support-chat/`
renders the latest assistant message's suggestions as wrapping chips, sends the
selected `query` through the normal chat flow and hides them on the next turn;
restored history does not include suggestions.

## Learned-variant lexicon

`src/domain/support/lexicon/` implements the optional D1-only feedback loop
that learns frequent accepted corrections without AI calls or AI budget usage.
When a low-confidence reply carries suggestions, `SupportChat` records
normalized bounded `(variant, canonical)` pairs in
`support_feedback_events` and, for server-persisted conversations, stores the
offered suggestion queries in `support_suggestion_offers`. When the next turn
of the same conversation sends an offered query, an `accepted_correction` event
is recorded and the pending offers are cleared; the raw message, account id and
IP address are never stored in feedback rows. Blocked, off-topic and failed
turns still produce no suggestions and therefore no feedback.

The 15-minute worker cron calls `support-feedback-maintenance`, which groups
unexpired events by pair and promotes a variant into `support_learned_variants`
only when the provisional policy is met: minimum frequency `3`, acceptance
confidence `0.6` (`accepted / unresolved`), a visible canonical term, no known
catalog term as the variant and no ambiguous tie for the same variant. Learned
variants are bounded to `500` rows (oldest trimmed first). Events and pending
offers expire after `24` hours, learned variants after `30` days without a
refresh, and the same job always deletes expired rows. Read paths merge learned
variants into `SupportVocabulary.variants` only after checking the canonical
term against the current visible vocabulary, so hidden or deleted businesses
are excluded; `correctTermWithVocabulary` and `D1ProductCatalogSearch` apply
them in deterministic product correction. Migration
`0025_support_learned_variants.sql` adds the three tables; it is applied in
staging.

The feature is gated by the `supportLearnedVariants` Flagship flag with
`SUPPORT_LEARNED_VARIANTS_ENABLED` as the fail-closed environment fallback. The
code default and both `wrangler.toml` environment fallbacks are `false`; the
staging Flagship app enables the flag (`on`, no targeting rules) for
validation, while production remains off until the thresholds and privacy
review are approved. With the flag off no feedback is recorded, no learned
rows are read during correction and no variants are promoted, while
expired-row cleanup still runs. Pending offer correlation requires persisted
conversations; stateless low-confidence turns only contribute unresolved events.

## Support chatbot retrieval (Vectorize) and AI Gateway

The `support.chat` router builds its plan-catalog context through the
`PlanCatalogRetriever` port (`src/domain/support/answer/plan-catalog.ts`). Two
implementations:

- `FullCatalogRetriever` (default): injects every plan into the prompt. Used
  in tests, local dev, and whenever the Vectorize binding is absent.
- `VectorPlanCatalogRetriever`: embeds the question (Workers AI
  `@cf/baai/bge-m3`), queries the Vectorize index, and injects the top-K
  plans by similarity score. Any embedding or index failure falls back to the
  full catalog — the chatbot never breaks because of the RAG layer.

### Enabling Vectorize (optional)

1. Create the index:
   `npx wrangler vectorize create aqui-suena-plan-catalog --dimensions 1024 --metric cosine`
   (1024 = `@cf/baai/bge-m3` output dimensions; free tier: 30M queried
   dims/month, 5M stored dims, 100 indexes — ample for the plan catalog).
2. The `[[vectorize]]` block is already active in `wrangler.toml` for both the
   default and `staging` environments; change `index_name` if you used another.
3. Deploy, then seed once: `curl -X POST <worker-url>/admin/seed-vectors -H "Authorization: Bearer $ADMIN_TOKEN"`.
   The route requires the `ADMIN_TOKEN` var/secret and returns 404 without
   it. It embeds every active plan from D1 and upserts the vectors.

### Enabling AI Gateway (optional)

1. Dashboard → AI → AI Gateway → create a gateway (e.g. `aqui-suena`).
2. Put its id in `AI_GATEWAY_ID` (a `[vars]` entry in `wrangler.toml`).
3. Redeploy. AI calls then flow through the gateway (free analytics,
   caching, and rate limiting; the 5% fee only applies to Unified Billing
   credits, which we do not use).

### Media context feature flags (T4)

Photo and flyer ingestion is gated by the `mediaContext` flag. Flagship is the
primary backend; `MEDIA_CONTEXT_ENABLED` is the fail-closed fallback used when
the binding is absent or fails.

- The `[[flagship]]` binding is active for both environments; the app IDs live
  in `wrangler.toml`. The binding takes precedence over the environment
  fallback.
- Production keeps the flag default `off`; staging keeps it `on`.
- Production also keeps `MEDIA_CONTEXT_ENABLED = "false"` and staging `"true"`
  as a fallback if the binding is removed.
- The local Flagship store starts empty, so local evaluations return `false`
  until a local flag is created or pulled with
  `npx wrangler flagship flags pull <APP_ID>`.
- The flag gates the photo/flyer triggers, the retry cron, the media context in
  `support.chat`, `support.describeImage` and listener image queries; migrations
  and repositories stay available.

### Media plan priority and highlighted block

The highlighted `Destacado` block in `support.chat` resolves each candidate
account's plan from its active subscription (`AccountPlanResolver`), not from the
denormalized `accounts.plan_id`. Media ingestion writes the same
subscription-derived plan into the insight document. The block is omitted when
the answer cites no evidence business (for example, a plan-only answer) or when
no relevant paid alternative exists.

For a product-specific question, the block is limited to paid businesses whose
visible product catalog or media text matches the product query. Category groups
such as `postres` match any dessert alternative; specific products such as
`tacos de bistek` require every term.

Directory questions that name a weekday read that day's hours and do not use
`openNow`; questions without a day keep the current-open behavior. Relative days
(`hoy`, `mañana`, `pasado mañana`, `today`, `tomorrow`) resolve with an injected
clock in `America/Mexico_City`; "en la mañana" refers to today, not tomorrow.
Day questions also accept an after-time filter (`después de las 10 am`,
`after 10 am`) that is removed from the product query and keeps only that day's
schedules reaching past the requested minute, echoing the 12-hour time in the
intro and fallback replies; classified trade nouns such as `plomería` are
excluded from the product query when the classification resolves, while
product-capable HVAC wording such as `aire acondicionado` remains a product
filter.
When a product filter succeeds with zero matches, the answer lists the
businesses with hours that day and says no product matched. Common chat variants
are normalized before scope and intent, and business names match token by token
with bounded edit distance plus Spanish s/z and b/v equivalence, so "El zason de
Ale" resolves to the visible "El Sazón de Ale".

### AI budget caps (T8)

Every Workers AI call on the support paths reserves its estimated cost in
`ai_usage` before the request and, when the model reports tokens, reconciles the
reservation to the actual usage. One conditional D1 upsert enforces the daily
and monthly neuron budgets atomically, so concurrent requests cannot overshoot.

`wrangler.toml` sets the same values for production and staging:

| Variable                   | Value    | Meaning                                                     |
| -------------------------- | -------- | ----------------------------------------------------------- |
| `AI_ENABLED`               | `true`   | Master switch; anything but `true` blocks every AI call.    |
| `AI_DAILY_NEURON_BUDGET`   | `10000`  | Workers Free daily allowance; enforced in `block` mode.     |
| `AI_MONTHLY_NEURON_BUDGET` | `310000` | Cumulative cap across days; always enforced.                |
| `AI_OVERAGE_MODE`          | `block`  | `block` stops at the daily cap; `allow` bills paid overage. |

Parsing is fail-closed: a missing switch or an invalid limit disables AI instead
of leaving it unlimited, and an unknown overage mode falls back to `block`. The
Workers AI neuron quota is per Cloudflare account, so staging and production
share the daily pool; `ai_usage` counts only this application's calls. Paid
overage stays disabled until a Workers Paid deployment is approved. When a cap
is reached the assistant makes no AI call, bills nothing and returns the
deterministic budget fallback; media retrieval degrades to keyword-only and the
plan path to the full catalog. Blocked ingest calls keep the insight `failed`
with its attempt counter restored, so the retry cron resumes when the budget
resets.

### Owner image descriptions (T9)

`support.describeImage({ mediaId })` (authenticated) generates the caption of one
work or product image on demand, stores it in `media_insights` and re-indexes the
FTS row; a second request returns the stored caption without a model call. It is
gated by `supportAssistant` and `mediaContext`, consumes the `caption` neuron
budget and never re-embeds the image. The vision adapter sends the stored image
bytes as a base64 data URI; remote image URLs are not reliable for the current
Moondream deployment, so OCR and captions do not depend on signed URLs.

### Listener image queries (T10)

`support.chat` accepts an optional `image: { mime, data }` (raw base64, JPEG/PNG/
WebP, max 2 MB decoded); the client resizes and strips EXIF/GPS. A confident
visual match answers deterministically from the public candidate pool; a weak
match spends at most one budgeted `vision` describe call before the hybrid text
retrieval. The image is never persisted, the client IP is hashed for a 10/day
per-IP cap in `ai_usage`, and the global neuron budget still applies. The
endpoint requires `supportAssistant` and `mediaContext`.

### Support chat moderation and CSAM handling

`support.chat` runs text moderation before the scope gate, retrieval and the
answer model. The local es-MX profanity lexicon always runs; when
`OPENAI_API_KEY` is present, `omni-moderation-latest` also checks the text (it
fails open) and listener images (fail closed). Flagged attempts are counted per
IP/account in `ai_usage` kind `moderation`; three attempts in a UTC day block the
scope. Owner image uploads are moderated in `media.confirm` after the R2 object
and magic bytes are read and before the `media` row is created; a rejected image
is deleted from R2 and counted in `ai_usage` kind `image_moderation`.

### Report content

`support.reportContent` is public and rate-limited by the same HTTP middleware as
the rest of the API. It accepts `targetType` (`business`, `media`, `spot`),
`targetId`, a designed `reason` and optional `details`; it stores the target, the
resolved business, the reason and a SHA-256 hash of `cf-connecting-ip`, never the
reported content. Media targets must match the media kind (`spot` only accepts
`spot-audio`). A missing target answers `NOT_FOUND`.

Reviewers read the queue through `GET /admin/content-reports` and resolve an item
through `POST /admin/content-reports/:id/resolve` with
`{ "status": "actioned" | "dismissed", "block": boolean }`. Blocking hides the
business through `hidden_at`, so every public listing and detail route stops
serving it. The UI submits from the business detail report action and from the
landing report link.

The CSAM Scanning Tool has no public API in the current Cloudflare docs. Enable
it manually per zone: dashboard → **Caching** → **Configuration** → **CSAM
Scanning Tool** → **Configure**, and provide the notification email. Cloudflare
then compares cached content with known CSAM lists and emails detections. The
tool is a legal backstop for cached content, not a general adult-content
classifier; suspected CSAM is never sent to the moderation provider as a test or
fixture. A custom domain attached to a Cloudflare zone is required: the current
`*.pages.dev` deployment cannot enable this setting, so it remains pending until
the production domain is attached.
