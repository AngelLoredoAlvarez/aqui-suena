# Support media context: flyers, work photos and product photos

Objective: extend the support chatbot with grounded context derived from listing
media. A flyer is OCR'd, work and product photos are embedded with their
structured listing facts, and `support.chat` answers only from the retrieved
evidence. Free-tier constraint: D1 + Workers AI + FTS5/cosine, no media
Vectorize, no AI Search. Design source: `docs/specs/SPEC-support-media-context.md`.
Implementation branch to create: `feat/support-media-context`, based on `main`
after this docs branch merges. Test runner: `vitest run` per package plus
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

- T1 — S1/S9 — inline — migration for `media_insights`, FTS5 and `ai_usage`; schema and indexes — PENDING
- T2 — S1/S2 — inline — repository and ports (`MediaInsightsRepository`, embedding, OCR/caption) — PENDING
- T3 — S1/S2/S3 — inline — ingest use case with `content_hash`, status and retry — PENDING
- T4 — S1/S2/S10 — inline — triggers in the photo and flyer routers plus `ctx.waitUntil` and the retry cron — PENDING
- T5 — S5 — inline — FTS5 sync and keyword retrieval — PENDING
- T6 — S4/S5/S6/S10 — inline — retrieval service: public/visibility filters, candidate cap, cosine, ranking — PENDING
- T7 — S7/S8 — inline — evidence pack, system prompt and post-generation validation in `support.chat` — PENDING
- T8 — S9 — inline — `ai_usage` caps and deterministic fallbacks — PENDING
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
