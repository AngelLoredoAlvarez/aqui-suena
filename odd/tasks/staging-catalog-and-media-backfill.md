# Staging catalog seed and media-insight backfill

Objective: make the staging support assistant useful with real demo products/services, and add a bounded admin backfill for existing public media that has no `media_insights` row.
Branch: `feat/staging-catalog-and-media-backfill`.
Status: implementation and documentation merged in PR #209 (`main` 6f48918). The catalog seed and the media-insight backfill were executed and verified in staging on 2026-12-06; no manual deploy or infrastructure change was made.
Delivery: working tree only until explicit commit authorization.
Test runners: `pnpm test` (script tests), `pnpm --filter @aqui-suena/api test` (API and local SQLite).

## Specs

- S1: A staging-only catalog seed script is versioned under `scripts/`. It defaults to a dry run and writes only with `--apply`. It refuses any environment other than `staging`.
- S2: The seed is idempotent and additive. It upserts deterministic `seed-` product/service ids for known staging business names, uses prices in integer cents, never deletes rows, and never changes `businesses`, `hours`, `media` or `flyers`.
- S3: A media-insight backlog port lists eligible public media that has no `media_insights` row: `flyer` and `product-photo` kinds, attached to a visible business. It supports a bounded list and a missing count.
- S4: A bounded `BackfillMediaInsights` use case reuses `IngestMediaInsight.execute`, respects the global `mediaContext` flag, processes candidates sequentially, stops on AI budget exhaustion, continues after per-media failures, and reports attempted, ready, failed, skipped, remaining and budget-exhausted state.
- S5: `POST /admin/backfill-media-insights` is admin-token protected, accepts a bounded `limit` query parameter, returns a JSON summary, and answers 404 without authorization, 405 for non-POST, 503 when media ingest is unavailable, 409 when the media context flag is disabled, and 400 for an invalid limit.
- S6: The backfill operation is composed in the Worker core and is not part of the public `support.chat` contract. No new feature flag is introduced.
- S7: Tests cover the script guard, idempotent SQL, catalog data validity, the SQLite backlog adapter, use-case budget/error behavior and the admin route contract.
- S8: `SPEC-support-media-context.md`, `README.md`, `odd/tasks/backlog.md` and this task document describe the operational commands and current staging state.

## Tasks

- T1 - S1, S2 - inline - done - `scripts/seed-staging-catalog.mjs` with dry-run default, staging guard, deterministic upserts, 36 demo products and 3 laundry services; 13 script tests. Commit `1f61f4e`.
- T2 - S3 - inline - done - `MediaInsightBacklog` port and `D1MediaInsightBacklog` with real SQLite coverage for eligible, hidden, unsupported and already-ingested media. Commit `ba79ea7`.
- T3 - S4 - inline - done - `BackfillMediaInsights` with bounded batches, `mediaContext` gate, budget stop, failure isolation and 8 tests. Commit `ba79ea7`.
- T4 - S5 - inline - done - `POST /admin/backfill-media-insights`, limit validation, 404/405/503/409 contracts and 11 route tests. Commit `ba79ea7`.
- T5 - S6 - inline - done - Worker core composition with `mediaBackfill`; composition tests. Commit `ba79ea7`.
- T6 - S7 - inline - done - script tests and API suites green. Commit `ba79ea7`.
- T7 - S8 - inline - done - media-context spec, README, backlog and this document updated in this commit.
- T8 - all - inline - done - full test, typecheck, Biome, dependency-cruiser and web build green. No push, PR, deploy or staging write performed.

## Log

- L1: Staging has 13 businesses, 0 products, 0 services, 13 flyers/media and 0 media insights. Existing ingestion only runs when media is created or updated; the scheduled job only retries failed insight rows, so existing media without a row is never processed. The catalog seed fills the product/service gap and the admin backfill processes the existing flyers in bounded batches.
- L2: Seed decisions. The script defaults to a dry run, requires `--apply`, refuses any environment other than staging, and resolves business ids by exact name from D1. It upserts deterministic `seed-` ids, uses integer cents, never deletes, and includes 36 products for the 12 food businesses plus 3 services for Lavandería León.
- L3: Backlog decisions. Eligible media is `flyer` or `product-photo`, attached to a visible business, with no `media_insights` row. Hidden businesses and unsupported kinds are excluded. The port exposes a bounded list and a total missing count.
- L4: Backfill decisions. The use case checks the global `mediaContext` flag first, processes candidates sequentially, counts ready/unchanged, failed and skipped outcomes, stops on `budget_exhausted`, and isolates per-media failures. Limits are clamped to 1..20 with a default of 5.
- L5: Admin route decisions. The endpoint is POST-only, admin-token protected, returns 404 without authorization, 405 for another method, 503 when the core has no media ingest/backfill, 400 for a non-integer or out-of-range limit, 409 when the flag disables the operation, and a JSON summary otherwise.
- L6: TDD evidence. RED runs: seed script module missing; backlog adapter module missing; backfill use-case module missing; admin backfill route returned `undefined` for 11 route tests. GREEN followed each implementation; the API suite reached 245 files / 2153 tests.
- L7: Verification evidence. `pnpm test`: 73 root script tests plus 7 successful turbo tasks; API 245 files / 2153 tests passed. `pnpm -r typecheck`: clean. `pnpm exec biome check .`: clean. `pnpm arch`: clean (937 modules, 2768 dependencies). `STATIC_EXPORT=1 pnpm --filter web build`: 13 static pages. The seed dry run reports 36 products and 3 services without writing. Staging state remains unchanged: 13 businesses, 0 products, 0 services, 13 flyers/media, 0 media insights.
- L8: Delivery state: code commits `1f61f4e` (staging catalog seed) and `ba79ea7` (bounded media insight backfill) on branch `feat/staging-catalog-and-media-backfill`; this documentation commit follows. No push, pull request, deploy or staging write was performed yet.
- L9 (2026-12-06): Staging catalog seed executed. `node scripts/seed-staging-catalog.mjs --apply` ran 39 D1 queries and wrote 78 rows. Staging now has 36 products across 12 food businesses and 3 services in Lavandería León, with exactly 3 catalog rows per business. Repostería La Dulce prices are 25000 cents (Pastel de chocolate), 2500 (Concha de vainilla) and 6000 (Galletas de nuez). Bookmarks: before `00000716-00000048-00005139-b4a2629b97bae00e951e12a8e92ec3f7`, after `00000716-00000056-00005139-9ec50ed4118705e63d8120a0939a3822`.
- L10 (2026-12-06): Staging media-insight backfill executed. `POST /admin/backfill-media-insights?limit=5` ran three batches (5, 5, 3). `media_insights` holds 13 rows, all `ready` and none `failed`; `media_insights_fts` holds 13 rows. Every flyer has OCR text (167-454 characters). Repostería La Dulce OCR contains Carlota, Chocoflan, Pay de Elote, its address and phone. Bookmarks: before `00000717-00000000-00005139-804706fa9af3678324c94b81c426f4a5`, after `00000717-00000081-00005139-378674d0ee088927cfff93c8a5816793`.
- L11 (2026-12-06): Functional and billing evidence. `support.chat` answered "¿qué vende Repostería La Dulce?" with the seeded products, `fallback: false` and organic links. AI usage for the day: OCR 13 calls / 910 neurons; embedding 41 calls / 41 neurons, including retrieval traffic outside the backfill, so the embedding total is not attributed to the backfill alone.
- L12 (2026-12-06): Deployment and documentation state. The staging Worker was updated automatically by the `Deploy API` workflow from `main` 6f48918; no manual deploy or infrastructure change occurred. The seed wrote products and services only, and the backfill wrote `media_insights` and FTS rows only; no photo, work entry, account or business row was created or changed. Documentation is updated in the working tree on branch `docs/staging-backfill-complete`; commit, push, pull request and deploy remain pending explicit authorization.
- L13 (2026-12-15): Documentation sync — the branch and documentation were merged (status line above); the staging media backfill/reingest later completed for the expanded demo catalog (84 public ready insights: 19 flyers, 44 product photos, 21 work photos). The older pending lines in L8/L12 are historical.
