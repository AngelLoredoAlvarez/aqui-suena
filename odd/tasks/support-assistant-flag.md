# Support assistant global feature flag

Objective: add one global kill switch for the entire AI support assistant,
including the UI entry point, while keeping `mediaContext` as the media-only
flag. When the global flag is off, `support.chat` must not call the model, read
plans/media or write metrics, and the shared UI must hide the assistant entry
point. Design source: `docs/specs/SPEC-support-chatbot.md`.

Implementation branch: `feat/global-assistant-flag`, based on `main` at
0994979. Pull requests: #181 (open). Test runner: `vitest run` per package plus
`node --test "scripts/*.test.mjs"`.

## Specs

- S1: `supportAssistant` is a global boolean flag, default on. An explicit
  `false` disables the assistant; missing, malformed or unavailable flag values
  stay on so a flag-backend failure does not remove a shipped feature.
- S2: With the flag off, `support.chat` returns the disabled fallback and makes
  no AI, plan, media or metrics call.
- S3: The public `support.status` query reports the effective switch, and the
  shared UI hides the assistant entry point when it is false.
- S4: `mediaContext` stays media-only; with the global flag on and media off,
  the assistant answers from plans only.
- S5: The implementation documents the Flagship key and environment fallback,
  updates the chatbot/media specs and the README, and adds tests.

## Tasks

- T1 — S1/S5 — inline — flag domain defaults, env adapter and Flagship default;
  `SUPPORT_ASSISTANT_ENABLED` in both Worker environments — DONE; evidence in L3
- T2 — S2/S3 — inline — router `status` query and chat gate; `SupportAssistantAvailability` —
  DONE; evidence in L3
- T3 — S3 — inline — client-safe `fetchSupportStatus`, `useSupportStatus` hook,
  `LandingHeader`/`PlayerLanding` assistant gating — DONE; evidence in L3
- T4 — S5 — inline — docs, task log and full verification — DONE; evidence in L3

## Verification

- Focused flag, router, client, hook and header tests.
- `pnpm arch`
- `pnpm -r typecheck`
- `pnpm exec biome check .`
- `pnpm --filter @aqui-suena/db db:generate` (no drift)
- `pnpm test`
- `pnpm -r test:coverage`

## Log

- L1: Objective — one global switch that turns off the complete AI support
  assistant, including the UI, without turning off the plan-only assistant when
  only media is disabled.
- L2: Design — the flag is evaluated at the router boundary, so a disabled
  assistant performs no plan/media/AI/metrics work. `support.status` exposes the
  same evaluation to the UI. The shared UI hook defaults to enabled while
  loading or on error; only an explicit `false` hides the entry point.
  `supportAssistant` defaults on; `SUPPORT_ASSISTANT_ENABLED` is the env
  fallback and the Flagship key is `supportAssistant`. The Flagship boolean flag
  must be created manually in both apps (production
  `fd523701-e8d8-444a-9437-43362bce5243`, staging
  `60198128-c4ee-4dda-a1f5-48e9c0ebc632`) with default on; the code stays on
  without it. No CLI credential is available in the repo for provisioning.
- L3: Evidence — RED: 8 focused failures before implementation (missing
  `SupportAssistantAvailability`, `support.status`, disabled chat behavior and
  the UI hook/prop). GREEN: 11 new API tests and 5 new UI tests; API 210 files /
  1750 tests, UI 73 files / 484 tests. `pnpm arch` clean (793 modules, 2286
  dependencies), `pnpm -r typecheck` clean, `pnpm exec biome check .` clean,
  `db:generate` reports no schema changes, `pnpm test` clean (7/7 tasks),
  `pnpm -r test:coverage` clean (API 93.41% statements / 83.63% branches /
  95.57% functions / 94.59% lines). Commit 105155d holds the implementation. The Flagship
  boolean `supportAssistant` (default on) still has to be created manually in
  both apps; the code and the env fallback work without it.
