# Staging catalog seed and media-insight backfill

Objective: make the staging support assistant useful with real demo products/services, and add a bounded admin backfill for existing public media that has no `media_insights` row.
Branch: `feat/staging-catalog-and-media-backfill`.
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
