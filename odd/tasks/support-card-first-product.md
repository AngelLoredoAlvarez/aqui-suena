# Support card-first product answers

Objective: product search answers render deterministically, business cards carry the business details, directory intent stops paying for plan retrieval, and unused model-only product code is removed.

Branch: working tree, no commits until explicitly authorized.
Test runners: `pnpm --filter @aqui-suena/api test`, `pnpm --filter @aqui-suena/ui test`.

## Specs

S1. Product search answers are rendered deterministically from `SupportProductMatchEvidence`; the chat model is not called for product intent.

S2. The product reply text uses one business item per business with the business name, address when present, phone when present, and hours when available. The intro names the requested product; product names and prices are not repeated in the card.

S3. Deterministic product links are business links only, so the UI can show the business details without duplicate product cards.

S4. The UI renders business-list blocks as cards with their detail lines instead of plain text. Link cards below the message exclude businesses already represented by those cards.

S5. Business cards are capped at three visible with a "Ver todos los negocios" expander.

S6. Directory intent skips plan catalog retrieval when it has no profile intent; a profile intent with hours wording keeps the plan catalog for the model.

S7. Product prompt rules and product-match validation paths that no model path uses are removed.

S8. Specs and README reflect the deterministic product path and card-first rendering.

S9. Business cards fill the available chat width, wrap detail lines, and produce no horizontal overflow at mobile web (390px), tablet web (768px) and desktop web (1440px). The three-card expander works at each viewport.

## Tasks

- T1 (S1-S3): deterministic product renderer, hours lookup, business links, tests. DONE.
- T2 (S4-S5): UI business cards and link deduplication, tests. DONE.
- T3 (S6): skip plan retrieval for directory intent, test. DONE.
- T4 (S7): remove unused product prompt/validation code, update tests. DONE.
- T5 (S8): update `docs/specs/SPEC-support-chatbot.md`, `docs/specs/SPEC-support-reply-formatting.md`, `README.md`. DONE.
- T6 (S9): responsive verification at 390/768/1440 and desktop static build. DONE.

## Log

L1. Product answers currently call the chat model even though the product evidence is already structured and bounded. The card-first layout uses the existing business-list transport, so the UI can render cards from parsed details without changing the persisted message schema.

L2. Implemented `renderProductReply`, shared business formatting (`support-business-format.ts`), product hours from a directory read in listing mode, business-only product links, UI `BusinessCards` with 20px spacing and the three-card expander, directory plan retrieval skip, and removal of product prompt/validation/product-link code. Verification: 2476 API tests, 609 UI tests, root typecheck, Biome and dependency-cruiser pass. No commits.

L3. Refined the plan skip to `wantsDirectory && !profile`: a profile question that also contains hours wording keeps the plan catalog. Added a regression test for `¿qué vende Repostería La Dulce y su horario?`; 75 use-case tests pass.

L4. Removed the `Producto:` detail line from product cards; the intro names the product and the card shows only business details. Updated renderer, use-case and docs tests. No commits.

L5. Moved the working tree to `feature/support-card-first` (no commits). Verified the real web assistant with a mocked support response at 390x844, 768x1024 and 1440x900: three cards visible, no per-card or page horizontal overflow, and the four-card expander works. `build:desktop:web` static export passed. Mobile/native shares the same Tamagui component and passes root typecheck; no emulator was available for a device screenshot. No commits.
