# Assistant holiday and special-hours answers

Objective: answer whether a business opens on a holiday or special date without inferring closures from labor law. Holidays are calendar context; the owner's special hours are the only source of truth.
Branch: `feat/support-holiday-hours` (future branch; not started).
Delivery: planning document only. No implementation in this branch.
Test runner: `pnpm --filter @aqui-suena/api test` (planned).

## Specs

- S1: Detect holiday and date intent in Spanish and English: `feriado`, `festivo`, `puente`, named holidays (`Navidad`, `Año Nuevo`, `Día de Muertos`), and explicit dates such as `25 de diciembre`.
- S2: A holiday catalog supplies only date, name, scope (`national`, `state`, `local`, `custom`) and recurrence. It never decides whether a business opens.
- S3: A business special-hours record is the only authority for a holiday opening: exact date first, then recurring month/day, then the regular weekly schedule.
- S4: When the owner has no special-hours record, answer with the holiday name, the regular weekly schedule and a request to confirm with the business. Never claim a business closes because of a holiday.
- S5: The assistant must not use LFT, `descanso obligatorio`, legal advice or any legal interpretation.
- S6: Owners can register exact-date or recurring exceptions with `closed`, optional opening range, a label and a note; a bulk template can prefill common holidays without applying them silently.
- S7: Tests cover date resolution, holiday names, precedence, timezone and year rollover, owner overrides, no-data fallback and the absence of legal wording.

## Design

Data:

- `holidays`: `id`, `date` or `month`/`day`, `name`, `scope`, `recurring`, `year`, `last_reviewed`.
- `business_special_hours`: `id`, `business_id`, `date` or `month`/`day`, `closed`, `open_minute`, `close_minute`, `label`, `note`, `updated_at`.

Flow:

1. Resolve the holiday or date in the business timezone.
2. Look up an exact business exception, then a recurring exception, then the regular weekly schedule.
3. Use the holiday catalog only to name the date.
4. Answer with provenance:
   - “Repostería La Dulce registró que el 25 de diciembre abre de 9:00 a 14:00.”
   - “El 25 de diciembre es Navidad. Tacos El Profe no registró horario especial; su horario regular de jueves es 9:00–15:00. Confirma con el negocio.”
   - “El 25 de diciembre es Navidad y no tengo el horario de ese negocio.”

Phases:

- Phase 1: static holiday catalog plus regular weekly hours; no owner exceptions yet. The answer names the holiday, shows the regular schedule and states that no special hours are registered.
- Phase 2: owner-managed special hours through API/UI, used before the regular schedule.
- Phase 3: reminder workflow for owners to update holidays and a yearly catalog review.

## Tasks

- T1 - S1, S2 - pending - holiday/date intent, catalog and date resolution.
- T2 - S3, S6 - pending - special-hours schema, repository, owner endpoints and bulk template.
- T3 - S4, S5 - pending - answer flow, precedence and no-data fallback without legal wording.
- T4 - S7 - pending - tests for dates, precedence, timezone, rollover and owner overrides.
- T5 - S7 - pending - `SPEC-support-chatbot.md`, `README.md` and this document updated after implementation.

## Log

- L1: Listeners ask whether a business opens on a holiday or special date. The product scope is calendar holidays, not legal rest days: the holiday catalog only provides context, and the owner's special hours decide opening. No LFT or `descanso obligatorio` interpretation is part of the feature.
