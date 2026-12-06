# Assistant product matching and product search

Objective: make the support assistant answer product questions from the structured catalog and keep the highlighted paid block limited to businesses that sell the requested product.
Branch: `feat/assistant-product-matching`.
Delivery: working tree only until explicit commit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (Vitest, local SQLite through `node:sqlite`).

## Specs

- S1: Product query extraction folds accents and case, removes stopwords and intent words, normalizes simple plurals, caps the term count and ignores generic category words such as `comida` or `postres`.
- S2: A product intent is detected from sell/search wording (`vende`, `venden`, `dónde hay`, `busco`, `sell`, `where`, and short product queries) and is disabled for directory/hours, plan-catalog, and named-business profile questions when a profile is found.
- S3: A product catalog port searches visible businesses only, requires every specific term in the product name or description, excludes hidden businesses, and returns a bounded deterministic result.
- S4: Product-match evidence groups matching products by business with business name, category, address, phone, product name, description, price and total counts, bounded per request.
- S5: The support prompt includes product-match evidence and instructs the model to list every matching business and product with its price, without adding businesses outside the evidence.
- S6: Post-generation validation accepts prices, phones, business IDs and product IDs present in product-match evidence.
- S7: Cited product-match businesses and products produce deterministic organic links.
- S8: For a specific product query, the highlighted block only includes paid businesses whose catalog or media evidence matches the product terms; generic category questions keep the current category behavior, and named-business profile answers are unchanged.
- S9: A product search failure or absence omit product-match evidence and fall back to media-text product matching for the highlighted block; the answer path never crashes.
- S10: Tests cover extraction and intent, the D1 product search, the evidence builder, prompt, validation, links, orchestration and highlighted filtering.
- S11: `SPEC-assistant-plan-priority.md`, `SPEC-support-chatbot.md` and `README.md` describe the product-search and highlighted-matching behavior.

## Tasks

- T1 - S1, S2 - inline - done - `support-product-query` with accent folding, stopwords, generic category terms, plural variants and intent detection; 14 tests. RED: module missing.
- T2 - S3 - inline - done - `ProductCatalogSearch` port and `D1ProductCatalogSearch` with hidden-business filtering and product-term matching; 7 tests including real SQLite. RED: module missing.
- T3 - S4 - inline - done - `buildProductMatchEvidence` groups products by business with limits and totals; 3 tests.
- T4 - S5, S6, S7 - inline - done - product-match prompt block, validation and deterministic links; prompt, validation and links tests. RED: 4 failing assertions before the implementation.
- T5 - S8, S9 - inline - done - `eligibleBusinessIds` filter in the highlighted selector; 1 test.
- T6 - S8, S9 - inline - done - product intent, search, evidence, highlighted filter and Worker composition; 4 orchestration tests. API suite green.
- T7 - S11 - inline - done - `SPEC-support-chatbot.md`, `SPEC-assistant-plan-priority.md` and `README.md` updated.
- T8 - all - inline - done - full repository checks green: `pnpm test` 7/7 tasks, API 249 files / 2192 tests; `pnpm -r typecheck`; `pnpm exec biome check .`; `pnpm arch`.

## Log

- L1: The highlighted block currently filters by plan and broad category only, so paid businesses in the same category can appear for an unrelated product. Product questions also lack a cross-business product search: structured products are read only after a business name matches, and the only global path is media retrieval over flyers. The change adds accent-insensitive product terms, a visible-product catalog search, product-match evidence, and product-aware highlighted filtering.
- L2: Implementation decisions. Product terms fold accents and case, remove stopwords plus generic category words, generate singular/plural variants and cap at eight. A query is product-specific when it has terms plus sell/search wording, a price question, or a short product phrase. The catalog search scans at most 1000 visible products, requires every term in the name or description, and returns at most 20 deterministic rows. The highlighted filter applies only to product-specific queries without a named-business profile; it unions catalog business ids with media rows whose text contains every product term. Generic category questions and profile answers keep the previous category behavior. A product search failure logs and omits product evidence while media-text matching still bounds the highlighted block.
- L3: Verification evidence. `support-product-query` 14 tests, D1 adapter 7 tests, evidence builder 3 tests, prompt/validation/links 62 tests, plan priority 7 tests, orchestration 40 tests. `pnpm test`: 7/7 tasks, API 249 files / 2192 tests passed. `pnpm -r typecheck`: clean. `pnpm exec biome check .`: clean (1108 files). `pnpm arch`: clean (945 modules, 2792 dependencies). Delivery state is recorded in L5.
- L4: Additional reply-voice correction. The support prompt now forbids mentioning evidence, sources, internal data, context, search or the process, and names "Según la evidencia disponible" as a forbidden example. `sanitizeSupportReply` removes leading, sentence-boundary and comma-delimited evidence meta phrases in Spanish and English, then capitalizes the remaining sentence. Tests cover the prompt rule and the sanitizer variants; the full verification is recorded in T8.
- L5: Delivery state. Commits `399d098` (product query terms), `c61af17` (catalog search and evidence builder), `fd92635` (prompt, validation, links and highlighted filter), `511d69a` (app voice and meta-phrase removal) and `e5d9e56` (docs) on branch `feat/assistant-product-matching`; PR #211. No deploy or staging write was performed.
