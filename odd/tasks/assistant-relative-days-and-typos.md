# Assistant relative days and typo tolerance

Objective: make the support assistant understand relative day questions
("mañana", "hoy", "pasado mañana"), answer product-and-day questions without a
misleading empty fallback, and tolerate common chat typos in intent detection
and business-name matching.

Branch: `fix/assistant-relative-days-and-typos`.

Delivery: working tree only. Commits, pushes and pull requests require explicit
authorization.

Test runner: `pnpm --filter @aqui-suena/api test`, `pnpm -r typecheck`,
`pnpm exec biome check .`, `pnpm arch` and `pnpm test`.

## Specs

- S1: `requestedDirectoryDay` resolves relative days with an injected clock and
  timezone: `hoy`/`today` map to today, `mañana`/`tomorrow` to the next local
  day, and `pasado mañana` to two days ahead. "en la mañana", "de la mañana",
  "por la mañana" and "esta mañana" refer to today, not tomorrow. Explicit
  weekday names keep precedence.
- S2: When a directory question filters by product and the product search
  succeeds with zero matches, the assistant falls back to the businesses with
  hours that day, marks the evidence as a product-filter miss, and instructs the
  model to say no product matched and list the day alternatives without
  claiming they sell the product. Product matches that exist but have no hours
  that day keep the product-specific fallback.
- S3: Common chat variants are normalized before scope, intent and retrieval:
  `q`/`k`/`ke` -> `que`, `bende`/`benden`/`bendes`/`bendo` ->
  `vende`/`venden`/`vendes`/`vendo`, `xq` -> `porque`, `pa` -> `para`, `toy` ->
  `estoy`. Moderation still runs on the original message. Business-name matching
  is fuzzy per token: accents/case/punctuation folded, stopwords and intent
  words ignored, Levenshtein distance 1 for 3-5 character tokens and 2 for 6+,
  a minimum score, and the base name preferred over a longer branch.
- S4: Focused tests, the full suite, typecheck, Biome, dependency-cruiser and the
  static web build pass.

## Tasks

- [x] T1 — S1 — inline — relative day parser with injected clock/timezone and
      answer use-case wiring; tests for today, tomorrow, day after tomorrow,
      morning phrasing and a timezone boundary.
- [x] T2 — S2 — inline — product-filter miss evidence, day fallback, prompt rule
      and deterministic fallback copy; tests for zero product matches with day
      businesses, product matches without day hours and no day businesses.
- [x] T3 — S3 — inline — chat normalization, fuzzy business-name scoring,
      scope vocabulary and intent wiring; tests for `q bende El zason de Ale`, base
      versus branch selection and false positives.
- [x] T4 — S4 — inline — docs, focused checks and full local verification.

## Verification

- Focused: directory intent, directory evidence, prompt, business profile
  intent, chat text normalization and answer use case.
- `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm test` and
  `STATIC_EXPORT=1 pnpm --filter web build`.

## Log

- L1: Objective — fix relative-day intent, the product+day empty fallback and
  common chat typos without adding another model call.
- L2: Decisions — v1 resolves relative days in `America/Mexico_City`; fuzzy
  matching applies only to business names and intent words, never product
  names; no free-form LLM rewrite.
- L3 (2026-12-06): Implemented S1-S3 with TDD. Relative days use an injected
  clock and timezone; product-filter misses fall back to the day directory with
  `product_filter_miss`; chat variants normalize before scope/intent and
  business names use token edit distance with Spanish s/z and b/v equivalence.
  Focused support tests pass; full verification pending.
- L4 (2026-12-06): Verification — `pnpm --filter @aqui-suena/api test` (261
  files, 2338 tests), `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`,
  `pnpm test`, `STATIC_EXPORT=1 pnpm --filter web build` and
  `pnpm check:singletons` pass. Working tree only; no commits.
- L5 (2026-12-06): Removed the `foldForMatch` re-export from
  `support-business-profile-intent`; consumers import the helper directly from
  `support-chat-text`. No behavior change.
