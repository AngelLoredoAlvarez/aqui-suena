# Support reply formatting

Objective: make support answers scannable with short paragraphs and one bullet
per line, without raw Markdown symbols or a Markdown dependency.

Design source: `docs/specs/SPEC-support-reply-formatting.md`.

Branch: `feature/support-reply-formatting` (merged; implementation commit
`89f81c3`).

Delivery: implementation, tests and documentation are merged to `main`.

Test runner: `pnpm --filter @aqui-suena/api test`,
`pnpm --filter @aqui-suena/ui test`, `pnpm -r typecheck`,
`pnpm exec biome check .`, `pnpm arch`, `pnpm test` and
`STATIC_EXPORT=1 pnpm --filter web build`.

## Specs

- S1: The system prompt defines a plain-text format in es and en: paragraphs of
  at most three sentences separated by one blank line, `•` bullets with one item
  per line, ordered markers only when order matters, and no Markdown, tables,
  headings or code blocks.
- S2: A pure server formatter runs after validation and sanitization, converts
  unordered markers to `•`, preserves ordered markers, splits inline list items
  into separate lines, removes Markdown syntax and normalizes blank lines.
- S3: The formatter is idempotent, never adds facts or links, and never changes a
  reply that already follows the contract.
- S4: A shared `SupportMessageText` renderer parses paragraphs, unordered lists
  and ordered lists into Tamagui primitives. It renders text only, with no
  Markdown/HTML parser, and keeps deterministic link cards below the text.
- S5: URLs, markdown links and identifiers remain stripped by the existing
  sanitizer before formatting; no new unsafe rendering path is introduced.
- S6: Focused unit and integration tests, full checks, static build and a staging
  multi-item answer pass; web and native render the same blocks.

## Tasks

- T1 — S1 — inline — done — formatting rules added to `support-prompt.ts` for both
  locales and pinned with prompt tests (`89f81c3`).
- T2 — S2/S3 — inline — done — `formatSupportReply` added with tests for bullets,
  ordered lists, inline list splitting, Markdown stripping, blank lines and
  idempotence (`89f81c3`).
- T3 — S2/S5 — inline — done — formatter runs after `sanitizeSupportReply` in the
  answer use case, with integration tests and fallbacks unaffected (`89f81c3`).
- T4 — S4 — inline — done — `SupportMessageText` and `parseSupportMessageBlocks`
  render paragraph/bullet/ordered/business blocks in the chat bubble; tests cover
  mixed content, long items and links (`89f81c3`).
- T5 — S6 — inline — done — full checks and shared UI tests cover the prompt,
  formatter, history normalization and renderers on web and native; the
  implementation is merged. A separate staging multi-item model answer was not
  recorded in this log.

Route notes: keep the work inline unless a delegation trigger fires. The prompt,
formatter and renderer are small independent slices with disjoint surfaces; a
parallel writer is optional only after the formatter contract is fixed.

## Verification

- Focused tests for prompt rules, formatter and renderer.
- `pnpm test`, `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`,
  `STATIC_EXPORT=1 pnpm --filter web build`.
- Browser/native check of an answer with paragraphs and at least three list
  items; no `**`, `- `, `#` or inline concatenated items visible.
- Staging answer through the real model with a request that produces a list.

## Log

- L1: Objective — normalize model replies into readable plain-text blocks and
  render bullets/paragraphs consistently across web and native.
- L2: Decisions — no Markdown dependency; prompt rules plus deterministic
  server normalization plus a small Tamagui renderer; formatter runs after
  validation and sanitization; ordered lists are preserved; prose is not
  deterministically split.
- L3: Open decisions — ordered lists versus bullets only, prose splitting and
  whether fallbacks use the formatter. The proposal is bullets plus preserved
  ordered markers, no prose splitting and model replies only.
- L4 (2026-12-05): Planning created on branch
  `feature/support-reply-formatting`. No implementation or commits yet.
- L5 (2026-12-15): Documentation sync — implementation landed in commit
  `89f81c3` (`feat(support): format assistant replies as plain-text blocks`),
  covering prompt rules, `formatSupportReply`, answer/history integration and
  `SupportMessageText`; implementation tests and CI passed. Protocol, formatter,
  history normalization and renderer details are recorded in
  `docs/specs/SPEC-support-reply-formatting.md`, and the task statuses above
  were reconciled with the merged code.
