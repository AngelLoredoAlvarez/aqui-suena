# Mobile search

Objective: bring the directory search to the native mobile app — search screen, category grid, recent searches, results and empty states — and restore the Android tablet build. Branch `feat/mobile-search`. Test runner: `vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: The mobile landing search pill opens a search screen; back navigation returns to the landing.
- S2: The search screen owns the query (300 ms debounce) and reuses `search.businesses` with the category/open/delivery filters, status line, result cards and empty state, matching the web sidebar behavior.
- S3: With an empty query the screen shows the category grid and the persisted recent searches (AsyncStorage); the `Nombre`/`Categoría` kind is recorded when the search runs; selecting a category browses it and selecting a recent term runs it.
- S4: Category browsing works without a typed term: the search contract accepts an empty `q` when a category or subcategory is present, returns the visible businesses in that category (`match: "category"`), and keeps paid-first ranking.
- S5: The Android tablet build compiles and the app renders the search on the tablet; the reported compile error is fixed.
- S6: `pnpm typecheck`, the affected test suites, `pnpm arch`, `pnpm exec biome check .` and an Android bundle export pass.

## Tasks

- T1 — S5 — inline — reproduce the Android tablet build error and capture its cause — DONE (first full build compiles CMake for four ABIs and exceeded 20 minutes; the tablet is x86_64)
- T2 — S4 — inline — extend the search contract, use case and router for a category-only query — DONE
- T3 — S2/S3 — inline — add the shared mobile search screen with categories, recents and results — DONE
- T4 — S1 — inline — add the `/search` route and wire the mobile search pill — DONE
- T5 — S5 — inline — fix the tablet build error — DONE (`AndroidTextInput` radius fix, verified headed)
- T6 — S6 — inline — tests, docs and verification — DONE

## Log

- L1: Objective — port the directory search to the native mobile app and restore the Android tablet build, on a branch from `main` without commits until requested.
- L2: The mobile design defines `BuscarInicio` (search field, 2-column category grid, `Recientes`), `BuscarCategoria` (term + chips + results), `BuscarNegocio`/`BuscarProducto` (results with the assistant CTA) and `BuscarVacio` (empty state). The landing search pill is inert in the native app and the phone layout has no search today.
- L3: The web sidebar reuses one query with a 300 ms debounce and `search.businesses`; the mobile screen reuses the same hook and cards. The category grid needs a category-only search because the contract requires `q`, and a localized label is not matched by the server.
- L4: Reproducing the tablet failure: the Android `debug` build is compiled from `apps/mobile/android` with the Pixel Tablet emulator (`emulator-5556`, 2560×1600). The JS bundle already exports for Android, so a failure points at the native project or the tablet runtime path.
- L5: T2: `search.businesses` now takes `q` as optional (default ""), requires text or a category/subcategory, and an empty term with a category filter returns the visible businesses in that filter with `match: "category"`; `useBusinessSearch` enables the query for a category filter too. Tests: use-case category browse, router category browse, client category-only query; the previous empty-term rejection still holds.
- L6: T3: shared `MobileSearchScreen` with the search field, two-column category grid (the ten giros from the shared taxonomy) and recents; a taxonomy label resolves client-side to an empty term plus its category/subcategory (`resolveSearchQuery`); typed terms use the normal search. The status logic moved to `search-status.ts` and the recent rows to `RecentSearchList`, both reused by the sidebar. New strings `categories` and `back`.
- L7: T4: `apps/mobile/app/search.tsx` renders the screen with AsyncStorage and the router back action; `PlayerLanding` takes `onOpenSearch`, the mobile header forwards it, and `apps/mobile/app/index.tsx` pushes `/search`.
- L8: T1 build evidence: `./gradlew :app:assembleDebug` compiles CMake for `armeabi-v7a`, `arm64-v8a`, `x86` and `x86_64`; the first run exceeded 20 minutes and was cut (daemon reported the tasks cancelled, not failed). The tablet emulator is `x86_64`, so the next build is scoped with `-PreactNativeArchitectures=x86_64`; it succeeds in 5m25s and produces the debug APK.
- L9: T5 runtime: the tablet red screen reported `ClassCastException: String cannot be cast to Double` on `borderBottomRightRadius` of an `AndroidTextInput` — the search field's input. The input now pins `rounded={0}` (the pill belongs to the wrapper). Verified headed on the Pixel Tablet: the landing renders, `/search` shows the category grid and the recents, typing `lavanderia` returns Lavandería León with the status line, and a category tap sends the browse request. The category browse fails against staging because that API does not have the new contract yet; the local API answers the same request.
- L10: T6 verification: API 1567/1567, UI 465/465, mobile 31/31; UI, web and mobile typecheck; web build; Android export; `pnpm arch` and `pnpm exec biome check .`. The Android `assembleDebug` for `x86_64` reports BUILD SUCCESSFUL.
- L11: Pending: deploy the API with the category-only contract before the mobile category browse works against staging; the assistant CTA remains blocked on the assistant feature. No commits yet on `feat/mobile-search`.
- L12: Route files renamed to English: `apps/mobile/app/search.tsx` (`/search`) and `apps/mobile/test/app/search.test.tsx`; the test import, `PlayerLanding` push and the specs/README references follow. Expo Go (SDK 58) on the Pixel Tablet against the local API (Metro on 8082) verified: the landing renders, `/search` shows the category grid, `Comida` returns 12 results with the category status line, `lavanderia` returns Lavandería León, and the recents show `lavanderia`/`Nombre` and `Comida`/`Categoría`.
- L13: The shared search input now sets `placeholderTextColor="muted"`; on native the focused placeholder turned black and disappeared against the dark field. Verified in Expo Go on the Pixel Tablet with the empty focused input: the placeholder stays muted, matching the web sidebar.
- L14: The mobile category grid now derives from `BUSINESS_CATEGORY_ORDER` (the shared taxonomy that defines the DB slugs and the localized labels) instead of a local `SEARCH_CATEGORIES` list, so a taxonomy change reaches the grid. The design's dentist shortcut is gone because dentist is a health subcategory; the grid shows the ten giros. A test loops every category.
- L15: Committed as `f5181d9` (category-only API search), `b698847` (native search input fix) and `cb14150` (native search screen); PR #164.
- L16 (2026-12-15): Documentation sync — the category-only API contract is deployed and the `/assistant` route ships; the search-result assistant CTA remains pending as recorded in `odd/tasks/business-search.md` T10.
