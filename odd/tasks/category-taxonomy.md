# Business category taxonomy

Objective: make every business category shown by `docs/designs` a first-class value that the domain accepts, the API validates and the database stores, without breaking the rows already persisted. Branch `feat/category-taxonomy`. Test runner: `vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: The design taxonomy exists in the domain: nine offered giros (`food`, `health`, `auto-parts`, `hardware`, `computing`, `clothing`, `beauty`, `trades`, `professional`) plus `other`; thirteen oficios, Lavanderías included, plus `other-trade`; twelve asesorías plus `other-professional`; and `dentist` under `health` for the search grid card.
- S2: A business stores its giro, an optional subcategory, and the free-text fallbacks `category_other` and `subcategory_other`; the database has one column for each.
- S3: The API rejects an inconsistent classification: a subcategory outside its parent giro, a missing subcategory for `trades`/`professional`, a missing free text for `other`, `other-trade` or `other-professional`, and free text on a category that does not use it.
- S4: The old `retail` and `services` values are retired from the accepted taxonomy, and the development rows that used them are reclassified in place so no compatibility path remains.
- S5: The UI localizes every giro and subcategory in Spanish and English, colors each giro with a theme tone, and keeps the sidebar chip order aligned with the catalog.
- S6: `pnpm typecheck`, `pnpm test`, `pnpm arch`, `pnpm exec biome check .`, `pnpm --filter @aqui-suena/db db:generate` and the builds pass on the updated tree.

## Tasks

- T1 — S1 — inline — add the category catalog module and its validators — DONE
- T2 — S2 — inline — add the `businesses` columns and the migration — DONE
- T3 — S2 — inline — persist and read the classification in both repositories — DONE
- T4 — S3 — inline — validate the classification in the listing contract and the businesses router — DONE
- T5 — S4 — inline — keep the legacy values accepted and localized — DONE
- T6 — S5 — inline — update i18n, category tones and the sidebar order — DONE
- T7 — S1..S5 — inline — update tests and the directory spec — DONE
- T8 — S6 — inline — run the full verification suite — DONE (independent verification pending)
- T9 — S4 — inline — retire the legacy values and reclassify the development rows — DONE
- T10 — S1 — inline — add Lavanderías under Oficios and reclassify the laundry row — DONE

## Log

- L1: Objective — give the design taxonomy real support in the domain and the database, without rewriting persisted rows.
- L2: The designs define a two-level taxonomy: a giro picked at registration plus a second step for `trades` and `professional`; the search grid also exposes `dentist` under `health`.
- L3: The existing model keeps `businesses.category` as free text and validates six values in code; the database has no category constraint, no catalog table and no free-text column. The 13 local rows are `food` (12) and `services` (1).
- L4: The taxonomy stays in code as the single source of truth, following the existing `category`/`plan_id` pattern: the database stores the slug in a text column, labels live in the UI dictionary, and no reference table is added because no consumer queries it and it would become a second source of truth.
- L5: `retail` and `services` stay accepted as legacy values so the persisted rows keep parsing; they are not offered to new listings.
- L6: The design shows two label sets for asesorías (`Fiscalistas` in registration, `Asesores fiscales` in search). The catalog uses the registration label as canonical; the search variant is a presentation alias for a later UI pass.
- L7: `packages/api/src/domain/directory/contracts/categories.ts` now holds the catalog: ten giros (nine offered plus `other`), `dentist` under `health`, thirteen oficios and thirteen asesorías (each ending in its free-text fallback), the two legacy values, and the shared `classificationProblem` rule. The module is exported as `@aqui-suena/api/categories` so the UI reads the order without pulling the server graph.
- L8: Migration `0017_cynical_morlocks.sql` adds `businesses.subcategory`, `category_other` and `subcategory_other` as nullable text. No backfill runs and no catalog table is added: the taxonomy is fixed product data and the persisted rows keep their slugs.
- L9: `Business`, `CreateBusinessInput` and `UpdateBusinessInput` carry the classification; both repositories persist it; the D1 mapper rejects an inconsistent stored classification with `DataIntegrityError`. Create rejects an invalid classification and update validates the merged state, so changing only the giro cannot leave an orphan subcategory.
- L10: `retail` and `services` stay accepted and localized; the sidebar chip order now comes from `BUSINESS_CATEGORY_ORDER` plus the legacy values, and every giro has a theme tone.
- L11: Tests added for the catalog and the classification rule, the router create/update paths, the D1 mapper and bindings, the migration (columns present and old rows preserved), the i18n labels and the sidebar chip for a new category.
- L12: The UI Vitest alias needed an explicit `@aqui-suena/api/categories` entry because the generic `@aqui-suena/api` alias resolves subpaths to `api/src/<name>`.
- L13: Test-first exception: the model change was type-driven, so the fixtures were adapted first and the new behavioral tests were written after the implementation. They cover the catalog size, every subcategory parsing, the classification rule branches, create/update rejection, the D1 bindings and mapper, the migration and the UI labels.
- L14: Verification observed: `pnpm -r typecheck` (8 projects), `pnpm test` (7 tasks, API 179 files / 1503 tests, UI 407), `pnpm -r test:coverage` thresholds met (API 93.13/82.98/95.17/94.53 against 92/80/94/93; UI 90.56/80.63/90.57/92.09 against 86/73/81/86), `pnpm exec biome check .` (825 files), `pnpm arch` (689 modules), `pnpm check:singletons` (15), `db:generate` (no drift), and `pnpm build` (8 tasks, Tauri bundle).
- L15: Applying the real migration to a copy of `.dev/d1/aqui-suena.sqlite` preserved the 13 rows (12 `food`, 1 `services`) with null classification, so no backfill is needed.
- L16: Coverage under the full workspace run hit 5s timeouts in four unrelated UI files while two Android emulators were consuming the host; the same UI coverage passed with `--maxWorkers=2` and identical percentages, so the failure is environmental, not a regression.
- L17: Risk line for the candidate: item 1 (migration and persisted format) and item 3 (the API adds a published subpath and changes the accepted category values read by the shared UI). Independent verification is the remaining gate and needs the candidate commit, which is on hold until requested.
- L18: Requirement change: the development data is disposable, so the legacy compatibility path was removed instead of kept. The only legacy row (`Lavandería León`, `services`) was reclassified in place to `other` with `category_other` "Lavandería", preserving its flyer and six hours; the dev database now has zero `retail`/`services` rows. `LEGACY_BUSINESS_CATEGORIES`, its i18n labels, its tones and its tests are gone, and `parseBusinessCategory` now rejects both values.
- L19: Verification after the cleanup: `pnpm -r typecheck` (8), `pnpm test` (API 1544, DB 40, UI 406), coverage thresholds met (API 93.13/82.98/95.17/94.52; UI 90.56/80.63/90.57/92.09), `biome check` (825 files), `pnpm arch` (689 modules), `pnpm check:singletons` (15), `db:generate` (no drift) and `pnpm build` (8 tasks). The UI coverage run needed `--maxWorkers=2 --testTimeout=20000` because the host is running two Android emulators; the same file passes without coverage.
- L20: End-to-end check against the running local API: `businesses.list` returns 13 items and `Lavandería León` comes back as `other` with `categoryOther: "Lavandería"`, so the mapper accepts the reclassified row.
- L21: Approved taxonomy addition: `laundry` joins the oficios between `cleaning` and `pest-control`, labeled "Lavanderías" / "Laundries". `Lavandería León` moves from `other` to `trades` + `laundry` and drops its free text. No schema change is needed; the columns already exist.
- L22: Independent verification of a060717 against ae91ae1 in a fresh clone returned PASS with no blockers and S1-S6 met. The migration probe preserved a pre-0017 `retail` row byte-identical with null classification and an empty `foreign_key_check`; the dev database copy showed 12 `food` and one `trades`/`laundry`, with zero legacy rows.
- L23: Advisory fixed: the read path no longer enforces the cross-field classification, so a legacy `other` row without free text (the old model accepted `other` but never persisted the text) or a `trades` row without a subcategory renders with null fields instead of taking the whole list down with `DataIntegrityError`. The write path keeps the strict rule. Two repository tests cover both legacy shapes.
- L24: The palette references in `README.md` and `SPEC-landing.md` still named `retail`/`services`; they now describe the color per current giro.
