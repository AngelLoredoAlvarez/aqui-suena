# Support directory and open-now answers

Objective: ground support answers about the public business directory and hours in D1, with a deterministic server-side open-now calculation.
Branch: `fix/support-directory-hours`.
Delivery: single feature branch and pull request after explicit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (Vitest), local SQLite through `node:sqlite`.

## Specs

- S1: A domain port returns every visible business with its weekly hours in one bounded read. Hidden businesses never appear. The D1 adapter must not issue one query per business.
- S2: A pure opening policy evaluates a business at an injected `now` using its IANA timezone. It supports a closed weekday, exact open and close boundaries, overnight ranges, no hours, an invalid or missing timezone, and `openMinute === closeMinute`. `openMinute === closeMinute` is closed. No hours or an invalid timezone is unknown. A timezone is invalid when `Intl.DateTimeFormat` rejects it.
- S3: Directory evidence is separate from media evidence. Each directory entry carries business id, name, category, address, phone, weekly hours, current local time, timezone, `openNow`, and the next closing time when open. Directory entries do not carry media id, media kind, or score.
- S4: The assistant detects directory and hours intent in Spanish and English, including "abiertos ahora", "horario", "a qué hora cierra", "está abierto", and their English equivalents.
- S5: When the directory has open businesses, the answer is grounded in the directory evidence even when `media_insights` is empty. Closed and unknown businesses are excluded from what the model receives.
- S6: The prompt includes the current local time and `open_now` per business, instructs the model to use them as the only source of truth, and does not claim there is no evidence when directory evidence exists.
- S7: When no visible business is open, the assistant returns the deterministic no-open-businesses fallback for the locale and never suggests human support.
- S8: Post-generation validation rejects times that are not present in the evidence, including directory hours, the current local time, and the closing time.
- S9: Deterministic business links are generated from cited directory evidence with the existing `SupportLink` shape. The model never supplies URLs.
- S10: The visible-bullet list is capped at 10 open businesses for the prompt; the total open count is reported so the prompt can disclose how many were omitted.
- S11: Directory reads are ordered by category taxonomy and then business name. The product keeps no location, distance, or geocoding behavior.
- S12: Moderation, scope, reports, media links, and the public `support.chat` contract remain unchanged.

## Tasks

- T1 - S2 - inline - done - `openingStateAt` and `localTimeAt` in `domain/directory/contracts/listing.ts`; 11 new policy tests. Commit `0ebd285`.
- T2 - S1, S11 - inline - done - `BusinessDirectoryReader`, `D1BusinessDirectoryReader`, `HourRepository.listByBusinesses`, chunked D1 batch read; real SQLite adapter test. Commit `0ebd285`.
- T3 - S3, S5, S10 - inline - done - `BuildDirectoryEvidence` with cap, total count and category/name order; 3 tests. Commit `b529028`.
- T4 - S4 - inline - done - `isDirectoryOrHoursQuestion` with Spanish/English patterns and app-context guard; 24 tests. Commit `b529028`.
- T5 - S6, S7 - inline - done - prompt directory block, `SUPPORT_FALLBACKS.noOpenBusinesses`, use-case orchestration; 5 tests. Commit `b529028`.
- T6 - S8, S9 - inline - done - directory validation inputs and cited deterministic business links; 6 tests. Commit `b529028`.
- T7 - S12 - inline - done - `worker-app.ts` composition; API suite, typecheck, Biome and dependency-cruiser clean. Commit `b529028`.
- T8 - S5, S10 - inline - done - local SQLite integration with 13 businesses and empty `media_insights`. Commit `b529028`.
- T9 - all - inline - done - documentation updated in this commit; full `pnpm test` and web static build green. No push or staging mutation performed.

## Log

- L1: The support answer path retrieves plans and media only. Business and hour rows are loaded after a media match, so a directory question with an empty media index produces no evidence. The change adds a direct directory read, computes `openNow` on the server with an injected clock, and keeps the existing answer contract.
- L2: Opening policy decisions. The policy lives beside the existing directory opening helpers and reuses one timezone resolver. Open is `openMinute <= local minute < closeMinute`; a weekday without a row is closed; overnight ranges cover both sides of midnight; `openMinute === closeMinute` is closed; no hours or an invalid/empty timezone is unknown. Unknown and closed businesses are excluded from open-now evidence. The nearest closing time is chosen when a day has overlapping ranges.
- L3: Directory read decisions. The port returns visible businesses with weekly hours. The D1 adapter performs two queries: `BusinessRepository.listAll()` for visible rows and one chunked `HourRepository.listByBusinesses()` query per 100 ids. The chunk limit keeps the query inside D1's bound-parameter limit without per-business queries.
- L4: Evidence and prompt decisions. Directory evidence is a separate optional pack on `SupportEvidencePack`; it does not reuse `mediaId`, `kind` or `score`. The builder sorts open entries by category taxonomy and name, caps the prompt at 10 and reports `totalOpen`. The prompt exposes `open_now`, `current_local_time` and `closes_at`, instructs the model not to calculate them, and omits the no-media-evidence sentence when directory evidence exists.
- L5: Fallback and validation decisions. A directory/hours intent with no open business returns `SUPPORT_FALLBACKS.noOpenBusinesses` before the model and never suggests human support. Validation extends allowed times, phones and business ids with directory evidence, so an invented opening or closing time invalidates the answer. Directory links are built only from cited open businesses.
- L6: Intent detection decisions. Spanish and English patterns cover open/closed state, schedules, opening and closing times. A message that mentions app, support, account, plan, invoice, payment or billing without a business noun is excluded so support-hours questions keep their existing path.
- L7: TDD evidence. RED runs: `openingStateAt` missing (11 failed), `listByBusinesses`/adapter missing (3 failed), evidence builder module missing (1 suite failed), intent module missing (1 suite failed), prompt directory block missing (4 failed), directory validation inputs missing (1 failed), directory links missing (3 failed), no-open fallback missing (3 failed), chunking missing (1 failed). GREEN runs followed each implementation; the final API suite is green.
- L8: Verification evidence. `pnpm --filter @aqui-suena/api test`: 239 files / 2061 tests passed. `pnpm -r typecheck`: clean. `pnpm exec biome check .`: clean. `pnpm arch`: clean (925 modules, 2721 dependencies). `pnpm test`: 7 tasks successful. `STATIC_EXPORT=1 pnpm --filter web build`: 13 static pages generated.
- L9: Read-only staging re-verification: `businesses=13`, `hours=72`, `media=13`, `flyers=13`, `media_insights=0`; Tacos "El Profe" has Monday-Saturday 09:00-15:00 in `America/Mexico_City`. No staging write, deploy, backfill or cleanup was executed.
- L10: Code commits: `0ebd285` (directory port, opening policy, batch hour read, D1 adapter) and `b529028` (support evidence, intent, prompt, fallback, validation, links, composition and integration test). This documentation commit follows; push and PR are authorized separately.
