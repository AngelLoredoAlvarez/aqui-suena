# Assistant directory day and hour queries

Objective: answer questions about businesses open on a specific day or time instead of only businesses open now, and stop returning the "no open businesses now" fallback for day-specific questions.
Branch: `fix/support-product-and-hours`.
Delivery: working tree only until explicit commit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (Vitest, local SQLite through `node:sqlite`).

## Specs

- S1: Directory intent extracts a requested day from Spanish and English day names, including plural forms.
- S2: Directory evidence accepts a requested day and optional business ids; it includes only businesses with hours that day, exposes that day's hours, and reports `requestedDay`.
- S3: A requested-day query uses a day-specific no-match fallback instead of the current "no open businesses now" fallback.
- S4: When a day query includes product terms such as "tacos", the visible product search filters the directory businesses; a product search failure falls back to all day businesses.
- S5: The prompt labels the day-specific block, uses the requested day instead of `open_now`, and keeps the current `open_now` behavior for questions without a day.
- S6: Tests cover day intent, the directory builder, prompt, orchestration, product filtering and fallbacks.
- S7: `SPEC-support-chatbot.md`, `README.md` and this document describe the day/hour behavior.

## Tasks

- T1 - S1 - inline - done - Spanish and English weekday extraction, including plural forms; 11 cases plus the current-state null case.
- T2 - S2 - inline - done - day and business-id filters in `BuildDirectoryEvidence`, day-only ranges and `requestedDay`.
- T3 - S3, S4 - inline - done - use-case day flow, product-term filtering and day-specific fallback.
- T4 - S5 - inline - done - day block, requested-day rules and `open_now` split in the prompt.
- T5 - S6 - inline - done - intent, builder, prompt and orchestration tests, including the Sunday taco regression.
- T6 - S7 - inline - done - `SPEC-support-chatbot.md`, `README.md` and this document; full repository checks green.

## Log

- L1: A question such as "¿qué tacos abren los domingos?" was treated as a current-open question. `BuildDirectoryEvidence` only kept businesses open at the current instant, and the use case returned "No encontré negocios abiertos ahora" when none were open. The change adds a requested-day filter, day-specific schedules and fallbacks, and product-term filtering for day questions.
- L2: Implementation decisions. Weekday extraction returns 0-6 and only runs for directory intent. Directory evidence accepts a day and optional business ids, keeps only businesses with hours that day, exposes only that day's ranges, and reports `requestedDay`. The prompt labels the block "Horarios del domingo" and uses `requested_day` instead of `open_now`. When the day question includes product terms, the visible product search filters the business ids; a product search failure falls back to all day businesses. A day with no matching businesses returns "No encontré negocios con horario ese día"; questions without a day keep the current-open fallback. Verification: `pnpm test` 7/7 tasks, API 249 files / 2221 tests; `pnpm -r typecheck` clean; `pnpm exec biome check .` clean; `pnpm arch` clean. Delivery state is recorded in L3.

- L3: Delivery state. Commits `f9ecea8` (product categories and weekday hours) and `45b6338` (documentation) on branch `fix/support-product-and-hours`; PR #212. No deploy or staging write was performed.
