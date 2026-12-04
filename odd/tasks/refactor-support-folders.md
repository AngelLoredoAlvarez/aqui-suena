# Refactor: split support domain and infrastructure folders

Objective: organize the support context into cohesive subdirectories without
changing runtime behavior, public interfaces, or test semantics. The support
domain grew to 53 files and the infrastructure to 23; the rest of the repository
already groups bounded contexts by capability or provider (`directory`,
`billing`, `media`). Design source: this document and the folder audit in the
T11/T12 session.

Branch: `refactor/support-folders`, stacked on `verify/support-media-context`
(T12, commits 0d0557b and 2339938) on top of `main` at 2ef3d81; PR #187 (open).
Delivery: one reviewable refactor work unit; no behavior change. Test runner:
`vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: No runtime behavior, public API, persisted format or test assertion
  changes. Every existing test stays green.
- S2: `packages/api/src/domain/support` is grouped into `media/`, `answer/` and
  `budget/`; the root `use-cases/` directory is split into `media/use-cases/`
  and `answer/use-cases/`. `packages/api/src/infrastructure/support` is grouped
  into `d1/`, `workers-ai/`, `codec/` and `vectorize/`.
- S3: Every production and test import, and the current spec references, point
  to the new paths. Historical task-log entries may keep the path that was
  current when they were written; the refactor log records the move.
- S4: `pnpm arch`, `pnpm -r typecheck`, `pnpm exec biome check .`,
  `pnpm --filter @aqui-suena/db db:generate`, `pnpm test` and
  `pnpm -r test:coverage` are green.

## Tasks

- T1 — S1/S2 — inline — move `domain/support` root files into `media/`,
  `answer/` and `budget/`, and split `domain/support/use-cases` into
  `media/use-cases` and `answer/use-cases` — DONE: 53 files in `media/` (23),
  `answer/` (21) and `budget/` (9); the root `use-cases/` directory is gone
- T2 — S1/S2 — inline — move `infrastructure/support` files into `d1/`,
  `workers-ai/`, `codec/` and `vectorize/` — DONE: 23 files split into `d1/`
  (10), `workers-ai/` (9), `codec/` (2) and `vectorize/` (2)
- T3 — S3/S4 — inline — update imports and current spec references, run the full
  verification and record the evidence — DONE: 85 files updated by the alias
  rewrite; current spec/README references point to the new paths; full suite
  green — evidence in L3; commit c5ad9ce

Route note: all tasks stay inline. The move is mechanical and behavior-preserving;
no delegation trigger fires (no parallel independent units, no context backstop
at this size).

## Verification

- `pnpm arch`
- `pnpm -r typecheck`
- `pnpm exec biome check .`
- `pnpm --filter @aqui-suena/db db:generate` (no migration drift)
- `pnpm test`
- `pnpm -r test:coverage`
- `git diff --stat` / rename detection review

## Log

- L1: Objective — reduce the flat `support` directories to cohesive capability
  and provider subdirectories, including the nested `use-cases` directory, with
  no behavior change.
- L2: Moves — `domain/support` now has only `media/`, `answer/` and `budget/`;
  `media/` owns the insight, retrieval, embedding, vision, cosine and image-query
  files plus `media/use-cases/` (ingest, retrieve, describe, image query);
  `answer/` owns the prompt, model, validation, evidence, plans, priority,
  metrics, availability and status files plus `answer/use-cases/` (answer and
  evidence build); `budget/` owns the budget/usage/cost/quota files. The root
  `domain/support/use-cases/` directory was removed. `infrastructure/support`
  now has `d1/` (D1 repositories and ledger), `workers-ai/` (Workers AI models
  plus the gateway options), `codec/` (embedding codec) and `vectorize/`
  (plan index). The alias rewrite touched 85 files; no behavior, public API or
  test assertion changed. The T12 fixes are the base commits 0d0557b/2339938; this
  refactor is stacked on them and the moved files carry those fixes.
- L3: Evidence — `pnpm arch` clean (813 modules, 2391 dependencies),
  `pnpm -r typecheck` clean, `pnpm exec biome check .` clean (959 files),
  `db:generate` reports no schema changes, `pnpm test` clean (7/7 tasks; API
  220 files / 1874 tests), `pnpm -r test:coverage` API 93.48% statements /
  84.07% branches / 95.54% functions / 94.6% lines. The first full coverage run
  hit two known unrelated `packages/ui` 5 s timeouts at load average 5.79; the
  UI package passed on rerun (73 files / 484 tests). Commit c5ad9ce holds the
  refactor; PR #187 carries it.
