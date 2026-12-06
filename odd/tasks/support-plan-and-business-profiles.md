# Support plan catalog and business profiles

Objective: make plan questions answer from the complete plan catalog with a short explanation per plan, and make product/service questions about a named business answer from the business profile, products and services in D1.
Branch: `feat/support-plan-and-product-answers`.
Delivery: single feature branch and pull request after explicit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (Vitest), local SQLite through `node:sqlite`.

## Specs

- S1: A plan-catalog question is detected in Spanish and English. Examples: "cuántos planes manejan", "qué planes hay", "planes y precios", "beneficios de la suscripción". A generic product price question is not a plan-catalog question.
- S2: Plan-catalog questions receive the complete active plan catalog even when vector retrieval would return fewer plans. Other plan questions keep the existing retrieval strategy.
- S3: The prompt instructs the model to explain every plan in the catalog with its name, intended audience, individual benefits and price, without omitting or inventing plans.
- S4: A product/service question about a business is detected when the message names a visible business and asks about what it sells, its products, services, catalog, description, price or information.
- S5: Business-name matching is accent-insensitive, case-insensitive and punctuation-insensitive. The most specific matching visible business is selected.
- S6: Business-profile evidence includes business id, name, category, address, phone, weekly hours, current local time, timezone, `openNow`, `closesAt`, products and services. Each product includes name, description and price; each service includes name, description and base price. The evidence is bounded and reports omitted totals.
- S7: The prompt includes the business-profile block and instructs the model to answer with all available profile information, including every listed product or service, and never invent missing products, services, prices or hours.
- S8: Post-generation validation allows the profile's product and service prices, phones, business ids and times, and rejects invented ones.
- S9: Cited profile businesses produce deterministic business links; cited products produce deterministic product links. The model never supplies URLs.
- S10: When the named business exists but has no products or services, the model still receives its profile and can answer with category, address, phone and hours instead of claiming the business is unknown.
- S11: Directory/open-now evidence is not duplicated when a business-profile answer already carries the same hours and open state.
- S12: Moderation, scope, reports, media links, feature flags and the public `support.chat` contract remain unchanged.

## Tasks

- T1 - S1, S2 - inline - done - `isPlanCatalogQuestion` and `PlanCatalogRetriever.retrieveAll()` on both retrievers; catalog questions use the full catalog. Commit `3487bfc`.
- T2 - S3 - inline - done - prompt rules for explaining every plan with audience, benefits and monthly price; tests. Commit `3487bfc`.
- T3 - S4, S5 - inline - done - product/service intent and accent/case/punctuation-insensitive business matching; 22 tests. Commit `3487bfc`.
- T4 - S6 - inline - done - `BuildBusinessProfileEvidence`, `ServiceRepository.listAllByBusiness`, product/service prioritization and caps; 6 builder tests. Commit `3487bfc`.
- T5 - S7, S10, S11 - inline - done - prompt business-profile block, empty-list markers, omitted counts, use-case orchestration and directory deduplication. Commit `3487bfc`.
- T6 - S8, S9 - inline - done - profile validation for prices, phones, ids and times; deterministic business/product links; tests. Commit `3487bfc`.
- T7 - S12 - inline - done - `worker-app.ts` composition with a shared directory reader; API suite, typecheck, Biome and dependency-cruiser clean. Commit `3487bfc`.
- T8 - S6 - inline - done - local SQLite integration with 13 businesses, bakery products/services and all three seeded plans. Commit `3487bfc`.
- T9 - all - inline - done - documentation updated in this commit; full `pnpm test` and web static build green. No push, PR or staging mutation performed.

## Log

- L1: Plan questions currently use vector retrieval with `topK = 2`, so the model receives a subset of the three active plans and miscounts them. Product/service questions only receive media evidence, and staging has no `media_insights`; therefore a known business is reported as unknown. The change adds a full-catalog path for plan questions and a bounded business-profile path for product/service questions.
- L2: Plan-catalog decisions. A folded intent detector covers plan, membership and subscription terms. `PlanCatalogRetriever` gained an optional `retrieveAll()`; both the full and vector retrievers return the repository list without embedding. Catalog questions use it, other plan questions keep vector retrieval. The prompt now requires every plan to be explained with name, intended audience, individual benefits and monthly price.
- L3: Business matching decisions. Names are normalized with NFD accent removal, lowercase, punctuation collapsed to spaces, and a whole-token sequence check. The most specific matching visible business wins. Product/service intent requires terms such as "vende", "producto", "servicio", "catálogo", "precio", "cuesta", "información", "sells", "products", "services", "catalog", "price" or "how much".
- L4: Profile evidence decisions. A profile carries business id, name, category, address, phone, hours, current local time, timezone, `openNow`, `closesAt`, products and services. Products carry name, description and price; services carry name, description and base price. The profile is capped at 10 products and 10 services per business with total and omitted counts, and a product/service named in the question is sorted first. A known business with no products or services still produces a profile.
- L5: Prompt and orchestration decisions. The prompt includes a "Fichas de negocios" block, marks empty lists as `none`, discloses omitted counts, and instructs the model to include every listed product or service without inventing data. A profile answer skips the open-now directory pack to avoid duplicating the same business. The model receives all profile facts; it never calculates or supplies URLs.
- L6: Validation and link decisions. Profile prices, phones, business ids, product/service ids, hours and current local time extend the allowed evidence. Cited businesses produce business links and cited products produce product links; services use the business link. Deduplication stays in `buildSupportLinks`.
- L7: TDD evidence. RED runs: plan intent module missing (19 tests), `retrieveAll` missing (2 failed), full-catalog use case (1 failed), plan prompt rule (1 failed), profile intent module missing (1 suite), service batch read (1 failed), profile builder module missing (1 suite), profile prompt block (5 failed), profile validation (2 failed), profile links (3 failed), profile use-case orchestration (1 failed). GREEN runs followed each implementation.
- L8: Verification evidence. `pnpm --filter @aqui-suena/api test`: 243 files / 2131 tests passed. `pnpm -r typecheck`: clean. `pnpm exec biome check .`: clean. `pnpm arch`: clean (932 modules, 2751 dependencies). `pnpm test`: 7 tasks successful. `STATIC_EXPORT=1 pnpm --filter web build`: 13 static pages generated.
- L9: Read-only staging findings: Repostería La Dulce exists in `businesses` with category food, address and phone, but has 0 products, 0 services and 0 media insights. The plans table has three active plans: Comunidad, Oficios & Servicios and Comercios & Catálogo. The feature will show the business profile immediately; product/service detail depends on loading those rows in staging.
- L10: Delivery state: code commit `3487bfc` on branch `feat/support-plan-and-product-answers`; this documentation commit follows. No push, pull request, deploy or staging write was performed yet.
- L11 (2026-12-06): Staging now carries the demo catalog and media insights. The catalog seed created 36 products across 12 food businesses and 3 services in Lavandería León, and the media-insight backfill marked 13 of 13 public flyers `ready`. Repostería La Dulce exposes Pastel de chocolate, Concha de vainilla and Galletas de nuez, and its flyer OCR contains Carlota, Chocoflan, Pay de Elote, address and phone. A `support.chat` product question about Repostería La Dulce answered from this evidence with `fallback: false`. L9 remains the historical read-only finding.
