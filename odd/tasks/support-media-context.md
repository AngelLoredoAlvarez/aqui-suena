# Support media context: flyers, work photos and product photos

Objective: extend the support chatbot with grounded context derived from listing
media. A flyer is OCR'd, work and product photos are embedded with their
structured listing facts, and `support.chat` answers only from the retrieved
evidence. Free-tier constraint: D1 + Workers AI + FTS5/cosine, no media
Vectorize, no AI Search. Design source: `docs/specs/SPEC-support-media-context.md`.
Implementation branch: `feat/support-media-context`, created from `main` at
38dacff. Pull request: #171 (draft). Test runner: `vitest run` per package plus
`node --test "scripts/*.test.mjs"`.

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
- S9: When the daily budget is exhausted, no AI call is made and nothing is
  billed; the fallback is deterministic.
- S10: Deleting a photo/flyer or hiding a business removes or invalidates its
  insights and retrieval stops returning them.
- S11: A listener image query does not persist the image and obeys its cap.
- S12: The implementation updates the spec, the chatbot spec, the README and this
  document, and the new paths have tests.

## Tasks

- T1 — S1/S9 — inline — migration for `media_insights`, FTS5 and `ai_usage`; schema and indexes — DONE; RED 14/14 new tests failed (no 0018 migration, no schema exports); GREEN 14/14 passed, db suite 54 passed, no migration drift — commit d8b96bc
- T2 — S1/S2 — inline — repository and ports (`MediaInsightsRepository`, embedding, OCR/caption) — PENDING
- T3 — S1/S2/S3 — inline — ingest use case with `content_hash`, status and retry — PENDING
- T4 — S1/S2/S10 — inline — triggers in the photo and flyer routers plus `ctx.waitUntil` and the retry cron — PENDING
- T5 — S5 — inline — FTS5 sync and keyword retrieval — PENDING
- T6 — S4/S5/S6/S10 — inline — retrieval service: public/visibility filters, candidate cap, cosine, ranking — PENDING
- T7 — S7/S8 — inline — evidence pack, system prompt and post-generation validation in `support.chat` — PENDING
- T8 — S9 — inline — `ai_usage` caps and deterministic fallbacks — PENDING (budget policy design in L10-L12)
- T9 — S2/S3 — inline — on-demand caption/vision for a specific work/product image — PENDING (phase 3)
- T10 — S11 — inline — listener image query without persistence — PENDING (phase 4)
- T11 — S12 — inline — tests, README, specs and task log — PENDING
- T12 — S1..S12 — delegated — independent verification of the candidate — PENDING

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
