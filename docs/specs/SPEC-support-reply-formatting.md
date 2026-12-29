# SPEC: Support reply formatting

## Status

Implemented on 2026-12-07. This spec adopts recommendation B: plain-text
formatting rules in the prompt, deterministic normalization on the server and a
lightweight block renderer in the shared chat UI. No Markdown dependency is
introduced. The server step is `formatSupportReply`
(`packages/api/src/domain/support/answer/support-reply-format.ts`); it runs on
the composed reply (model text plus the highlighted block) before the response is
returned and persisted, and it also normalizes stored assistant messages when
history is read, so old conversations render formatted without a backfill. The
UI renderer is `SupportMessageText`
(`packages/ui/src/support-chat/components/support-message-text.tsx`) with the
pure parser `parseSupportMessageBlocks`
(`packages/ui/src/support-chat/components/support-message-blocks.ts`).
Deterministic directory replies are composed by `renderDirectoryReply`
(`packages/api/src/domain/support/answer/support-directory-reply.ts`), which
emits the same plain-text contract directly and still passes through
`formatSupportReply` before the response is returned.

Related specs:

- `docs/specs/SPEC-support-chatbot.md`: assistant scope and answer contract.
- `docs/specs/SPEC-support-chat-guardrails.md`: language, moderation, links and
  deterministic links.
- `docs/specs/SPEC-support-conversation-context.md`: server-persisted context.

## Goal

Make model answers easy to scan in the chat bubble: short paragraphs separated
by blank lines, one bullet per line, consistent spacing and no raw Markdown
symbols. Lists of businesses, ideas or steps must not collapse into a single
amontonado line.

## Non-goals

- No full Markdown renderer, HTML rendering, tables, headings, code blocks,
  images or markdown links.
- No change to answer validation, evidence rules, deterministic cards or model
  selection.
- No change to moderation, language policy, conversation storage or report
  content.
- No new screen, control or visual redesign; the existing bubble typography and
  link cards stay.

## Current state

- `buildSupportPrompt` includes the plain-text formatting contract in both
  locales, and `support-prompt.test.ts` pins the rules
  (`packages/api/src/domain/support/answer/support-prompt.ts`).
- `formatSupportReply` normalizes bullets, ordered markers, inline lists,
  blank lines and Markdown syntax after validation and sanitization, is
  idempotent, and also normalizes stored assistant history on read
  (`packages/api/src/domain/support/answer/support-reply-format.ts`).
- The chat renders normalized replies through `SupportMessageText` and
  `parseSupportMessageBlocks`, covering paragraphs, unordered and ordered
  lists and business cards on web and native
  (`packages/ui/src/support-chat/components/support-message-text.tsx`).

## Format contract

The normalized reply is plain text with these block rules:

- Paragraphs are separated by exactly one blank line.
- Lists use one item per line:
  - unordered: `• ` followed by the item;
  - business list: `‣ Name | Dirección: … | Teléfono: … | Horarios: …`, used by
    the deterministic directory renderer. The address and phone fields are
    omitted when absent; hours are always present. The UI splits the fields and
    renders the name followed by indented detail lines;
  - ordered: `1. `, `2. `, ... when order matters.
- No blank line between consecutive list items.
- No Markdown emphasis, headings, blockquotes, code fences, tables or HTML.
- No URLs, markdown links or identifiers; deterministic links remain cards.
- No list item is concatenated with the previous paragraph or with another item.

Prompt rules added in both locales:

- Spanish: write short paragraphs (at most three sentences), separate blocks
  with one blank line, enumerate with `•` and one item per line, and never use
  Markdown, tables, headings or code blocks.
- English: the equivalent rules with the same limits.

## Server normalization

A pure `formatSupportReply` step runs after validation and sanitization, before
the reply is returned or persisted:

1. Normalize line endings to `\n`, trim trailing spaces and trim the whole
   reply.
2. Convert line prefixes `- `, `* `, `+ ` and `• ` to `• `; preserve the
   business marker `‣ ` and the featured marker `★ `.
3. Preserve ordered markers `1. `, `2. `, ... and normalize `1) ` to `1. `.
4. If one line contains two or more ordered, bullet or business markers, split
   before each marker so every item gets its own line. Do not split valid prose
   or a featured `★ ` line, whose summary and fields may contain hyphens.
5. Strip Markdown emphasis markers (`**`, `__`, `*` around words), heading
   prefixes (`#` through `###### `), backticks and blockquote prefixes while
   keeping their text.
6. Collapse runs of blank lines to one; remove blank lines between adjacent
   list items; keep one blank line between a paragraph and a list.
7. Return text unchanged when it already follows the contract (idempotent).

The step never adds facts, links or identifiers. Validation runs on the raw
model reply before normalization; formatting cannot rescue an invalid answer.
History reads apply the same step to stored assistant messages, so messages
persisted before this change render formatted without a data backfill; user
messages and the model conversation context stay untouched.

## UI rendering

The shared `SupportMessageText` component parses normalized text into blocks:

- paragraph block: `<Text>` with the current typography and line height;
- unordered list: one row per item with a fixed bullet column and a wrapping
  text column;
- business list: one card per business, with the initials block and name on the header,
  each field on its own detail line, 20px between cards, and a smaller internal
  gap between the header and details. Cards align to the left edge and size to
  their content up to the bubble width; name, kind and detail text stay
  left-aligned in both the plain and the interactive card. Each card is a button
  when a matching business link exists; business cards are capped at three
  visible with a `Ver todos los negocios` expander. Featured items (`★ `) reuse
  the same card with the summary on the subtitle line, the `Destacado`/`Featured`
  badge as a pill and a 2px accent left border; their highlighted links are not
  repeated as generic link cards below the message. Featured business cards
  always navigate to the business detail, including highlighted entries backed
  by product photos whose links carry product labels; those links are matched
  to the featured cards by highlighted order and normalized to business links;
- ordered list: the same layout with the marker column.

Blocks are separated with the existing bubble gap. The business list owns a
larger internal gap so consecutive businesses read as separate entries without
changing the text contract for other lists. The renderer uses only Tamagui
primitives (`XStack`, `YStack`, `Text`) so web and native behave the same. It
renders paragraphs and lists as text and business-list items as navigation
cards: no HTML, Markdown parser, external links or nested interactive elements.
Link cards below the message exclude businesses already represented by a
business card; only unmatched business/product/flyer links render there and
links with the same `businessId` collapse to the first card. Non-featured link
cards and the `Ver todos` / `Ver todos los negocios` expander size to their
content up to the bubble width (`flex-start`, max width 100%) instead of
stretching across the chat, matching featured cards. The renderer also renders
one card per business name, even when the same business appears in both a
regular and a featured block, preferring the featured card when there is a
conflict, and the profile card is only appended when the model answer does not
already contain a card for that business. Model replies are
stripped of `‣`/`★` card lines before deterministic cards are added; a featured
line's last segment is treated as its badge only when it is not a
`Field: value` detail, so a missing badge cannot turn hours into the badge.

## Ordering

```text
directory or product evidence
  → renderDirectoryReply / renderProductReply (one business-list item per business)
  → formatSupportReply (idempotent on the rendered contract)
  → API response and stored conversation text
  → SupportMessageText renderer (business cards + link deduplication)

model raw reply
  → validateSupportAnswer
  → sanitizeSupportReply (URLs, language, app name)
  → formatSupportReply (blocks, bullets, whitespace)
  → API response and stored conversation text
  → SupportMessageText renderer
```

For broad product recommendations, `renderProductReply` emits the featured `★`
entries before the `‣` product entries. The parser keeps both in one
business-list block, so the featured cards head the same list and the separate
`Otras opciones destacadas` title is not used. A named-business profile answer
appends one `‣` business card with the profile address, phone and hours before
the highlighted block.

## Acceptance criteria

- A reply containing `**Negritas**`, `- item` or `1) item` renders without the
  raw Markdown markers.
- A directory or product reply with `‣ ` items parses as a business-list block;
  each business renders as a card with its name, `Dirección:`/`Horarios:` lines
  (and `Teléfono:` when present), 20px between cards, and at most three visible
  cards plus `Ver todos los negocios`. Cards hug their text width up to the
  bubble and keep every field left-aligned, including the linked button card.
- Business link cards below the message are omitted for businesses already
  rendered as cards.
- A highlighted block with `★ ` items renders featured cards with the summary,
  the `Destacado`/`Featured` pill and the accent left border; the `★` line
  survives formatting even when the summary contains hyphens, and its
  highlighted links do not render again below the message. Every featured card
  opens the business detail, including when its highlighted link is a product
  link whose label differs from the card name and summary.
- A broad product recommendation lists the featured `★` cards before the `‣`
  product matches, without a separate highlighted-block title. A named-business
  profile answer includes its `‣` card with address, phone and hours before the
  highlighted block.
- A reply with two inline ordered items is split into two rendered list rows.
- Paragraphs and lists keep one blank block between them; list items stay
  adjacent.
- A reply already following the contract is unchanged (idempotence).
- Existing URLs are still stripped before formatting; no new link or HTML path
  is introduced.
- Web and native render the same blocks with the current typography.
- The full test suite, typecheck, Biome, dependency-cruiser, static web build and
  a staging check of a multi-item answer pass.

## Open decisions

1. Whether ordered lists are needed in v1 or only `•` bullets. The proposal
   keeps ordered markers when the model uses them.
2. Whether to split long prose paragraphs deterministically. The proposal does
   not split prose; the prompt handles length.
3. Whether the formatter should apply to fallback messages. The proposal applies
   it to model replies and deterministic directory replies; static fallbacks are
   already single sentences.
