# SPEC: Support conversation context

## Status

Implemented and merged in PR #213 on 2026-12-06. The `supportConversations`
flag is off by default in code and enabled in staging; the full staging
validation checklist and privacy-copy approval for production remain pending.
This spec adds persistence, ownership, context assembly, retention and history
restore without changing the read-only and moderation guarantees of the
assistant.

Related specs:

- `docs/specs/SPEC-support-chatbot.md`: assistant scope and data access.
- `docs/specs/SPEC-support-chat-guardrails.md`: scope gate, es-MX language,
  moderation, deterministic links and report content.
- `docs/specs/SPEC-support-media-context.md`: media evidence and transient
  listener images.

## Goal

Let the support assistant answer follow-up questions using the recent messages
of the same conversation, while keeping the conversation bound to its owner,
bounded in size, private by default and free of stored listener images.

Examples of the intended behavior:

- "Busco tacos abiertos" → answer with businesses.
- "¿Y los que están a domicilio?" → answer using the previous turn.
- "¿Cuál de esos cierra más tarde?" → answer using the previous evidence set.

## Non-goals

- No client-authored history as the source of truth. The client may send the
  conversation credential, never the trusted history.
- No storage of listener images, image bytes, data URIs or image URLs.
- No storage of blocked, off-topic or rejected messages.
- No model-authored URLs, IDs, prices or hours. Links and facts still come from
  the current retrieval evidence.
- No cross-account or cross-conversation reads.
- No change to the read-only nature of the assistant.
- No change to the existing report-content flow.

## Decisions

### D1. Server-persisted conversations in D1

Conversations and text turns live in D1. A conversation is identified by an
opaque id and an opaque client token; the server stores only the token hash.
Authenticated conversations also store the `account_id` from the request
context, never from input.

### D2. Anonymous and authenticated ownership

- Authenticated (`ctx.user` present): the conversation belongs to
  `account_id`; every read and write verifies the same account.
- Anonymous: the conversation is protected by a 32-byte random token returned
  once per conversation. Possession of the token is the credential.
- Invalid, expired or mismatched credentials answer `NOT_FOUND`; the client
  clears the local credential and starts a new conversation. The API never
  reveals whether an id exists under another owner.

### D3. Backward-compatible stateless fallback

Requests without conversation fields keep the current stateless behavior and
create no rows. New clients start a conversation by omitting the fields,
receive credentials in the response, and send them on later turns. A
`supportConversations` feature flag, default off, disables persistence and
history restore while keeping the current chat usable.

### D4. Bounded context window

The model receives at most the last 12 messages (6 user/assistant turns) and at
most 4,000 characters of history, in chronological order, plus the current
message. The system prompt remains the current product, scope, language,
moderation and evidence rules. History is sent as role messages, never appended
to the system prompt as instructions.

### D5. Images remain transient

A listener image is processed for the current turn only. The conversation stores
neither the image nor a data URI, URL or caption of it. Historical turns contain
text only. The current image-moderation and no-storage rules are unchanged.

### D6. Moderation and scope stay authoritative

- The current message is moderated before any retrieval or model call.
- Blocked, off-topic and rejected turns are not persisted.
- Only completed, non-blocked, on-topic turns are persisted, using the final
  sanitized assistant reply.
- A short follow-up may inherit the topic of the last on-topic turn for the
  scope gate; it cannot bypass moderation. A deterministic follow-up detector
  and a bounded combined query are used for retrieval, not a free-form rewrite.
  Standalone questions that begin with a definite article (`el`, `la`, `los`,
  `las`) are not follow-ups; only explicitly referential phrasing (`el primero`,
  `el de …`, `la que …`, demonstratives) inherits the previous turn.
- A short answer to the deterministic directory clarification (`¿Negocios de
  qué tipo? …`) is also combined with the previous user turn using the last
  assistant message from persisted history. This resolves category filters
  (`comida`, `plomería`, `ferretería`), delivery-only answers and short
  `de <subject>` fragments through the deterministic directory path, including
  paid-first ordering and clickable business cards for every listed business.
- Prior links remain visible in the UI, but new links are generated only from
  the current evidence set.

### D7. Retention and deletion

Proposed default: 24-hour TTL for all conversations in v1, configurable by the
API. A scheduled cleanup deletes expired conversations and cascades their
messages. Account deletion deletes the account's conversations. The privacy
notice must state that chat text is stored for context and for how long; image
storage remains excluded.

### D8. History restore

The UI restores the recent text history from the server when it has a valid
conversation credential, so persistence is visible to the listener. The
credential stores the server-provided `expiresAt`; when it has passed, the UI
discards it locally without a request. Restored messages include role, text,
timestamp and deterministic links; images are not restored. A `support.history`
endpoint is scoped exactly like `support.chat`. The shared chat surface renders
the localized date and time of each restored message below its bubble from the
returned `createdAt`.

## Data model

### `support_conversations`

| Column            | Type    | Notes                                                     |
| ----------------- | ------- | --------------------------------------------------------- |
| `id`              | text    | Primary key, server-generated opaque id.                  |
| `account_id`      | text    | Nullable; references `accounts(id)` on delete cascade.    |
| `token_hash`      | text    | SHA-256 of the client token; unique, never the plaintext. |
| `locale`          | text    | Last used locale.                                         |
| `status`          | text    | `active` or `expired`; default `active`.                  |
| `created_at`      | integer | Epoch seconds.                                            |
| `updated_at`      | integer | Epoch seconds.                                            |
| `last_message_at` | integer | Epoch seconds; drives retention and ordering.             |
| `expires_at`      | integer | Epoch seconds; cleanup boundary.                          |

Indexes: `(account_id, last_message_at)`, `(expires_at)`, unique
`(token_hash)`.

### `support_messages`

| Column            | Type    | Notes                                                     |
| ----------------- | ------- | --------------------------------------------------------- |
| `id`              | text    | Primary key.                                              |
| `conversation_id` | text    | References `support_conversations(id)` on delete cascade. |
| `role`            | text    | `user` or `assistant`.                                    |
| `content`         | text    | Sanitized text only; no image data.                       |
| `links_json`      | text    | Optional deterministic links for assistant messages.      |
| `created_at`      | integer | Epoch seconds.                                            |

Index: `(conversation_id, created_at)`.

## Proposed contracts

`support.chat` input adds optional credentials and keeps the existing fields:

```ts
support.chat({
  message: string,
  locale?: string,
  image?: { mime: string, data: string },
  conversationId?: string,
  conversationToken?: string,
});
```

Response adds the conversation state. Credentials are returned so a fresh client
can continue on the next turn:

```ts
{
  reply: string,
  fallback: boolean,
  links: SupportLink[],
  conversation: { id: string, token?: string, expiresAt: string } | null,
}
```

The token is present on creation and echoed for anonymous continuations; an
authenticated continuation may return only the id because the account already
owns the conversation. `expiresAt` is an ISO timestamp so the client can discard
an expired credential without a request.

`support.history` restores text history for a valid credential:

```ts
support.history({
  conversationId: string,
  conversationToken: string,
  limit?: number, // default 20, max 50
});
```

```ts
{
  messages: {
    id: string,
    role: "user" | "assistant",
    content: string,
    links: SupportLink[],
    createdAt: string,
  }[],
}
```

Operational rules:

- New conversation without credentials: create, store, return credentials.
- Existing conversation: verify token/account, append the user turn, answer,
  append the assistant turn, refresh `last_message_at` and `expires_at`.
- Invalid or expired conversation: answer `NOT_FOUND`; no partial turn is
  written.
- Message limit per conversation: 100; above it, `TOO_MANY_REQUESTS` and the
  client starts a new conversation. The client distinguishes this response from
  the global rate limiter by the error message, clears the stored credential and
  retries the turn once without credentials.
- New conversations per IP and per account are rate-limited; existing
  `ai_usage` counters continue to account for model cost.
- Expired conversations are deleted by the scheduled cleanup; account deletion
  removes the account's conversations.

## UX and design mapping

| Surface          | Behavior                                                                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web assistant    | Restores text history when a stored credential exists; keeps current panel, sidebar and player layouts.                                                                                                   |
| Mobile assistant | Restores text history through AsyncStorage; keeps the current full-screen chat and player.                                                                                                                |
| New conversation | Closing the assistant does not silently erase the conversation; a new conversation starts when the credential is absent, expired or explicitly cleared. Any new visible control requires design approval. |

No new screen is introduced. The disclaimer, chips, link cards, report screens,
player and business list stay unchanged.

## Security and privacy

- Token comparison is constant-time; plaintext tokens are never stored or
  logged.
- Conversation ids and tokens are opaque; no sequential ids.
- All reads and writes verify ownership server-side; `account_id` and
  `conversation_id` are never trusted from input without verification.
- History restored to the client contains only text, roles, timestamps and
  public deterministic links.
- Listener images remain transient and are never written to D1, R2, logs or the
  vector index.
- Blocked and off-topic messages are not stored, so a blocked attempt cannot
  become model context.
- The privacy notice must be updated before the flag is enabled in production.
  Proposed copy: "El texto de tus conversaciones con el asistente se guarda
  hasta 24 horas para recordar el contexto. Las imágenes no se guardan y puedes
  empezar una conversación nueva cuando quieras."

## V1 decisions

Resolved on 2026-12-06 for the first implementation:

1. Retention: 24 hours for every conversation, anonymous and authenticated.
2. History restore ships in v1.
3. Credential storage: web `localStorage`, native `AsyncStorage`, through an
   injected store; in-memory only when no store is provided.
4. Limits: 100 messages per conversation; the existing request rate limiter
   covers new-conversation abuse. No separate per-account cap in v1.
5. Privacy copy: the privacy notice text is updated in
   `docs/designs/screens/*/s10-legal-privacidad-reportes-y-eliminar-cuenta.md`;
   legal approval is required before enabling the flag in production.

## Acceptance criteria

- Two consecutive turns in the same conversation answer the second turn using
  the first, with no client-supplied history.
- A fresh conversation cannot read another conversation's history with a wrong
  or missing token, including across accounts.
- Images are not present in D1, logs or history payloads after an image turn.
- Blocked and off-topic turns create no rows.
- The stateless path remains unchanged when the flag is off or credentials are
  absent.
- Expired conversations and account deletions remove their messages.
- The full test suite, typecheck, Biome, dependency-cruiser and the static web
  build pass; staging validates two-turn context, history restore, expiry and
  the privacy notice.

## Implementation evidence (2026-12-06)

- D1 tables `support_conversations` and `support_messages` with the
  `0022_yummy_wallop.sql` migration, cascading deletes and the retention index.
- Domain use cases for token hashing, ownership, bounded context, follow-up
  detection, chat turns and history restore.
- `support.chat` accepts optional conversation credentials and returns the
  conversation; `support.history` restores text turns with ISO timestamps.
- `supportConversations` flag, default off, with
  `SUPPORT_CONVERSATIONS_ENABLED` as the environment fallback.
- Web and native restore text history through an injected credential store;
  expired credentials are cleared and the turn is retried stateless once.
- Scheduled cleanup deletes expired conversations; account deletion removes the
  account's conversations.
- Focused and full local checks passed; staging has the flag enabled and the
  conversation endpoints deployed. The complete staging validation checklist
  and legal approval for the production privacy copy remain pending.
- Independent verification on 2026-12-06 found no blockers across S1-S8 and
  confirmed S9 local checks; staging remains the open validation item.
  Advisories were corrected:
  `support.history` now honors the flag, history travels as a POST so the token
  never appears in a URL, the local Node D1 adapter supports `batch`, the UI
  waits for history before sending, a message-limit response starts a new
  conversation, and a failed first-turn write returns no credential.
