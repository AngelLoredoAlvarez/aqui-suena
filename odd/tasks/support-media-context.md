# Support media context: flyers, work photos and product photos

Objective: extend the support chatbot with grounded context derived from listing
media. A flyer is OCR'd, work and product photos are embedded with their
structured listing facts, and `support.chat` answers only from the retrieved
evidence. Free-tier constraint: D1 + Workers AI + FTS5/cosine, no media
Vectorize, no AI Search. Design source: `docs/specs/SPEC-support-media-context.md`.
Implementation branch: `feat/media-insights-grounding`, based on `main` at
058a9a6. Pull requests: #171 (T1), #172 (T2), #173 (T3), #174 (T4), #175 (T4b),
#176 (BLOB fix), #177 (T5), #178 (T6), #179 (plan priority docs), #180 (T7) and
#181 (global assistant switch), #182 (T8), #183 (T9), #184 (T10), #185 (T11)
and #186 (T12) — all merged or open. T12 runs on
`verify/support-media-context`, based on `main` at 2ef3d81; PR #186 (open). Test
runner: `vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: Attaching a flyer creates a `media_insights` row with `ocr_text`, a
  canonical document, a 768-value embedding and `status = ready`, linked to the
  business and flyer.
- S2: Attaching a work photo or product photo creates a row with structured
  work/product context and an image embedding; no OCR is attempted.
- S3: Re-attaching unchanged media performs no model call and keeps one row.
- S4: Shared retrieval returns only public media attached to visible businesses.
- S5: Keyword queries find flyer terms through FTS5.
- S6: Semantic queries without exact words retrieve related media through cosine.
- S7: Answers contain only facts present in the evidence; missing facts produce
  an explicit "no data" answer and a human-support hint.
- S8: Post-validation rejects invented prices, phones, hours and business IDs.
- S9: When the configured daily or monthly neuron budget is exhausted, no AI
  call is made and nothing is billed; the fallback is deterministic. The budget
  is configured per environment with fail-closed parsing, and paid overage stays
  disabled (`overage: block`).
- S10: Deleting a photo/flyer or hiding a business removes or invalidates its
  insights and retrieval stops returning them.
- S11: A listener image query does not persist the image and obeys its cap.
- S12: The implementation updates the spec, the chatbot spec, the README and this
  document, and the new paths have tests.

## Tasks

- T1 — S1/S9 — inline — migration for `media_insights`, FTS5 and `ai_usage`; schema and indexes — DONE; RED 14/14 new tests failed (no 0018 migration, no schema exports); GREEN 14/14 passed, db suite 54 passed, no migration drift — commit d8b96bc
- T2 — S1/S2 — inline — repository and ports (`MediaInsightsRepository`, embedding, OCR/caption) — DONE (ports/repository only; S1/S2 end to end land in T3); RED 6 test files failed (missing modules); GREEN 20/20 passed, API 187 files / 1587 tests passed — commit 741e359
- T3 — S1/S2/S3 — inline — ingest use case with `content_hash`, status and retry — DONE (use case only; triggers in T4); RED 4 files failed (2 missing modules, 2 missing `listRetryable`); GREEN 26/26 passed, API 189 files / 1604 tests passed — commit 6517d08
- T4 — S1/S2/S10 — inline — triggers in the photo and flyer routers plus `ctx.waitUntil`, the retry cron, and the Flagship-backed `FeatureFlags` port with fail-closed env fallback — DONE: code, tests, env fallback, cron and Flagship bindings (prod default `off`, staging default `on`); RED 7 files failed; GREEN 52 focused / API 194 files 1629 tests — commit 49db963
- T4b — S1/S2 — inline — write controls: retry batch reduced to 5, daily purge of exhausted failed rows in batches of 100, and no-op photo/flyer updates skip ingestion — DONE; RED 7 failed; GREEN 70 focused / API 194 files 1638 tests / full 2298 tests — commit 396e922
- T5 — S5 — inline — FTS5 sync and keyword retrieval — DONE: `MediaInsightKeywordIndex` port plus D1 adapter, `IndexedMediaInsightsRepository` application-managed sync (ready public indexed, pending/failed/private withdrawn), and safe FTS5 query building; RED 4 files failed (missing modules); GREEN 29 focused / API 198 files 1668 tests / full suite green — commit fe5d3c4
- T6 — S4/S5/S6/S10 — inline — retrieval service: public/visibility filters, candidate cap, cosine, ranking — DONE: `MediaInsightCandidates` port plus D1 adapter, pure cosine, hybrid keyword+semantic `RetrieveMediaInsights`, composition wiring; RED 5 files failed (missing modules and helper); GREEN 32 focused / API 202 files 1700 tests / full suite green — commit a3fa738
- T7 — S7/S8 — inline — evidence pack, system prompt, post-generation validation and the accepted F highlighted-alternatives block (paid plan priority, metrics) in `support.chat` — DONE: bounded evidence pack with business/hours/product/work/OCR and signed URL, evidence-only bilingual prompt, price/phone/time post-validation with safe fallback, labeled paid block (2 Comercios + 1 Oficios, same category), plan/category metadata in T6 matches, `assistant_stats` citation/impression counters, `mediaContext` flag and composition wiring; RED/GREEN evidence in L31 — commit 46ebe57
- T8 — S9 — inline — `ai_usage` caps and deterministic fallbacks — DONE: split measurement (`AiUsageLedger` + D1 adapter), policy (`AiBudgetPolicy` + `ConfiguredBudgetPolicy`) and enforcement (budgeted AI adapters at the boundary) with fail-closed env parsing; atomic conditional upsert for daily/monthly reservation, reconciliation to reported token usage, budget fallback for chat, full-catalog/keyword-only retrieval degradation and retryable blocked ingests; RED/GREEN evidence in L33 — commit cc4fc6e
- T9 — S2/S3 — inline — owner on-demand caption for a specific work/product image: authenticated `support.describeImage({ mediaId })`, idempotent, budgeted, caption-only `updateCaption` with FTS resync and no re-embedding — DONE: use case, repository method, endpoint, composition wiring and tests; RED/GREEN evidence in L35 — commit 4a9fa5e
- T10 — S11 — inline — listener image query without persistence: optional `support.chat` image, hashed per-IP daily cap, image embedding plus cosine match, one budgeted vision fallback, deterministic replies and no storage/logs — DONE: use case, quota, adapters, context hash, composition wiring and tests; RED/GREEN evidence in L37 — commit a7cf07a
- T11 — S12 — inline — tests, README, specs and task log — DONE: audited every acceptance path against its tests, refreshed the media and chatbot specs (status, contract, dependencies, phases, references, open questions), both READMEs and this log; verification in L38 — commit 9dc2207
- T12 — S1..S12 — delegated — independent verification of the candidate — DONE: the independent verifier ran the full suite plus spec-derived probes; S1-S12 PASS after fixing two blockers (S8 business IDs/short phones and stale insight withdrawal on logo/product detach) and one regression in the fix; advisories recorded in L39 — commit 0d0557b

Route notes: T1-T11 stay inline unless a delegation trigger fires (parallel
units, context backstop). T12 is the independent verifier required by the risk
of changing persisted data. Each task lands with its code, tests and docs in one
work unit; no task is marked done without observed evidence.

## Verification

- Focused tests: the new media/support tests per package.
- `pnpm -r typecheck`
- `pnpm exec biome check .`
- `pnpm arch`
- `pnpm --filter @aqui-suena/db db:generate` (no migration drift)
- `pnpm test`
- `pnpm -r test:coverage`
- Manual probes against local D1 with one flyer, one work photo and one product
  photo; verify FTS5 keyword retrieval, semantic retrieval, refusal on missing
  evidence, hidden-business exclusion and cap exhaustion.

## Log

- L1: Objective — add grounded media context to the support chatbot on a
  dedicated implementation branch, using D1 + Workers AI + FTS5/cosine and
  staying inside the Workers Free limits.
- L2: Docs baseline — branch `docs/support-media-context` created from `main` at
  a44662a on 2026-12-02. This document and
  `docs/specs/SPEC-support-media-context.md` are the only changes on this
  branch; no implementation started.
- L3: Decision — Recommendation A selected. The media Vectorize index is
  rejected for the Free plan because queried dimensions scale with index size;
  AI Search is rejected as the primary path because it includes 1,000 semantic
  queries/month and bills overage. Vectorize remains only for the plan catalog.
- L4: Implementation constraints — ingest triggers at `photos.create/update` and
  `flyers.create/update`, not `media.confirm`; the `AI` binding already exists;
  FTS5 needs a raw-SQL migration; only public listing media is indexed; owner
  data is read directly from D1; candidate retrieval is capped for the 10 ms
  Workers Free CPU budget.
- L5: Current model facts are dated 2026-12-02 in the spec: embeddinggemma-2 is
  768-dimensional, multimodal and costs 154 neurons/M input tokens; Moondream
  3.1 costs 27,273 neurons/M input and 90,909/M output; Workers AI includes
  10,000 neurons/day.
- L6: Pending — implementation branch not created; all tasks are `PENDING`. Open
  questions (candidate cap, derivative pipeline, FTS5 table shape, caption
  budgets, moderation) are listed in the spec.
- L7: T1 decisions — `media_insights.visibility` defaults to `private` so a row
  created without an explicit scope cannot leak into shared retrieval;
  `document` is `NOT NULL DEFAULT ''` because pending rows exist before ingestion
  fills it; `media_insights_fts` is a standalone FTS5 table keyed by `media_id
  UNINDEXED` (application-managed sync, chosen over external-content triggers so
  the row keeps the media key retrieval joins on). Drizzle cannot model virtual
  tables, so the FTS5 DDL is appended to the generated migration and documented
  in `packages/db/MIGRATIONS.md`; D1 excludes virtual tables from `d1 export`.
- L8: T1 evidence — branch `feat/support-media-context` created from `main`
  38dacff. Files: `packages/db/src/schema/media.ts` (`mediaInsights`),
  `packages/db/src/schema/ai.ts` (`aiUsage`), migration
  `0018_outgoing_post.sql` plus snapshot, tests
  `packages/db/tests/migrations/0018-media-insights.test.mjs` and the schema
  metadata assertions in `packages/db/src/schema.test.ts` (the
  `src/schema/` directory holds Drizzle definitions only). RED: 14 failed.
  GREEN: 14 passed; full db suite 54 passed; `db:generate` reports no schema
  changes. Uncommitted by instruction.
- L9: T1 verification — `pnpm arch` clean (720 modules, 2010 dependencies);
  `pnpm -r typecheck` clean; `pnpm exec biome check .` clean (861 files);
  `pnpm test` clean (db 54, api 1567, ui 479, player 66, mobile 32, web 12,
  config 14); `pnpm -r test:coverage` clean, db coverage 52.94% statements /
  38.46% functions above the 47/31 thresholds. No commit created.
- L10: T8 design note — budget policy. Separate three concerns: measurement
  (`ai_usage` rows), policy (`AiBudgetPolicy` port injected at the composition
  root), enforcement (support use case before every AI call). One parameterized
  policy (`dailyNeurons`, `monthlyNeurons`, `overage: block | allow`), not one
  class per Cloudflare plan. Configuration comes from `WorkerEnv` and
  `wrangler.toml` per environment (`AI_DAILY_NEURON_BUDGET`,
  `AI_MONTHLY_NEURON_BUDGET`, `AI_OVERAGE_MODE`, `AI_ENABLED`); parsing must be
  fail-closed: missing or invalid values block the AI, never leave it unlimited.
  No schema change is needed: monthly usage is `SUM(neuron_estimate)` over
  `ai_usage.day`, and `neuron_estimate` is the billing unit. Reserve the
  estimated cost atomically before the call (`INSERT ... ON CONFLICT DO UPDATE
  ... RETURNING`) and reconcile with the model-reported usage afterwards; keep
  headroom for concurrent requests. Per-plan AI quotas, if ever needed, extend
  `ENTITLEMENTS` (single source of truth), not the table.
- L11: T8 operational notes — the 10,000 neurons/day allowance is a Workers Free
  plan limit with hard failure at the cutoff; Workers Paid includes the same
  10,000/day and bills $0.011 per 1,000 neurons above it (verified against the
  Cloudflare pricing page on 2026-12-02). The quota is per Cloudflare account,
  so staging and production sharing an account consume the same daily pool;
  `ai_usage` counts only this application's calls. `neuron_estimate` is an
  estimate and must be reconciled with model-reported token usage when
  available. `AI_GATEWAY_ID` provides analytics, caching and rate limiting but
  is not the budget ledger. The current S9 and failure-table wording ("never
  paid overage", "daily cap reached") describes the `overage: block` mode; when
  a Paid deployment is authorized, reword them to "configured budget" before
  enabling `overage: allow`.
- L12: Pending decision — production budget policy (stay on Workers Free or move
  to Workers Paid with a monthly neuron cap). It does not block T2-T7; it must
  be confirmed before T8 enables overage. Default until then:
  `overage: block` at 10,000 neurons/day.
- L13: T1 review cleanup — schema metadata tests consolidated in
  `packages/db/src/schema.test.ts` (the `src/schema/` directory holds Drizzle
  definitions only); non-essential code comments removed from `media.ts` and
  `ai.ts`; the README table lists the new tables; the spec status marks the P0
  foundation as implemented. Pre-commit rerun: `pnpm arch` clean,
  `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (860 files), full
  `pnpm test` clean. `pnpm -r test:coverage` failed only in unrelated
  `packages/ui` tests: 5 s timeouts in a different test on each run while the
  host ran at load average 10.75 with two Android emulators; the db coverage
  that owns this change passes at 52.94% statements / 38.46% functions. Commit
  d8b96bc holds T1.
- L14: T2 design decisions — the domain aggregate and repository port live in
  `domain/support/media-insight.ts`, with typed parsers that reject unknown
  persisted `kind`/`visibility`/`status` values. Embedding and image-to-text
  capabilities are separate ports (`media-embedding.ts`, `media-vision.ts`) so
  the ingest use case depends only on what it needs. `embeddinggemma-2` rejects
  remote image URLs, so the adapter accepts image bytes plus MIME and builds the
  base64 data URI itself; queries use the `task: search result | query: ...`
  prefix on the text `input`, documents use `messages` with
  `title: ... | text: ...` plus the image part. The D1 adapter stores the vector
  through a float32 codec that enforces 768 values / 3072 bytes, upserts by
  `media_id` with `INSERT ... ON CONFLICT ... RETURNING *` (id and `created_at`
  survive updates), and deletes by media. Moondream runs the `query` task with a
  bounded OCR prompt that forbids inference and the `caption` task with
  `caption_length: short`; a missing answer becomes an empty string. An in-memory
  repository mirrors the upsert semantics for future use-case tests. No
  composition wiring or feature flag yet: T3 introduces the ingest use case and
  wires it at the composition root, T4 gates the triggers.
- L15: T2 evidence — files: `domain/support/media-insight.ts`,
  `media-embedding.ts`, `media-vision.ts`; infrastructure
  `d1-media-insights-repository.ts`, `media-embedding-codec.ts`,
  `workers-ai-media-embedding-model.ts`, `workers-ai-media-vision-model.ts`,
  `ai-gateway-options.ts`; memory
  `in-memory-media-insights-repository.ts`; six test files. RED: 6 files failed
  to resolve the new modules. GREEN: 20/20. `pnpm --filter @aqui-suena/api test`:
  187 files / 1587 tests passed. `pnpm arch` clean, `pnpm -r typecheck` clean,
  `pnpm exec biome check .` clean (875 files), `pnpm test` and
  `pnpm -r test:coverage` clean; API coverage 93.34% statements / 83.41%
  branches / 95.35% functions / 94.7% lines. Commit 741e359 holds T2. A later
  full coverage rerun failed only in an unrelated `packages/ui` test (5 s
  timeout, a different test than the T1 flake) with the host at load average
  10.06; `packages/api`, `packages/db` and `packages/player` coverage pass.
- L16: Feature flag decision — T4 adopts Cloudflare Flagship behind a typed
  `FeatureFlags` port (`isEnabled(key, context?)`) with `EnvFeatureFlags` as the
  fail-closed fallback for local Node, tests and environments without the
  binding. Flagship evaluates through the native Worker binding without
  outbound HTTP; `wrangler.toml` gets a per-environment app binding. Defaults
  live in `FEATURE_FLAG_DEFAULTS` and are `false`. The flag gates only runtime
  triggers and retrieval, never the migration or the ports. Flagship is
  functional but still officially public beta and has no published pricing; the
  port keeps the provider swappable. It is separate from the T8 budget cap: the
  flag stops the feature, the cap limits spend. The local Flagship store starts
  empty, so tests use fakes and integration pulls flags explicitly.
- L17: T3 design decisions — `IngestMediaInsight` resolves the media row, its
  photo/flyer attachment, business, account plan and product/work-entry facts
  through ports, so routers stay thin. The canonical document contains business,
  classification, plan, kind, public phone/address, product or work facts and
  flyer OCR. `content_hash` is SHA-256 over the source identity, the source
  document, the embedding model and the prompt versions, so re-attaching
  unchanged media skips model calls while structured changes reprocess. State
  machine: same hash + ready skips; same hash + pending skips; same hash +
  failed retries until the first attempt plus three retries (four attempts
  total); a changed hash resets attempts. Failures store `failed` with a
  500-character bound; `retryFailed` uses the new `listRetryable` query. Logos,
  hidden businesses, unsupported media and missing attachment/context are
  skipped without model calls. Embeddings use the original R2 object for now
  (derivative deferred); OCR uses a signed URL; captions stay null until T9. No
  FTS sync (T5), composition or triggers (T4). A stale `pending` row from a
  crashed invocation is not swept in T3; T4 must handle that sweep.
- L18: T3 evidence — files: `domain/support/media-insight-content.ts`,
  `domain/support/use-cases/ingest-media-insight.ts`, `listRetryable` in the
  repository port plus D1/in-memory adapters, and four test files. RED: 4 files
  failed (2 missing modules, 2 missing `listRetryable`). GREEN: 26/26.
  `pnpm --filter @aqui-suena/api test`: 189 files / 1604 tests passed.
  `pnpm arch` clean (734 modules, 2076 dependencies), `pnpm -r typecheck`
  clean, `pnpm exec biome check .` clean (879 files), `pnpm test` clean (2261
  tests), `pnpm -r test:coverage` clean. API coverage 93.24% statements /
  83.32% branches / 95.43% functions / 94.54% lines. Commit 6517d08 holds T3.
- L19: T4 design decisions — `FeatureFlags` is a typed port with
  `FEATURE_FLAG_DEFAULTS` (`mediaContext: false`); `EnvFeatureFlags` parses
  `MEDIA_CONTEXT_ENABLED` fail-closed (`"true"` only). `FlagshipFeatureFlags`
  uses the native binding when present and falls back to the env adapter when
  the binding throws. `BackgroundTasks` is a server port; the Worker fetch
  captures `ExecutionContext` and passes `ctx.waitUntil`, so photo/flyer
  create/update schedule the ingest without blocking the response. The flag
  check and ingest run inside the background task, with account/business
  context for targeting; unexpected rejections are logged and swallowed. The
  retry cron runs on the fifteen-minute schedule with a batch of 10 and is
  flag-gated. Production sets `MEDIA_CONTEXT_ENABLED = "false"`; staging sets
  `"true"`. Flagship is attached for both environments: production app
  `fd523701-e8d8-444a-9437-43362bce5243`, staging app
  `60198128-c4ee-4dda-a1f5-48e9c0ebc632`, both with a `mediaContext` boolean
  flag (production default `off`, staging default `on`). The binding takes
  precedence over the env fallback.
- L20: T4 evidence — files: `domain/flags/feature-flags.ts`,
  `infrastructure/flags/env-feature-flags.ts`,
  `infrastructure/flags/flagship-feature-flags.ts`,
  `server/composition/feature-flags.ts`, `server/background.ts`,
  `server/routers/directory/media-ingest-trigger.ts`, photo/flyer router
  triggers, `server/jobs/media-insight-retries.ts`, Worker fetch/scheduled
  wiring and `wrangler.toml` env vars. RED: 7 test files failed (5 missing
  modules, 2 missing router scheduling). GREEN: 52 focused tests; API 194
  files / 1629 tests; full suite 2286 tests. `pnpm arch` clean (750 modules,
  2126 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean
  (891 files), `pnpm test` and `pnpm -r test:coverage` clean. API coverage
  93.26% statements / 83.31% branches / 95.22% functions / 94.56% lines.
  Commit 49db963 holds T4.
- L21: Flagship provisioning — created apps `aqui-suena-api`
  (fd523701-e8d8-444a-9437-43362bce5243) and `aqui-suena-api-staging`
  (60198128-c4ee-4dda-a1f5-48e9c0ebc632); created the `mediaContext` boolean
  flag in both (production default `off`, staging default `on`); attached
  `[[flagship]]` and `[[env.staging.flagship]]` bindings in `wrangler.toml`.
  `wrangler deploy --dry-run` validated both environments and reports the
  expected `env.FLAGS` app ID and `MEDIA_CONTEXT_ENABLED` value.
- L22: Retry sweep index — added `media_insights_retry_idx`, a partial index on
  `(updated_at, id)` with `WHERE status = 'failed' AND attempts < 4`
  (migration 0019). The migration test asserts the partial metadata and that
  `EXPLAIN QUERY PLAN` uses the index without a `TEMP B-TREE`, so the cron reads
  roughly the batch instead of scanning every exhausted failed row. D1 still
  counts the table row plus affected index entries on each `media_insights`
  write. Commit aeec58f holds the index.
- L23: Write controls — the retry cron now uses a batch of 5 instead of 10;
  the daily media maintenance deletes exhausted failed rows (`attempts >= 4`)
  in batches of 100 through `IngestMediaInsight.purgeExhausted` /
  `deleteExhausted`. The purge runs once a day instead of every 15 minutes and
  deliberately does not add another index: the database size is bounded by
  D1's 500 MB, so a daily scan is cheaper than extra index writes. Photo
  updates schedule ingestion only when media attachment, kind, product or work
  entry changed; flyer updates only when the media changed. This removes no-op
  reads and reduces D1 write pressure without changing the success path or the
  partial-index read bound. Product/work-entry fact edits without a photo or
  flyer update still need a reconcile/backfill path. Commit 396e922 holds T4b.
- L24: Staging measurement (2026-12-03) — deployed `main` to staging, activated
  a commerce test account and created 10 businesses, 10 work entries and 7
  products. Uploaded 10 flyers, 20 work photos and 21 product photos. The first
  pass exposed a real bug: D1 returns BLOB columns as `number[]`, while the
  codec expected `ArrayBuffer`, so 43 rows failed. Fixed the codec to accept
  `ArrayBuffer`, typed-array views and `number[]`, redeployed, re-uploaded and
  repaired the five stale pending rows; all 51 insights reached `ready`.
  Measured with `wrangler d1 insights` over the re-upload window: the
  `media_insights` upsert ran 146 times with 620 rows written and 201 rows read
  while 56 successful ingests plus roughly 17 retries completed; context reads
  are about 5-6 per attempt. Total window delta (including API, media, photo
  writes and manual status queries) was 1,450 query runs, 1,789 reads and 751
  writes. This confirms one successful ingest is roughly 8-9 rows written for
  the insight upserts alone (~15 including media/photo API writes), not 2; the
  free-tier write budget is the binding constraint at high upload volume. Test
  data remains in staging; T5 FTS and T8 usage counters will add more writes.
  Commit 84631b7 holds the BLOB decoding fix.
- L25: T5 design decisions — the keyword index is a domain port
  (`MediaInsightKeywordIndex`: `sync`, `remove`, `search`) implemented by
  `D1MediaInsightKeywordIndex`. An `IndexedMediaInsightsRepository` decorator
  wraps `MediaInsightsRepository` and keeps the index in sync on every save and
  delete, so routers and use cases never touch FTS5; the Worker composition root
  wires the decorator around the D1 repository. The T1 standalone-table decision
  stands: no external triggers, and the 0018 migration test now guards that no
  trigger references `media_insights`. Only `ready` public insights are
  searchable; pending, failed and private saves withdraw the row so partial OCR,
  structured facts or owner-only media never reach a shared answer. The FTS row
  is keyed by the `media_insights` rowid:
  `INSERT OR REPLACE ... SELECT rowid ... WHERE media_id = ?` replaces it in
  place with one indexed read and one FTS write, avoiding a full FTS scan on the
  hot path. `remove` deletes by the unindexed `media_id`, which scans the FTS
  table; deletes are rare and the table is bounded by the insight count. Search
  tokenizes with `[\p{L}\p{N}]+`, drops duplicates, quotes every term, joins
  terms with `OR` (candidate recall; ranking and the candidate cap belong to T6),
  caps at 16 terms, binds the MATCH value as a parameter and clamps the limit to
  1-100 (default 20). `deleteByMediaId` removes the FTS row after the insight
  delete; orphan FTS rows left by database cascades are inert because retrieval
  joins `media_insights` (T6) and a reconciliation purge remains a later
  concern. A keyword-index failure on a ready save throws, so the ingest marks
  the insight failed and the retry cron reprocesses it; the index is derived and
  rebuildable. Write cost: one FTS row write per successful ingest (the
  pending-save removal matches no row on a first attempt) and two on
  reprocessing.
- L26: T5 evidence — files: `domain/support/media-insight-keyword-index.ts`
  (port, expression builder, limit clamp),
  `domain/support/indexed-media-insights-repository.ts` (sync decorator),
  `infrastructure/support/d1-media-insight-keyword-index.ts` (D1 adapter),
  `server/composition/worker-app.ts` (wiring), the four matching test files,
  `server/local/media-insight-keyword-index.test.ts` (real SQLite FTS5 through
  the D1 adapter and decorator) and the no-trigger guard in
  `packages/db/tests/migrations/0018-media-insights.test.mjs`. RED: 4 files
  failed on missing modules, no tests ran. GREEN: 29 focused tests; support and
  local suites 17 files / 83 tests; migration 0018 9 tests. `pnpm arch` clean
  (758 modules, 2151 dependencies), `pnpm -r typecheck` clean,
  `pnpm exec biome check .` clean (900 files), `db:generate` reports no schema
  changes, `pnpm test` clean (API 198 files / 1668 tests; all 7 tasks),
  `pnpm -r test:coverage` clean (API 93.32% statements / 83.36% branches /
  95.32% functions / 94.59% lines). Commit fe5d3c4 holds T5.
- L27: T6 design decisions — retrieval is split into a
  `MediaInsightCandidates` read port (`list` and `listByMediaIds`) with a D1
  adapter, a pure `cosineSimilarity` helper and the `RetrieveMediaInsights`
  use case behind the `MediaInsightRetriever` port. The D1 adapter enforces the
  hard filters in SQL before any similarity work: `status = 'ready'`,
  `visibility = 'public'`, `embedding IS NOT NULL` and a join to `businesses`
  with `hidden_at IS NULL`; optional business, kind and category filters narrow
  the same query. The semantic pool is capped at 200 rows ordered by
  `updated_at DESC, media_id`; keyword search is capped at 100. Keyword hits
  outside the capped pool are fetched by media id with the same filters, so an
  exact term is not lost when the semantic cap would have excluded it, and FTS
  rows orphaned by cascades resolve to no candidate and disappear. The query
  embedding and the candidate reads run in parallel. Score is
  `0.6 * max(0, cosine) + 0.4 * keywordCoverage`, where coverage is the fraction
  of the capped query terms present in `document`, `ocr_text` or `caption`;
  results below 0.3 are dropped, at most 5 are returned and ties break by
  `mediaId`. A query without searchable terms returns no results without any
  call. Keyword or keyword-candidate failures degrade to semantic-only; a query
  embedding failure degrades to keyword-only; a candidate-list failure
  propagates so T7 can fall back to plans-only. The composition root builds the
  retriever only when the AI binding exists. No migration or new index: the
  proof relies on the existing status index and the current data volume; measure
  before adding retrieval indexes that would raise write cost.
- L28: T6 evidence — files:
  `domain/support/cosine-similarity.ts`, `media-insight-candidates.ts`,
  `media-insight-retriever.ts`,
  `domain/support/use-cases/retrieve-media-insights.ts`,
  `infrastructure/support/d1-media-insight-candidates.ts`,
  `server/composition/worker-app.ts`, the `mediaInsightSearchTerms` export in
  `media-insight-keyword-index.ts`, and four new test files plus a real-SQLite
  integration test (`server/local/media-insight-retrieval.test.ts`). RED: 5
  files failed (four missing modules and the missing term helper). GREEN: 32
  focused tests; support, infrastructure and local suites 21 files / 115 tests.
  `pnpm arch` clean (767 modules, 2190 dependencies), `pnpm -r typecheck` clean,
  `pnpm exec biome check .` clean (909 files), `db:generate` reports no schema
  changes, `pnpm test` clean (API 202 files / 1700 tests; all 7 tasks),
  `pnpm -r test:coverage` clean (API 93.4% statements / 83.54% branches /
  95.43% functions / 94.63% lines). Commit a3fa738 holds T6.
- L29: Plan-priority policy accepted (2026-12-03) — Option F. The assistant
  answers with the most exact evidence first, then appends a labeled `Destacado`
  block with up to two Comercios & Catálogo and one Oficios & Servicios that
  genuinely sell the same product or category, ordered by plan. The block is
  omitted when no relevant paid alternative exists; the main answer stays
  relevance-only and the paid business is never claimed to be better without its
  own evidence. T6 exposes the current account plan metadata; T7 implements the
  block. Assistant impression, citation and click metrics extend the existing
  tiered stats matrix: Comunidad sees organic assistant impressions and
  citations; Oficios adds highlighted-block impressions and clicks; Comercios
  adds product/category detail and date-range exports. Decision source:
  `docs/specs/SPEC-assistant-plan-priority.md`.

- L30: T7 design decisions — `support.chat` keeps `{ message, locale }` and now delegates to `AnswerSupportQuestion`. The use case retrieves plans and media in parallel, builds a bounded evidence pack (top 5 matches) with business name/category/address/phone, hours, media kind, product/work facts, OCR/caption/document and a signed image URL, and sends an evidence-only bilingual prompt with prompt-injection delimitation. T6 matches now carry the current `planId` and `businessCategory`; the worker retriever keeps a 12-match window so the highlighted block can see paid alternatives beyond the main five, while T6 scoring is unchanged. Post-validation collects allowed prices (plan prices, product prices and currency amounts in evidence), phones and times; invented values return a deterministic safe fallback and no block. The highlighted block is a deterministic template appended after a valid answer: up to two Comercios and one Oficios in the same category as the main evidence, excluding businesses cited by name in the answer, ordered by plan priority, labeled `Destacado`/`Featured`; it is omitted when no relevant paid alternative exists. The plan is used only for selection and metrics; the prompt strips `plan:` lines so the model never reveals a business's plan. Assistant metrics are daily counters in `assistant_stats` keyed by day, business, kind and channel: top evidence entries record organic citations and highlighted entries record impressions; click tracking, query-category counters and the owner-facing report are follow-ups because the assistant has no UI yet. `mediaContext` still gates the media path; plan answers work with the flag off. Known limits: business-name invention is prompt-enforced rather than post-validated, and the evidence pack is media-driven (it does not dump every service/product).
- L31: T7 evidence — files: `domain/support/support-locale.ts`, `support-fallbacks.ts`, `support-answer-model.ts`, `assistant-metrics.ts`, `support-evidence.ts`, `support-prompt.ts`, `support-answer-validation.ts`, `plan-priority.ts`, `use-cases/build-support-evidence.ts`, `use-cases/answer-support-question.ts`; infrastructure `workers-ai-support-answer-model.ts`, `d1-assistant-metrics.ts`, memory `in-memory-assistant-metrics.ts`; DB `schema/ai.ts` (`assistantStats`), migration `0020_woozy_blackheart.sql`, migration and schema tests; T6 metadata in `media-insight-candidates.ts`, `media-insight-retriever.ts`, `d1-media-insight-candidates.ts`; server `routers/support/index.ts`, `trpc/router.ts`, `http/app.ts`, `composition/worker-app.ts`; eight new test files. Tests were authored first; the first integrated run surfaced one production failure (the highlighted block treated every evidence business as cited instead of only the names in the answer) and one fixture mismatch, both fixed before the final green. GREEN: 39 new API tests, support/infra/local suites 28 files / 156 tests; migration 0020 and schema tests pass. `pnpm arch` clean (788 modules, 2276 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean, `db:generate` reports no schema changes, `pnpm test` clean (API 209 files / 1739 tests; all 7 tasks), `pnpm -r test:coverage` clean on rerun (the first run hit the known unrelated `packages/ui` 5 s timeout; API 93.4% statements / 83.63% branches / 95.55% functions / 94.58% lines). Commit 46ebe57 holds T7. The T7 answer path is live only when the Worker has the AI binding and the `mediaContext` flag; without AI it returns the existing no-AI fallback, and with the flag off it answers from plans only.
- L32: T8 design decisions — measurement, policy and enforcement are split. `AiUsageLedger` (measurement port) is implemented by `D1AiUsageLedger`: one conditional `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` admits the estimated neurons only while the day's `SUM(neuron_estimate)` and the month's sum over `ai_usage.day` stay inside the limits, so concurrent reservations cannot overshoot; no schema change was needed. `AiBudgetPolicy` (policy port) is implemented by `ConfiguredBudgetPolicy`, one parameterized class (`enabled`, `dailyNeurons`, `monthlyNeurons`, `overage: block | allow`), not a class per plan; per-plan quotas would extend `ENTITLEMENTS`. Enforcement wraps each Workers AI adapter (`BudgetedSupportAnswerModel`, `BudgetedEmbeddingModel`, `BudgetedMediaEmbeddingModel`, `BudgetedMediaVisionModel`), which reserves before the call and settles after it; the chat adapter now returns the token usage the binding reports and the reservation is reconciled to `ceil(input * 4119/M + output * 34868/M)` (published fp8-fast rates; the `-fast` alias has no rate of its own, so this is the conservative basis). Estimates are reservation ceilings from the spec cost table (chat 30, OCR 70, caption/vision 30, embedding 1). Configuration is parsed from `AI_ENABLED`, `AI_DAILY_NEURON_BUDGET`, `AI_MONTHLY_NEURON_BUDGET` and `AI_OVERAGE_MODE`; missing/malformed values omit every AI adapter (fail-closed, never unlimited), an unknown overage mode falls back to `block`, and `block` enforces the daily limit while `allow` skips it and still enforces the monthly one. Blocked behavior: chat returns the deterministic `budget` fallback with no metrics and no highlighted block; plan retrieval falls back to the full catalog; media retrieval stays keyword-only; an ingest call returns `budget_exhausted`, marks the row `failed` and restores its attempt counter so the retry cron resumes after the budget resets. The unbudgeted answer-model fallback in `createAppRouter` was removed: the router receives its use case and the composition root is the only place that builds AI, so no production path can bypass the budget. L12's open decision is resolved for now as `block` at 10,000/day plus a 310,000/month cap; paid overage stays disabled.
- L33: T8 evidence — files: `domain/support/ai-usage.ts`, `ai-budget.ts`, `ai-cost-estimates.ts`, `budgeted-ai-models.ts`, `support-answer-model.ts`, `support-fallbacks.ts`, `use-cases/answer-support-question.ts`, `use-cases/ingest-media-insight.ts`; infrastructure `d1-ai-usage-ledger.ts`, `workers-ai-support-answer-model.ts`; server `composition/ai-budget.ts`, `composition/worker-app.ts`, `worker-env.ts`, `trpc/router.ts`, `http/app.ts`, `wrangler.toml`; eight new test files plus additions to the answer, ingest, adapter, admin-route and worker-app tests and a real-SQLite chat test. RED: the focused run failed 10 files (new modules missing) with 5 assertion failures in the updated answer-model adapter; GREEN: 82 focused tests, then the full API suite. `pnpm arch` clean (806 modules, 2341 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (951 files), `db:generate` reports no schema changes, `pnpm test` clean (API 217 files / 1804 tests; all 7 tasks). The first `pnpm -r test:coverage` run failed only in the known unrelated `packages/ui` 5 s timeout at load average 5.67; the UI package passed on rerun and the final full run passed every suite (API 93.49% statements / 83.96% branches / 95.45% functions / 94.66% lines). Commit cc4fc6e holds T8; PR #182 carries it.
- L34: T9 design decisions — the trigger is the authenticated owner endpoint `support.describeImage({ mediaId })` (selected over a chat-time caption). `DescribeMediaImage` resolves the insight, checks that its business belongs to the caller's account, accepts only `work`/`product` insights in `ready`, and returns the stored caption without a model call when it exists (S3 idempotency). Otherwise it signs the R2 media URL, calls the caption task through the budgeted media-vision adapter (`caption` kind, estimate 30), bounds the text to 500 characters and stores it. The repository gained `updateCaption(mediaId, caption)` instead of a full-row save so a concurrent ingest cannot be clobbered; `IndexedMediaInsightsRepository` re-syncs the FTS row after the update, which makes the caption searchable without changing `document` or recomputing the embedding (semantic retrieval keeps the ingest vector; the caption improves keyword coverage and answer evidence). No schema change. Foreign, missing and unknown images answer `NOT_FOUND` (no existence leak); flyers answer `BAD_REQUEST`; pending/failed insights answer `CONFLICT`; an exhausted budget answers `TOO_MANY_REQUESTS` and stores nothing. The endpoint requires `supportAssistant` and `mediaContext` and answers `SERVICE_UNAVAILABLE` when either is off or the AI/storage graph is absent. Concurrent first requests can both call the model; the budget bounds the duplicate cost and the last write wins. The endpoint is API-only: no UI or chat behavior changed.
- L35: T9 evidence — files: `domain/support/use-cases/describe-media-image.ts`, `media-insight.ts` (`updateCaption` port method), `indexed-media-insights-repository.ts` (shared FTS resync), `infrastructure/support/d1-media-insights-repository.ts`, `infrastructure/memory/support/in-memory-media-insights-repository.ts`, `server/routers/support/index.ts`, `server/trpc/router.ts`, `server/http/app.ts`, `server/composition/worker-app.ts`; tests `describe-media-image.test.ts` plus additions to the indexed/D1 repository, FTS keyword index, support router and worker-app tests; docs updated in the media spec, both READMEs and this log. RED: 13 failures across 6 files (missing use-case module, missing `updateCaption`, missing `describeImage` procedure, missing composition wiring). GREEN: 63 focused tests; full API 218 files / 1829 tests. `pnpm arch` clean (808 modules, 2358 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (953 files), `db:generate` reports no schema changes, `pnpm test` clean (7/7 tasks), `pnpm -r test:coverage` clean (API 93.52% statements / 84.1% branches / 95.49% functions / 94.68% lines). Commit 4a9fa5e holds T9; PR #183 carries it.
- L36: T10 design decisions — `support.chat` accepts an optional `image: { mime, data }` where `data` is raw base64; the parser accepts JPEG/PNG/WebP, decodes it once for validation, caps it at 2 MB and never logs or stores the bytes. The client resizes and strips EXIF/GPS; the server enforces type and size only. `AnswerImageQuery` runs the cheap path first: `embedImage` on the budgeted media embedding model (image-only `messages`, no text task prefix, data URI) and cosine against the same public candidate pool (200 rows); a top score of at least 0.7 is answered deterministically with `Coincidencia visual`, the business name and its product/work/caption/OCR, with no chat or vision model. A weak match spends at most one budgeted `vision` call: a new `describe` capability on the media vision port uses the Moondream query task with a bounded describe-and-transcribe prompt that forbids identifying people, faces, plates or private addresses and inventing facts; the text then goes through the existing hybrid retriever and up to three unique businesses are listed. No match asks for the business name or city. The per-IP cap is a separate count reservation in `ai_usage` (`reserveCount`, scope `ip:<sha256(cf-connecting-ip)>`, kind `vision`, zero neurons) with a 10/day limit; the raw IP is never stored, the global T8 neuron budget still caps the AI calls and the existing HTTP rate limiter stays in front. The context now carries the hashed IP. The endpoint requires `supportAssistant` and `mediaContext` and answers a deterministic unavailable message otherwise. Not implemented: the image-hash result cache, aggregate outcome metrics, server-side EXIF stripping, returning the signed matched-media URL in the text reply, and threshold calibration with real images.
- L37: T10 evidence — files: `domain/support/use-cases/answer-image-query.ts`, `image-query-replies.ts`, `listener-image-quota.ts`, `ai-usage.ts` (`reserveCount` port), `media-embedding.ts` (image port and data URI helper), `media-vision.ts` (`describe`), `budgeted-ai-models.ts`; infrastructure `workers-ai-media-embedding-model.ts`, `workers-ai-media-vision-model.ts`, `d1-ai-usage-ledger.ts`; server `routers/support/index.ts` (image input, caps, flags), `trpc/context.ts` and `trpc/trpc.ts` (hashed client IP), `trpc/router.ts`, `http/app.ts`, `composition/worker-app.ts`; tests `answer-image-query.test.ts`, `listener-image-quota.test.ts` plus additions to the D1/real-SQLite ledger, media embedding/vision adapters, budgeted models, support router, context and worker-app tests. RED: 10 files failed (three missing modules plus missing `embedImage`, `describe`, `reserveCount`, image parsing and IP hash); 11 tests failed. GREEN: 97 focused tests; full API 220 files / 1867 tests. `pnpm arch` clean (813 modules, 2391 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (958 files), `db:generate` reports no schema changes, `pnpm test` clean (7/7 tasks), `pnpm -r test:coverage` clean (API 93.45% statements / 83.98% branches / 95.53% functions / 94.58% lines). Commit a7cf07a holds T10; PR #184 carries it.
- L38: T11 evidence — documentation closure, no production code changed. Audited every acceptance path against its automated coverage: migration/schema (0018-0020 tests), ingest/hash/retry (`ingest-media-insight.test.ts`, D1/in-memory repositories), FTS5 sync (`media-insight-keyword-index.test.ts` over real SQLite), hybrid retrieval (`retrieve-media-insights.test.ts`, D1 candidates), grounding/validation/block (`answer-support-question.test.ts`, `support-answer-validation.test.ts`), budget/quota (`ai-budget.test.ts`, D1 and real-SQLite ledger, `listener-image-quota.test.ts`), owner captions (`describe-media-image.test.ts`, repository/endpoint tests) and listener image queries (`answer-image-query.test.ts`, router input/flag tests, context hash, adapters, composition). Specs refreshed: the media spec status now marks T1-T10 implemented with T11 docs closure and T12 verification pending, the text contract and references cover T9/T10, the phases mark P4 done and list the remaining P5 work, and the open questions name the threshold/cache calibration; the chatbot spec status, public media scope, listener dependencies and open questions now match the implemented stack (768 dimensions, D1 + FTS5/cosine, per-IP cap, no cache yet); the API README notes that `mediaContext` also gates the chat media path, `support.describeImage` and listener queries. `pnpm exec biome check .` clean (958 files), `pnpm arch` clean (813 modules, 2391 dependencies), `pnpm -r typecheck` clean, `pnpm test` clean (7/7 tasks; API 220 files / 1867 tests). Coverage is unchanged from the T10 merge (API 93.45% statements / 83.98% branches / 95.53% functions / 94.58% lines). Commit 9dc2207 holds T11; PR #185 carries it. T12 remains: independent verification of the candidate.
- L39: T12 evidence — independent verification by a fresh-context verifier on branch `verify/support-media-context` from `main` 2ef3d81. Baseline note: 2ef3d81 is the post-feature main, so no pre-feature diff exists; the verifier checked the candidate against the spec instead. Commands: `pnpm arch` clean (813 modules, 2391 dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (958 files), `db:generate` no drift, `pnpm test` 7/7 (API 220 files / 1874 tests), `pnpm -r test:coverage` clean (API 93.48% statements / 84.07% branches / 95.54% functions / 94.6% lines; UI passed first run). Verdicts: S1-S7 PASS (S7 mechanism verified; a live model refusal was not exercised), S8 initially FAIL, S9 PASS, S10 PASS with B2, S11 PASS, S12 PASS after doc fixes. Blockers: B1 — post-validation ignored invented business IDs and short phones; fixed with UUID extraction against the evidence businessId/mediaId allowlist and 7-15 digit phone candidates that exclude dates/year ranges, with 16 focused validation tests. B2 — a ready insight survived a photo kind change to logo or a product detach and stayed retrievable; fixed by withdrawing an existing insight on terminal skips (`media_missing`, `unsupported_media_kind`, `attachment_missing`, `logo`, `missing_context`) after a read, with two ingest regression tests. Rechecks: both blockers PASS; the recheck found R1, a false positive where an allowed UUID was also read as a phone, fixed by stripping business UUIDs before phone extraction and covered by a new test; the micro-check passed. Advisories: A1 product/work/business fact edits do not trigger re-ingest (known L23); A2 stale `pending` rows have no sweep (known L17); A3 no media backfill for existing media; A4 services/intent evidence is not implemented; A5 the client resize/EXIF contract has no client yet; A6 FTS orphans are inert by the retrieval join (accepted); A8 a malformed image returns `BAD_REQUEST` before the disabled fallback when the assistant switch is off (edge); A9 the per-IP cap is skipped when `cf-connecting-ip` is absent (Cloudflare normally supplies it). R2 (name-only invention) remains prompt-enforced as recorded in L30; S8 is documented as business IDs (UUIDs), short phones, prices and hours. Spec and task docs updated; commit 0d0557b holds T12 and PR #186 carries it.
- L40 (2026-12-05): Click tracking is now implemented. The support-chat UI and `support.recordLinkClick` shipped in T5/T6 (PRs #196/#197), so the L30 follow-up note is historical; the query-category counter and the owner-facing metrics report remain pending.
- L41 (2026-12-06): Staging media-insight backfill executed; advisory A3 is resolved in staging. `POST /admin/backfill-media-insights?limit=5` ran three batches (5, 5, 3): `media_insights` holds 13 rows, all `ready`, 0 `failed`; `media_insights_fts` holds 13 rows; every flyer has OCR text (167-454 characters). `support.chat` answered a Repostería La Dulce product question from the seeded catalog and OCR evidence with `fallback: false`. The day recorded 13 OCR calls (910 neurons) and 41 embedding calls (41 neurons), the latter including retrieval traffic outside the backfill. L39 and its A3 entry remain historical.
