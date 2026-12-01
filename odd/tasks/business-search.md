# Business search

Objective: implement the directory search defined by `docs/designs/screens/*/s02-busqueda-y-asistente.md` — one term against business name, category and product, with the category/open/delivery filters, paid-plan-first ranking, a status line, an empty state and recent searches — starting from the server contract and the landing sidebar entry point. Branch `feat/business-search`. Test runner: `vitest run` per package plus `node --test "scripts/*.test.mjs"`.

## Specs

- S1: A public search resolves one term against the business name, the localized category label and the product name, and reports which source matched.
- S2: The search accepts the existing filters (giro/subcategory, open now, delivery) and returns a bounded page.
- S3: Results rank paid plans before community plans, then by relevance and name; the open state is derived from the weekly hours and the business timezone.
- S4: A product match carries the matched product name and price so the card can render the design's product line.
- S5: The landing sidebar exposes a real search input in place of the inert pill: debounced query, clear action, status line, empty state with the assistant link, and recent searches stored locally.
- S6: The search result reuses the carousel item shape plus match metadata, so the sidebar keeps rendering the same cards.
- S7: `pnpm typecheck`, `pnpm test`, `pnpm arch`, `pnpm exec biome check .`, `pnpm --filter @aqui-suena/db db:generate` and the builds pass.

## Tasks

- T1 — mapping — delegated — map the carousel pipeline, products, hours, plan ranking and client entry points — DONE
- T2 — S1/S4 — inline — add the search contract and result type — DONE
- T3 — S1..S4 — inline — add the search use case with injected repositories — DONE
- T4 — S1..S4 — inline — add the repository reads the use case needs — DONE (reuses `listAll` and `listAllByBusiness`)
- T5 — S1..S4 — inline — expose `search.businesses` on the public router — DONE
- T6 — S1..S4 — inline — test the use case and the router — DONE
- T7 — S5 — inline — add the client search hook — DONE
- T8 — S5/S6 — inline — wire the sidebar input, results, status and empty state — DONE
- T9 — S7 — inline — run the full verification suite — DONE
- T10 — S5 — inline — recent searches and the assistant CTA — PENDING

## Log

- L1: Objective — ship the directory search from the approved design, starting on a dedicated branch without commits until requested.
- L2: The design searches one term across name, category and product; results show the matched source in the status line, rank paid plans first, and fall back to the assistant when there are no results. The landing keeps the list in the left column (web/tablet) or a full screen (mobile).
- L3: The category taxonomy is already merged into `main` (PRs #160 and #161): ten giros, 28 subcategories, `laundry` under Oficios, legacy values retired. The search can rely on it.
- L4: The current landing has an inert `SearchPill` button and client-side category/open/delivery chips over the carousel items; there is no query input, no product search and no recent searches.
- L5: Mapping decisions — `ads.carousel` is not a directory feed (it drops every business without a flyer), so search gets its own read path; the use case loads the visible businesses and joins products, hours and the active subscription per business, mirroring the carousel's N+1 pattern (a SQL/FTS optimization is a follow-up); the category label match stays client-side because labels live in i18n, while the server matches the name, the free-text category and the product name; accents and case are folded in JS.
- L6: Server slice in `contracts/search.ts`, `use-cases/search-businesses.ts`, `server/routers/directory/search.ts`, registered as `search.businesses` in `server/trpc/router.ts`; client in `fetchBusinessSearch` and `useBusinessSearch`.
- L7: Ranking uses the plan entitlements priority (commerce 20, trades 10, community 0), then the match source (name, category, product), then the name; `openNow` filters on `isOpenNow` and closed results expose `opensAt`.
- L8: End-to-end against the running local API: `search.businesses` returns matches for name ("comida", "lavanderia", "leon", "pollos") with plan, open state and `opensAt`; the response shape validates against `businessSearchOutput`.
- L9: Tests added: 10 use-case cases (accent/case, product match with price, free-text category, name preference, paid-first ranking, category/subcategory/open/delivery filters, hidden exclusion, empty/unmatched term, limit), 5 router cases (matches, product, filters, ranking, validation) and the client/hook fetch tests.
- L10: Sidebar slice — `SearchField` replaces the inert pill; the sidebar owns the query and calls `useBusinessSearch` when the term is non-empty, keeps the carousel list for an empty term, applies the chips as server filters while searching, shows a status line (count, source, paid plans first), a loading/error line and an empty state with a clear action.
- L11: `BusinessCard` accepts the search result directly: optional subcategory label, "Plan de pago" badge for paid plans, product match with its price and a name highlight for the typed term.
- L12: Tests: UI 416 (10 new: search results, status, empty state, category filter, plan badge, product line, subcategory label, name highlight), full workspace 7/7, UI coverage 89.99/80.92/89.74/91.76 against 86/73/81/86.
- L13: Browser check: the dev web app points at the staging API, which does not have `search.businesses` yet, so the live page cannot return results. Against the local API (fetch redirected in the browser), "pollos" returns one name match with the status line, "lavanderia" returns Lavandería León with the Lavanderías label and the Plan de pago badge, and "zzz" shows the empty state.
- L14: Blocking finding outside this branch: the staging API runs the taxonomy code (`businesses.list` returns the new fields) but its D1 still has the legacy `services` row, so `businesses.list` page 3 and `ads.carousel` return 500. The search 404 is expected until this branch deploys. Fixing staging requires reclassifying the legacy row in its D1, which needs explicit authorization for that remote database.
- L15: Staging fixed with explicit authorization: `aqui-suena-db-staging` had exactly one legacy row (`Lavandería León`, `services`); it was updated in place to `trades` + `laundry`, clearing the free-text columns. Verified: `businesses.list` returns 13 rows (12 `food`, 1 `trades`), `ads.carousel` returns 22 items with HTTP 200, and the staging landing renders the sponsored list again. The search procedure still 404s there until this branch deploys.
- L16: Lesson: the taxonomy deploy removed legacy support before the deployed data was reclassified, and the staging seed carried the same `services` row as development. A taxonomy change that retires values needs a pre-deploy data check/backfill, not only a warning in the PR.
- L17: Visual fix: on focus the inner input painted its default 2px outline as a second rectangle over the wrapper's rounded accent border. The input now carries `search-field-input` and the web stylesheet removes its focus outline (`.search-field-input:focus { outline: none; }`); the wrapper keeps the single orange pill. Verified in the browser: the computed outline style is `none` and a focused screenshot shows only the accent border.
- L18: Debounce: the sidebar keeps the typed term for display and sends a 300 ms debounced term to `useBusinessSearch`; while the debounce is pending it shows "Buscando…" and suppresses the empty state. Verified in the browser: typing "comida" produced only the `q=comida` request (the repeated entries are TanStack retries of the staging 404, not per-keystroke requests). The debounce hook has its own fake-timer tests.
- L19: Documentation updated: `README.md` (routes and changelog), `SPEC-landing.md` (status, sidebar search behavior, i18n, interactions, search data) and `SPEC-business-directory.md` (the `search.businesses` contract). The only comments added in code are the CSS focus gotcha and the fixed-time note in the search use-case test; the source files carry none.
