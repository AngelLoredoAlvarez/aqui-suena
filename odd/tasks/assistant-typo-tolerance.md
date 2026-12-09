# Assistant typo tolerance

Objective: tolerate product, category and business-name spelling errors in support assistant queries with a deterministic fuzzy layer and one bounded model rewrite only when the deterministic pipeline misses.
Branch: `feat/assistant-typo-tolerance`.
Delivery: working tree only until explicit authorization; no commit, push or pull request.
Test runner: `pnpm --filter @aqui-suena/api test`, `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm test`.

## Specs

- S1: A pure domain vocabulary builder indexes product names, product categories and business names. A bounded edit-distance/trigram matcher with length, phonetic and prefix guards tolerates spelling errors. The layer performs no AI or network calls.
- S2: Product intent, visible-product search and directory product filtering use the fuzzy matcher while preserving exact, accent-folded, singular/plural and joined-name behavior. Very short or generic tokens never fuzzy-match, and unrelated products or businesses are not matched.
- S3: Business-name matching tolerates apostrophe and bounded token spelling variants without matching unrelated names.
- S4: A model rewrite runs at most once and only when the deterministic pipeline misses: the product search returns zero matches, or the message has product-like terms with no product/directory intent, no profile match and no media evidence. It never runs when a deterministic match succeeds, when the rewrite dependency or vocabulary is unavailable, or when the AI budget is exhausted.
- S5: The rewrite prompt corrects spelling and normalizes the query in the configured locale while preserving intent, forbids invented businesses, prices, hours, promotions and plans, requests strict JSON with `correctedQuery`, `productTerms`, `day`, `businessName` and `recommendation`, and receives only bounded known vocabulary.
- S6: A rewrite response is accepted only when its shape and bounds are valid, every product term is a known product/category/business term, a business name is a known visible business already referenced by the original message, the day matches the original day when present, and the corrected query adds no unknown token, fact or unsafe content. Any invalid, unsafe, ambiguous or malformed response falls back to the original query.
- S7: Moderation and scope classification run on the original query. The rewrite is never stored or shown as the user's message. The corrected query is only a hint that re-runs the deterministic intent, product and directory pipeline once, with no loops.
- S8: Focused tests cover hamburguezas, hotkeks, monchis, accents/plurals, exact matches, joined names, short/generic no-overmatch, one rewrite call on a miss, no call on deterministic success, malformed or unsafe output fallback, budget exhaustion fallback, and original moderation/scope preservation.
- S9: `docs/specs/SPEC-support-chatbot.md`, `README.md` and this document describe the fuzzy layer and conditional rewrite.
- S10: Focused tests, the full API and UI suites, typecheck, Biome and dependency-cruiser pass.

## Tasks

- [x] T1 — S1 — inline — pure typo-tolerance module, vocabulary builder and fuzzy matcher with tests.
- [x] T2 — S2, S3 — inline — product/category/joined-name matching, D1 catalog vocabulary correction and business-name apostrophe handling with tests.
- [x] T3 — S5, S6 — inline — rewrite prompt builder, strict parser and validator with tests.
- [x] T4 — S4, S7 — inline — conditional rewrite orchestration, optional dependency wiring and integration tests.
- [x] T5 — S8, S10 — inline — focused and full verification.
- [x] T6 — S9 — inline — assistant spec, README history and task document.

## Log

- L1: Objective — add deterministic fuzzy spelling tolerance for product, category and business-name matching, plus one budgeted model rewrite used only after a deterministic miss, without inventing facts or changing exact matching.
- L2: Deterministic layer decisions. `support-typo-tolerance.ts` builds a vocabulary from category keywords, business names and product names (category and business names first, 500-term cap). The matcher requires at least five characters, a shared three-character phonetic prefix, a length-dependent edit limit (1 up to length 6, 2 at length 7, 3 at length 8+), and a 0.3 trigram floor; phonetic folding covers s/z, b/v and c/k/qu. `matchesProductQuery` adds direct token fuzzy matching, `productQuery` fuzzy-detects category keywords, and `D1ProductCatalogSearch` corrects query terms from the visible catalog before filtering and exposes the same vocabulary through `SupportVocabularySource.load`. Business-name matching removes apostrophes before folding.
- L3: Rewrite layer decisions. The optional `rewriteQuery` dependency reuses the budgeted support answer model; `productVocabulary` reuses the D1 catalog adapter. The rewrite runs once when the product search returns zero matches, or when product-like terms have no product/directory intent, no profile match and no media evidence. The prompt uses the configured locale, bounded vocabulary and strict JSON. Validation rejects malformed shapes, unknown product terms, invented or unreferenced business names, a different day, dropped negation, any added token that is not a spelling correction of an original token, prices, times, links, profanity and digits absent from the original message. Validated `productTerms` are used as surface terms so the reply label keeps "hamburguesas" and "hotcakes"; multi-word terms fall back to canonical terms. The corrected query re-runs intent, profile, product and directory logic once, preserving the original day; no second rewrite is attempted.
- L4: Verification evidence. Focused typo/product/business/rewrite/use-case/D1/local SQLite suites pass; `pnpm test` passes all 7 workspace tasks; the API suite passes 270 files and 2541 tests and the UI suite passes 92 files and 613 tests; `pnpm -r typecheck` is clean; `pnpm exec biome check .` is clean (1189 files); `pnpm arch` is clean (1015 modules, 3016 dependencies).
- L5: Delivery state. Working tree only on `feat/assistant-typo-tolerance`; no commit, push or pull request.
