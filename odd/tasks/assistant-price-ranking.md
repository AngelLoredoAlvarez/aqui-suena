# Assistant price ranking and product typo follow-up

Objective: fix the false-negative answer for price-qualified product queries and rank matching businesses by their cheapest matching product when the user explicitly asks for cheap or affordable options.
Branch: `feat/assistant-price-ranking`.
Delivery: working tree only until explicit authorization; no commit, push or pull request.
Test runner: `pnpm --filter @aqui-suena/api test`, `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm test`.

## Specs

- S1: Price qualifiers (`barato`, `barata`, `baratos`, `baratas`, `economico`, `economica`, `economicos`, `economicas`, `cheap`, `cheaper`, `cheapest`, `affordable`) are detected and excluded from product terms. A missing leading letter is tolerated when the shorter token is a suffix of the longer token, differs by one character and has at least five letters. Leading-letter variants are deduplicated in product queries.
- S2: A message with a price qualifier and product terms sets a cheapest-product preference. Standalone price product questions become product intent; dining/directory price questions keep directory intent with their product filter.
- S3: When the price preference is set, matching businesses are ordered by their cheapest matching product price ascending in both product and directory replies. Plan priority remains the tie-breaker. Non-price queries keep their existing order and do not render product or price lines.
- S4: Price-ranked replies show the cheapest matching product name and its formatted price. Prices come only from the matched product evidence and are never invented.
- S5: A price query requests a bounded product search limit of 100 instead of the default 20 so the cheapest product per business can be considered.
- S6: The rewrite prompt tells the model not to include price, time or day words in `productTerms`, and the cheapest preference survives a rewrite.
- S7: Tests cover the reported query, the leading-letter typo, price qualifier detection and filtering, variant dedupe, product and directory price ordering, product/price lines, unchanged non-price replies, the product search limit, and the rewrite prompt.
- S8: `docs/specs/SPEC-support-chatbot.md`, `docs/specs/SPEC-assistant-plan-priority.md`, `README.md` and this document describe the behavior. Focused tests, the full API and UI suites, typecheck, Biome and dependency-cruiser pass.

## Tasks

- [x] T1 — S1 — inline — price qualifier detection, leading-letter fuzzy matching and product-query dedupe with tests.
- [x] T2 — S2 — inline — cheapest intent flag and routing with tests.
- [x] T3 — S3, S4, S5 — inline — price-ordered product and directory replies, price display, bounded search limit and orchestration tests.
- [x] T4 — S6 — inline — rewrite prompt rule and preference preservation with tests.
- [x] T5 — S8 — inline — assistant specs, plan-priority spec, README and task document.
- [x] T6 — S8 — inline — focused and full verification.

## Log

- L1: Objective — fix the reported "No encontré negocios que vendan amburguesas hamburguesa barata." false negative and add deterministic cheapest-price ranking for explicit price queries without inventing prices or changing non-price replies.

- L2: Deterministic decisions. Price adjectives are excluded from product terms and `requestsCheapestProduct` marks the cheapest preference. A missing leading letter is tolerated when the shorter token is a suffix of the longer token, differs by one character and has at least five letters; leading-letter variants are deduplicated in `productQuery`. A price query requests 100 product rows, the directory builder accepts a `businessOrder` so the cheapest matching businesses survive the 10-entry evidence limit, and product/directory replies order paid businesses first, cheapest within the paid group, then non-paying businesses, cheapest within the non-paying group; plan priority is the tie-breaker and the reply does not claim a global price order. Price-ranked entries render `Producto`/`Precio`; non-price replies keep their order and card details. The rewrite prompt excludes price, time, day, plan and payment words from `productTerms`, and the cheapest preference survives a rewrite.
- L3: Verification evidence. Focused suites pass: 9 files and 227 tests. The full API suite passes with 270 files and 2562 tests; the UI suite passes with 92 files and 613 tests; `pnpm test` passes all 7 workspace tasks. `pnpm -r typecheck` is clean; `pnpm exec biome check .` is clean (1190 files); `pnpm arch` is clean (1011 modules, 3014 dependencies); `pnpm check:singletons` reports 15 singletons.
- L4: Delivery state. Working tree only on `feat/assistant-price-ranking`; no commit, push or pull request.
