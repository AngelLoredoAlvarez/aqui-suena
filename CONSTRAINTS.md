# Constraints

Last reviewed: 2026-12-30

This file records the quality and performance bar for aqui-suena. Read it before writing code. Do not weaken it to make a change pass; tighten it when a check exposes a new invariant.

## Floor (always enforced, no setup required)

- No new suppression comments without a documented reason in the same change: `@ts-ignore`, `@ts-expect-error`, `biome-ignore`, `eslint-disable`, `istanbul ignore`.
- No unimplemented stubs (`throw new Error("Not implemented")`, empty `catch {}`) or TODO placeholders in shipped code.
- No skipped, deleted or weakened tests without a reason recorded in the change.
- No secrets in source, fixtures, logs or committed configuration.
- No parallel reimplementation of an existing module, helper, port, adapter, validator, formatter, constant or token; extend or compose the existing one.
- No unapproved UI deviations from `docs/designs`; propose visible changes and wait for approval first.
- This file is not weakened to make a change pass; threshold changes require explicit approval.

## Enforced with numbers

| Dimension       | Rule                                                                                                                                                                                                                                     | Checked by                                                                                   | Runs at                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Types           | Zero TypeScript errors across every workspace package                                                                                                                                                                                    | `pnpm typecheck`                                                                             | task end, CI `verify`                                           |
| Lint and format | Zero Biome diagnostics (no write mode)                                                                                                                                                                                                   | `pnpm exec biome check .`                                                                    | after edits, CI `verify`                                        |
| Architecture    | Zero dependency-cruiser violations, including shared packages never importing apps and client code importing only client-safe API entries                                                                                                | `pnpm arch`                                                                                  | after edits, CI `verify`                                        |
| Singletons      | Exactly one physical copy for every declared runtime/type singleton (15 today)                                                                                                                                                           | `pnpm check:singletons`                                                                      | commit hook, CI `verify`                                        |
| Secrets         | Zero gitleaks findings, with redacted output                                                                                                                                                                                             | `pnpm exec gitleaks detect --no-git --source . --config .gitleaks.toml --redact`             | commit hook, CI `scan`                                          |
| Tests           | All repository script tests and workspace suites pass, including the 60 s audio-fixture contract and static-export pruner tests                                                                                                          | `pnpm test`                                                                                  | task end, CI `verify`                                           |
| Coverage        | Never lower per-package thresholds from each `vitest.config.mts` (statements/branches/functions/lines): API 92/80/94/93, config 100/100/100/100, db 47/95/31/47, player 97/93/98/97, UI 86/73/81/86, mobile 98/98/98/98, web 98/96/98/98 | `pnpm -r test:coverage`                                                                      | task end, CI `verify`                                           |
| Migration drift | `db:generate` leaves `packages/db/migrations` unchanged                                                                                                                                                                                  | `pnpm --filter @aqui-suena/db db:generate && git diff --exit-code -- packages/db/migrations` | CI `verify`                                                     |
| Web e2e         | Full Playwright suite passes against the production build with 3 workers                                                                                                                                                                 | `pnpm --filter web test:e2e`                                                                 | task end, CI `e2e`                                              |
| Desktop Rust    | Desktop crate tests pass                                                                                                                                                                                                                 | `cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml`                               | CI `desktop-tests`; local once host WebKitGTK/GStreamer matches |

## Measured, not yet enforced

Baseline measurements from the 2026-12-28 performance work on this workspace, remeasured on 2026-12-30 with `STATIC_EXPORT=1`. Direction applies to changes that touch the landing, web build, shared config or test harness; measure before merging.

| Metric                                                                         | Baseline                                                             | Direction                                                                                         |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Static export (`apps/web/out`)                                                 | 5,010,158 bytes total                                                | must not grow more than 0.5% without a measured justification recorded in the change              |
| Landing index HTML (`apps/web/out/index.html`)                                 | 52,753 bytes raw / 10,029 bytes gzip                                 | must not grow more than 0.5%                                                                      |
| Landing initial JavaScript (14 script files referenced by `index.html`)        | 1,063,609 bytes raw / 343,401 bytes gzip                             | must not grow more than 0.5%                                                                      |
| Landing CSS (inline styles plus linked stylesheets referenced by `index.html`) | 46,931 bytes raw / 8,299 bytes gzip                                  | must not grow more than 0.5%                                                                      |
| Temporary audio fixtures (`apps/web/public/test-streams/*.m4a`)                | 396,043 / 513,317 / 512,658 bytes (60 s mono 64 kbps AAC, faststart) | must stay about 0.4–0.5 MB each; keep the 60 s and faststart contracts green                      |
| UI test suite (`pnpm --filter @aqui-suena/ui test`)                            | ~84 s wall, 1,080 tests in 105 files                                 | must not regress materially; avoid adding isolated jsdom files when an existing grouped file fits |
| API test suite (`pnpm --filter @aqui-suena/api test`)                          | ~9 s wall with threads pool + no isolation                           | must stay order-independent under shuffled seeds                                                  |
| Web e2e (`pnpm --filter web test:e2e`)                                         | ~112 s tests (~130 s including production build)                     | must not return to dev-server timing or higher worker contention                                  |

### Measurement notes

- `STATIC_EXPORT=1 pnpm --filter web build` produces `apps/web/out`; `du -sb apps/web/out` yields the export total and `stat -c%s apps/web/out/index.html` yields the raw HTML size.
- Landing initial JS/CSS are the files referenced by `apps/web/out/index.html` (`<script src>` and `<style>`/stylesheet links), measured raw and gzip. Recompute after bundle-affecting changes.
- 2026-12-30 plan selection measurement (`feature/business-registration-plan`) versus main `84dca3e1`: static export 4,818,651 → 5,010,158 bytes (+191,507, +3.97%): the `/owner/register/plan` route adds the registered plan screen/table and copy, and the comparison route `/owner/register/plan/compare` adds its prerendered HTML/RSC payloads and route chunk for every view variant; landing initial JS 1,051,282 → 1,063,609 bytes raw (+12,327, +1.17%) and 339,590 → 343,401 bytes gzip (+3,811, +1.12%) from the new es/en plan copy in the shared locale dictionary plus the plan model/step-navigation exports; landing index HTML 53,438 → 52,753 bytes raw (gzip 10,135 → 10,029) landed below main and landing CSS 47,616 → 46,931 bytes raw did not grow. No new third-party dependency is added and the plan screen code stays outside the landing initial scripts.
- Audio fixture sizes come from `ls -l apps/web/public/test-streams`; `node --test scripts/generate-test-streams.test.mjs` guards the 60 s duration and faststart contract.
- Test timings vary with host load; use them as a regression signal on the same machine, not as hard CI gates yet.

## Exceptions

| ID  | Rule | Path | Reason | Owner | Expires |
| --- | ---- | ---- | ------ | ----- | ------- |
| -   | None | -    | -      | -     | -       |
