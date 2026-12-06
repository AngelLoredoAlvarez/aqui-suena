# Assistant product categories

Objective: treat product-category questions such as "postres" as product searches, so answers and highlighted alternatives only include businesses whose catalog or media evidence supports that category.
Branch: `fix/product-category-matching`.
Delivery: working tree only until explicit commit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (Vitest, local SQLite through `node:sqlite`).

## Specs

- S1: A product query carries required specific terms and product-category groups. Specific terms require every term; each category group requires at least one alternative.
- S2: `postre`/`postres` is a dessert category with alternatives covering pastel, tarta, flan, chocoflan, carlota, pay, galleta, concha, helado, dulce and repostería. Category detection runs before generic-term filtering.
- S3: Product intent is true when the query has specific terms or categories and matches sell/search, price or short product phrasing.
- S4: The visible product catalog search and the highlighted-block filter share the same matcher; category queries match any alternative in the product name or description and in media evidence text.
- S5: Specific product queries such as "tacos de bistek" keep all-term matching.
- S6: Tests cover dessert extraction, the matcher, the D1 search, orchestration and the regression: a dessert query highlights Repostería La Dulce and excludes Tacos "El Profe".
- S7: `SPEC-support-chatbot.md`, `SPEC-assistant-plan-priority.md`, `README.md` and this document describe the category behavior.

## Tasks

- T1 - S1, S2, S3 - inline - done - product query carries specific terms plus category groups; `postre/postres` maps to a dessert category; 19 tests.
- T2 - S4, S5 - inline - done - the catalog adapter and highlighted filter share `matchesProductQuery`; category queries use any-match and specific products keep all-term matching.
- T3 - S6 - inline - done - unit, adapter, local-SQLite and orchestration tests, including the dessert regression.
- T4 - S7 - inline - done - `SPEC-support-chatbot.md`, `SPEC-assistant-plan-priority.md`, `README.md` and this document.
- T5 - all - inline - done - `pnpm test` 7/7 tasks, API 249 files / 2221 tests; `pnpm -r typecheck`; `pnpm exec biome check .`; `pnpm arch`.

## Log

- L1: "dame los negocios que vendan postres" was treated as a generic category question because `postre`/`postres` were in the generic-term list, so product search and highlighted filtering were skipped and the paid block fell back to broad `food` category matching. Tacos "El Profe" appeared even though it sells tacos, not desserts. The change models product categories explicitly and shares an any-match/ all-match matcher between the catalog search and the highlighted block.
- L2: Implementation decisions. A product query now carries required specific terms and category groups. Each category group matches at least one alternative; specific terms still require every term. The dessert category covers postre, pastel, tarta, flan, chocoflan, carlota, pay, galleta, concha, helado and repostería. The D1 catalog search and the highlighted filter call the same matcher, so "dame los negocios que vendan postres" finds Repostería La Dulce from its products and excludes a taco business whose media text has no dessert term. Verification: `pnpm test` 7/7 tasks, API 249 files / 2221 tests; `pnpm -r typecheck` clean; `pnpm exec biome check .` clean (1111 files); `pnpm arch` clean (945 modules, 2797 dependencies). Delivery state is recorded in L3.

- L3: Delivery state. Commits `f9ecea8` (product categories and weekday hours) and `45b6338` (documentation) on branch `fix/support-product-and-hours`; PR #212. No deploy or staging write was performed.
