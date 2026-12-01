# Dependency updates across the monorepo

Objective: bring every direct dependency in the pnpm workspace and the desktop Rust crate to its latest compatible release, with one consistent lockfile, and prove the workspace still typechecks, tests, and builds. Current branch `chore/update-dependencies-2026-12`. Test runner: `vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: Every direct dependency declared in the pnpm workspace manifests and the shared catalog resolves to its latest published version, except the packages governed by the Expo SDK.
- S2: The desktop Tauri crate resolves its declared ranges to the latest compatible versions in `Cargo.lock`.
- S3: `pnpm install` produces one consistent lockfile and the singleton policy (`scripts/check-singletons.mjs`) still holds.
- S4: `pnpm typecheck`, `pnpm test`, `pnpm arch`, and the workspace builds pass on the updated tree.
- S5: Documentation references to dependency versions remain accurate.
- S6: Every Expo-managed package keeps the version required by the installed Expo SDK, so `expo install --check` and `expo-doctor` stay clean and no two workspaces resolve different copies of an Expo-managed module.
- S7: The Tauri CLI, the Tauri JS API, and the Rust `tauri` crate share one minor version.

## Tasks

- T1 — S1 — inline — update pnpm workspace dependencies to latest — DONE
- T2 — S2 — inline — update the desktop Rust lockfile — DONE
- T3 — S3 — inline — reinstall and run the singleton check
- T4 — S4 — inline — run typecheck, tests, architecture, and builds
- T5 — S5 — inline — verify docs have no stale version references — DONE (README pnpm pin)
- T6 — S1/S7 — inline — bump non-Expo direct dependencies and the pnpm pin — DONE
- T7 — S2/S7 — inline — refresh the desktop Rust lockfile to tauri 2.13 — DONE
- T8 — S6 — inline — confirm the Expo-managed set is untouched and Expo tooling is clean — DONE
- T9 — S3/S4 — inline — run the full verification suite
- T10 — S5 — inline — reconcile README and specs with the new versions — DONE

## Log

- L1: Objective — update the monorepo's dependency versions on a dedicated branch and verify the result before reporting.
- L2: Baseline is `main` at 888c65a. `pnpm outdated -r` reports 19 minor/patch updates and no major bumps.
- L3: The Rust crate declares wide semver ranges (`tauri = "2"`, `serde = "1"`); `cargo update --dry-run` reports 104 transitive lockfile updates.
- L4: `pnpm update -r --latest` bumped 19 direct dependencies, including `expo` 58.0.26 -> 58.1.0, `@trpc/*` 11.29.7 -> 11.31.5, `vitest` and `@vitest/coverage-v8` 5.1.1 -> 5.1.2, `wrangler` 4.166.0 -> 4.168.0, and the `@tanstack/react-query` and `expo-image` catalog entries. `@types/react` had to be bumped manually in the catalog (19.3.0 -> 19.3.3) because pnpm will not rewrite a version controlled by an override. `pnpm outdated -r` is now empty.
- L5: `expo install --check` still reports the same pre-existing version deviations that were already on `main` (async-storage, react, gesture-handler, reanimated, svg, typescript); the packages touched by this update are consistent with Expo 58.1.0. Updated `biome.json` `$schema` to 2.6.9 to match the new Biome release.
- L6: `cargo update` refreshed 104 transitive crates in `apps/desktop/src-tauri/Cargo.lock` within the declared ranges.
- L7: Verification — `pnpm exec biome check .`, `pnpm arch` (665 modules), `pnpm -r typecheck` (8 projects), `pnpm test` (7 tasks), `pnpm -r test:coverage` (all thresholds green after one UI timeout flake on the first run), `pnpm --filter @aqui-suena/db db:generate` (no migration drift), `pnpm build` (8 tasks, includes the Tauri release build and bundles), `cargo test` (10 passed), `pnpm check:singletons` (15 singletons), and `E2E_PORT=3000 pnpm --filter web test:e2e` (20 passed; reused the dev server already listening on 3000).
- L8: No documentation referenced the updated versions, so no doc edits were needed.
- L9: Native assessment over the commit against 888c65a returned `medium` risk, `review_due: false`, `review_due_reason: under_budget`. Risk line: item 5, dependency changes alter the installed environment.
- L10: Round 2 baseline is `main` at ce33539 on branch `chore/update-dependencies-2026-12`. `pnpm outdated -r` reported 19 rows: nine non-Expo updates plus ten packages whose published latest is newer than the version the installed Expo SDK requires.
- L11: Expo SDK 58.1.0 pins `react`/`react-dom` 19.3.0, `react-native` 0.88.1, `react-native-svg` 15.16.0, `gesture-handler` ~3.3.0, `reanimated` 4.7.1, `worklets` 0.13.0, `async-storage` 2.2.0, and TypeScript ~6.0.3 (`expo/bundledNativeModules.json`). Those versions stay unchanged even though npm publishes newer releases, because bumping them would fork the native module set away from the SDK.
- L12: Updated the nine non-Expo dependencies: `@supabase/supabase-js` 2.119.2 -> 2.120.0, `@trpc/server` and `@trpc/client` 11.31.5 -> 11.35.1, `hono` 4.13.22 -> 4.13.23, `@cloudflare/workers-types` 5.20261125.1 -> 5.20261129.1, `lint-staged` 17.6.2 -> 17.6.3, `wrangler` 4.168.0 -> 4.169.1, `@tauri-apps/api` 2.12.5 -> 2.13.0, and `@tauri-apps/cli` 2.12.6 -> 2.13.0. The pnpm pin moved from 12.23.0 to 12.25.1 in `package.json`, `README.md`, and the lockfile's `packageManagerDependencies`.
- L13: `cargo update` moved the Tauri stack to 2.13.0 (`tauri` 2.12.7 -> 2.13.0, `tauri-build`/`tauri-codegen`/`tauri-macros` 2.7.6 -> 2.8.0, `tauri-runtime` 2.12.4 -> 2.13.0, `wry` 0.57.4 -> 0.58.2, `tao` 0.37.3 -> 0.38.0, `webkit2gtk` 2.0.2 -> 3.0.0) with no manifest range change.
- L14: pnpm reports `@trpc/client`, `@trpc/server`, and `varlock` as "awaiting approval" for shipped agent skills. Approval is a separate trust decision, not a dependency bump, so it is left pending; `pnpm install --frozen-lockfile` still exits 0.
