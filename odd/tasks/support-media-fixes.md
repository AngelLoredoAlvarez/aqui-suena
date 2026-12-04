# Support media validation fixes

Objective: address the four staging validation findings approved for implementation:
media vision image input, account plan source of truth, the staging rate limiter and
the highlighted-block suppression.
Branch: `fix/support-media-fixes`, based on `main` at a824169.
Delivery: work-unit commits on the feature branch; push, pull request and merge stay
human decisions.
Test runner: `pnpm --filter @aqui-suena/api test` (focused files with `vitest run <path>`),
plus `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch` and `wrangler deploy
--dry-run --env staging` for the config change.

## Specs

- S1: OCR and caption generation send image bytes to the media vision model instead of
  a remote URL, so a ready flyer stores its `ocr_text` and `support.describeImage`
  returns and stores a caption.
- S2: Media insight plan metadata and the highlighted-block priority resolve the
  account plan from the active subscription; the denormalized `accounts.plan_id` is
  not the source for those paths.
- S3: The staging Worker declares the same coarse 100-requests-per-minute per-IP HTTP
  rate limiter as production, with its own namespace so counters do not mix.
- S4: The highlighted block is omitted when the answer cites no evidence business,
  removing the block from plan-only answers.
- S5: Focused tests cover each behavior, the specs, README and task log are updated,
  and no behavior outside this scope changes.

## Tasks

- T1 — S1 — DONE — vision input via bytes, nested-response tolerance, streaming
  disabled, ingest and describe wiring, tests — commits 945d77b and 02d8f66.
- T2 — S2 — DONE — account plan resolver port and adapter, ingest and
  answer-support-question wiring, candidate/match account id, tests — commit 945d77b.
- T3 — S3 — DONE — `[env.staging]` rate limiter block, dry-run validation — commit
  48a2d8b.
- T4 — S4 — DONE — highlight suppression when no business is cited, tests — commit
  945d77b.
- T5 — S5 — DONE — docs, full checks, staging deploy and re-validation of OCR,
  caption, highlighted block, suppression and the rate limiter binding.

## Log

- L1: Objective — fix the four staging findings accepted for implementation after the
  T1-T12 validation: Moondream received a URL instead of bytes, plan priority read a
  stale account column, staging lacked the rate limiter and the highlighted block was
  appended to plan-only answers.
- L2: T1 vision — RED: the adapter test failed 4 of 5 cases because the binding still
  received the `MediaEmbeddingImage` object instead of a data URI. GREEN: the port and
  adapter now accept `{ bytes, mime }`, build a base64 data URI, and accept the typed
  output flat or nested under `result`; 5/5 adapter tests pass. Ingest reads the R2
  object once and reuses the bytes for OCR and the embedding; `describeImage` reads the
  object instead of signing a URL. Focused ingest/describe/answer-image/budget tests:
  55/55. The missing stored object now answers `not_found` with no model call.
- L3: T2 plan source — added the `AccountPlanResolver` port and the
  `SubscriptionAccountPlanResolver` adapter over the active subscription. RED: the
  resolver test failed with a missing module. GREEN: 3/3 resolver tests. Ingest writes
  the subscription-derived plan into the document (new test: a trades subscription
  writes `plan: trades`). Retrieval candidates and matches now carry `accountId`;
  `AnswerSupportQuestion` resolves each candidate account's plan (deduplicated) before
  building evidence and the highlighted block. The new highlight test proves a stale
  `community` candidate is promoted to `commerce` by the resolver.
- L4: T3 rate limiter — `[env.staging]` now declares `RATE_LIMITER` with namespace
  `1002`, 100 requests per 60 seconds. `wrangler deploy --dry-run --env staging` lists
  `env.RATE_LIMITER (100 requests/60s)` and no longer warns about a missing staging
  block.
- L5: T4 highlight suppression — RED: a plan-only answer with media matches appended the
  block. GREEN: the block is omitted when no evidence business is cited; 14/14 answer
  tests pass. This also covers answers that ignored the media evidence.
- L6: T5 code verification — `pnpm -r typecheck` clean; `pnpm exec biome check .` clean
  (963 files); `pnpm arch` clean (816 modules, 2406 dependencies); `pnpm test` 7/7
  tasks, API 221 files / 1882 tests passed.
- L7: T5 staging re-validation — first deploy `1e7316df` still stored a NULL OCR: the
  binding returned an empty payload because the Moondream call defaults to streaming.
  A direct REST probe confirmed that a base64 image with `stream:false` returns the
  text while the default returns `{}`. All three vision calls now send `stream:false`;
  adapter tests 5/5. Redeployed as `9811f8ab-5428-4d4d-a8ce-f339595e3a4d` with
  `RATE_LIMITER (100 requests/60s)`. A new flyer on `Flyer Validación` stored 221
  characters of OCR, a 3072-byte embedding and an FTS row; `support.describeImage` on
  the dessert product returned and stored its caption and the second call returned the
  stored caption without a new `caption` usage; the Destacado block appeared with
  `accounts.plan_id` still `community` (resolved from the active commerce
  subscription); the plan-only question had no block; a 250-request `/health` burst
  returned 97×200 and 153×429 `too many requests`. Test assets: the pre-fix flyer
  `7c222dd8-1c87-4f69-8fb9-75040ba97e67` (Cocina Validación, OCR NULL), the fixed flyer
  `e123575f-9845-4b80-8aa5-f4ab9ba395cf` on `Flyer Validación`
  (`ac7d91bf-922f-48c0-a99c-ee1fdd5da422`, OCR 221 chars) and the stored caption on
  product `0177d7da-1f4d-4c5c-9699-d50ac37e2370`.
