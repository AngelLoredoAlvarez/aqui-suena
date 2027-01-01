# SPEC: Support Chatbot

## Status

Scope defined on 2026-11-04. Partially implemented: `support.chat` ships the
read-only plan-catalog path (bilingual es/en, prompt-injection guard, optional
Vectorize RAG seeded by `POST /admin/seed-vectors`, optional AI Gateway) and the
media-grounded path from `docs/specs/SPEC-support-media-context.md`
(recommendation A: D1 + Workers AI + FTS5/cosine): bounded evidence pack,
evidence-only bilingual prompt, post-generation validation, the accepted
plan-priority highlighted block, a fail-closed global daily/monthly neuron
budget with deterministic fallbacks, owner on-demand image descriptions and
transient listener image queries. Directory and hours questions are also
grounded in D1: visible businesses and their weekly hours are read in bounded
queries, `openNow` is computed on the server with the business IANA timezone,
and the answer receives a capped open-business evidence block. Plan-catalog
questions receive the complete active plan catalog so every plan can be
explained, and product/service questions about a named business receive a
bounded business profile with its products, services, hours and contact data.
Product questions that do not name a business receive bounded product-search
evidence from the visible catalog, including category queries such as
"postres", and a product-specific query limits the highlighted paid block to
businesses with a structured catalog or product/work media match for the same
product or category; a free-text OCR/caption mention in a flyer is not enough.
Directory and hours questions that name a weekday return that day's schedule
instead of the current-open state.
The router and the web/mobile assistant UI are live for unauthenticated
listeners. Native tablets render the wide layout with the sidebar search and
business list plus the chat panel; phones keep the full-width screen under the
shared app header, with the search above the chat and no theme toggle in the
assistant header. The multimodal media-retrieval section
below is a historical design note and its 512-dimension and AI Search
assumptions are not current; the
listener image-query section is implemented (T10) and keeps its original design
intent. Authenticated requests already resolve the Supabase account identity for
conversation ownership and moderation; still pending before full authenticated
support: per-account neuron caps, the sanitization rules for account, payment
and invoice data, and the owner-facing assistant metrics report. Chat scope,
language, input/image moderation, conversation links and the report-content
queue are implemented per `docs/specs/SPEC-support-chat-guardrails.md` (T1–T8;
T8 functional, CSAM deferred). The session-aware conversation history is
implemented behind the `supportConversations` flag (default off in code,
enabled in staging) per
`docs/specs/SPEC-support-conversation-context.md`: D1-persisted conversations,
bounded role-message context, follow-up retrieval, history restore and
retention. Reply formatting (paragraphs, bullets and
Markdown removal) is specified in
`docs/specs/SPEC-support-reply-formatting.md` (implemented). Optional semantic
catalog retrieval is implemented: visible products and businesses are embedded
in D1 (`support_catalog_embeddings`, migration
`0024_support_catalog_embeddings.sql`) and can select structured product or
business candidates and filters for product and dining questions while lexical
retrieval remains the default and fallback. The low-confidence suggestion
backend contract, deterministic builder and shared chat surface are implemented
with Spanish and English strings; the UI renders suggestions below the latest
assistant message on web and native. The optional learned-variant lexicon is
implemented in D1 behind the `supportLearnedVariants` flag (migration
`0025_support_learned_variants.sql`) to aggregate unresolved-query and
accepted-correction feedback into bounded catalog-term variants; the code and
environment fallbacks default off, and staging enables the flag for validation
while production remains off pending threshold and privacy approval. This
document remains the source for the agreed scope and its architectural
constraints.

## Goal

A read-only, session-aware support assistant embedded in the product (web,
desktop, mobile). It answers questions about the platform using real data, never
mutates data, and never leaks data across users.

It is **not** an action-taking agent: creating, editing, or deleting businesses,
services, products, plans, or any other entity stays a manual action in the UI.

## In scope

### A. Plans and memberships (public)

- Plan info: names, audiences, descriptions, benefits, monthly/annual prices,
  currency.
- Differences between plans, which plan fits a given need.
- Subscription lifecycle: how to subscribe, cancel, change plan, grace period
  on failed renewal.
- General billing help: payment methods (card, cash (Conekta Efectivo), SPEI), receipts, failed
  payments, plan changes, downgrades and their affected fields.

### B. Business directory (public)

- Search and info about businesses: name, category, address (textual only),
  phone, email, timezone, delivery flag.
- Hours of operation.
- Services and products with descriptions and prices.
- Work entries, photos, flyers (public ones), including public media search
  through the D1 + FTS5/cosine media context path and temporary listener photo
  queries described below.

**City and municipality filters (implemented):** the chat can filter directory
and product answers by a city or municipality named in the question, matching
it against the textual address. No latitude/longitude storage, no geocoding,
and no distance calculation are part of the chat. "Nearest business to me"
is a separate UI/directory feature if pursued later.

### D. "My business" (authenticated owner, read-only)

- The owner's own business(es) with full detail (including non-public fields
  such as email, internal photos).
- The owner's own services, products, hours, photos, flyers, work entries.
- The owner's own invoices, receipts, and payments (history and status).

## Out of scope

- Any mutation: no creating/editing/deleting businesses, services, products,
  photos, hours, plans, subscriptions, or any entity.
- Other users' or other owners' data (businesses, accounts, invoices, payments).
- Storing listener-uploaded query images: they are processed transiently and
  never written to R2, D1, logs or the vector index.
- Identifying people, faces, license plates or private addresses from a listener
  photo; only public business/product information is returned.
- Internal/non-public data of businesses the user does not own.
- Credentials, tokens, secrets, API keys.
- Radio/stations playback troubleshooting and support (not covered by this
  chat; may be a separate spec later).
- Distance, nearest-business, geocoding and coordinates: city/municipality
  text filtering is supported, but chat does not calculate distance or infer
  location.
- Generic technical support for the app (bugs, "how do I use feature X") unless
  explicitly added later.
- Any topic unrelated to the platform: the chat declines politely and naturally.

## Access by user type

| User type           | Sees                                                            |
| ------------------- | --------------------------------------------------------------- |
| Anonymous           | A + B (public only)                                             |
| Authenticated owner | A + B (public) + D (only their own data)                        |
| Never               | Other owners' data, other users' invoices/payments, PII/secrets |

Authorization is enforced server-side by `accountId` / `businessId` derived from
the authenticated session, never from chat input.

## Global assistant switch

`supportAssistant` is a global boolean feature flag, default on. When explicitly
false, every `support.chat` call returns the disabled fallback without an AI,
plan or media read, and the shared UI hides the assistant entry point. The UI
reads the public `support.status` query, which returns `{ enabled }`. The flag
comes from Flagship (boolean key `supportAssistant`) with
`SUPPORT_ASSISTANT_ENABLED` as the fail-safe environment fallback: missing or
malformed values default on, so a flag-backend failure does not remove the
shipped assistant. `mediaContext` remains a nested media-only flag; with
`supportAssistant` on and `mediaContext` off, the assistant answers from plans
only.

### Plan catalog answers (implemented)

Plan-catalog questions are detected from terms such as "plan", "planes",
"membresía", "suscripción", "plans", "membership" and "subscription". For those
questions the assistant uses `PlanCatalogRetriever.retrieveAll()` and injects
the complete active plan catalog instead of the vector-search top-K subset.
Other plan questions keep the existing relevance retrieval.

The prompt includes each plan's name, audience, description, benefits and
monthly price, and instructs the model to explain every plan with its intended
audience, individual benefits and price. The model must not omit or invent
plans. This fixes count and list questions that previously saw only two of the
three active plans because `RETRIEVAL_TOP_K` was two.

### Business profile answers (implemented)

When a message names a visible business and asks what it sells, its products,
services, catalog, description, price or information, the assistant builds a
business-profile evidence entry. The same profile answers existence, contact and
location questions ("¿existe…?", "teléfono", "dirección", "ubicación",
"WhatsApp", "correo", "contacto", "¿dónde está/queda…?", "¿cómo llego…?", "¿a
qué se dedica…?", "¿de qué se trata…?", "quiero saber de…", "conoces…") and
their English equivalents. Business-name matching folds accents, case and
punctuation, requires the whole normalized name, tolerates conversational words
around a partial name, and selects the most specific matching visible business.

The profile includes the business id, name, category, address, phone, weekly
hours, current local time, timezone, `openNow`, `closesAt`, products and
services. Products carry name, description and price; services carry name,
description and base price. A trades service may intentionally omit the base
price when the job is quoted after diagnosis and materials: the evidence prints
`price: not set`, the description carries the quote wording, and validation
never treats the missing value as a price to invent. Evidence is bounded to 10
products and 10 services
per business, with total and omitted counts, and a product or service explicitly
named in the question is prioritized first. A business with no products or
services still produces a profile so the assistant can answer with its category,
address, phone and hours instead of claiming the business is unknown. The open-now
directory pack is skipped only when the profile actually matched a visible
business; a contact or location question that names no matchable business keeps
the directory pack, so listing questions still return open businesses with their
contact data.

The prompt instructs the model to answer with all available profile information,
include every listed product or service with description and price, and never
invent products, services, prices or hours. Weekly hours and `closesAt` are
presented in 12-hour format with AM/PM, and the prompt asks the model to write
times that way. Post-generation validation extends its allowed prices, phones,
business ids and times with the profile evidence. It normalizes 12-hour reply
times (`3:00 PM`, `3:00 p. m.`) to 24-hour values before comparing them, so both
12-hour and 24-hour model output remain accepted. Cited profile businesses and
their shared targets produce deterministic links through the business link
target policy; the model never supplies URLs. The public `support.chat`
contract and feature flags are unchanged.

### Product search answers (implemented)

Product questions that do not name a business (for example, "dame la lista de
negocios que vendan tacos" or "¿dónde hay pastel de chocolate?") are detected
from sell/search wording, search/request verbs and their conjugations (`busca`,
`buscá`, `busco`, `buscas`, `buscamos`, `buscan`, `busquen`, `encuentra`,
`necesito`, `necesita`, `requiere`, `solicita`), desire or recommendation
wording ("quiero", "quisiera", "se me antoja", "me gustaría", "recomiéndame",
"prefiero") and product terms. Account and billing wording (invoice, receipt,
payment, refund, account, cancellation) never counts as a product request, so
those questions keep their billing answer path. A `ProductCatalogSearch` port reads
visible products from D1 with a join to `businesses`, excludes hidden
businesses, requires every specific product term in the product name or
description, and returns a bounded deterministic list. Product terms fold
accents and case, remove stopwords, dining wording (`desayunar`, `desayuno`,
`almorzar`, `almuerzo`, `comer`, `cenar`, `cena`, `vamos`) and generic category
words, and normalize simple plurals. A query also requires at least one of its
terms or joined multiword forms (or a category alternative) to match a phrase
head before complement markers such as `de`, `del`, `con` or `sin`: "manzanas"
matches "Manzanas" but not "Pay de manzana", while "pay de manzana" matches the
pie through its head "pay" and still requires the complement term "manzana".
Product names and descriptions are tokenized as separate phrases on newlines,
so description-only matches remain valid and a complement in one field does not
hide another field's head. Compound product requests split on connectors
(`con`, `y`, `e`, `and`, `with`) and punctuation into segments: a compound
query requires each segment to match at least one product, and a single
business must cover every segment, so "comida corrida con agua fresca" matches a
business that sells both "Comida corrida" and "Agua fresca del día" while
"torta de milanesa" still requires both terms in one product. A generic
category word is dropped when it stands alone ("¿Dónde hay comida?") but kept
as a term and label word when it is adjacent to a specific term inside a
product phrase such as "comida corrida".

Matching terms and visible labels are separate: `productQuery` keeps canonical
stems in `terms` for matching, retains folded content tokens in `displayTerms`,
and stores a visible `displayPhrase` per segment that preserves connector words
between content tokens (`de`, `del`, `al`, articles) without turning them into
matching terms. "Que negocios venden agua de horchata" therefore matches with
`agua` and `horchata` while rendering "agua de horchata", and "quiero una torta
de milanesa" renders "torta de milanesa". Product and directory replies render
a reply-only plural label: in Spanish only tokens before the first complement
marker (`de`, `del`, `con`, `sin`, …) are pluralized unless one is already
plural or has no vowels or digits, so "Necesito un aire acondicionado" renders
"Estos negocios venden aires acondicionados…", "agua de horchata" renders
"aguas de horchata" and "hoy quiero cenar hot cakes" keeps "Estos negocios
venden hot cakes…" unchanged. Compound reply labels pluralize each segment and
join them with the locale conjunction ("comidas corridas y aguas frescas");
English replies keep the surface phrase. Query and suggestion labels continue
to render the display phrase, so an English reply to a `hotcakes` query renders
the complete word instead of a truncated canonical stem, and queries
constructed without display data keep the previous label fallback.

Product categories are modeled separately from specific terms. "Postre" and
"postres" map to a dessert category that matches any of pastel, tarta, flan,
chocoflan, carlota, pay, galleta, concha, helado or repostería. A
category requires at least one alternative; specific terms such as "tacos de
bistek" keep requiring every term. The catalog search and the highlighted
filter share this matcher, so a dessert question highlights a bakery and not a
taco stand. Category groups and their keywords, alternatives and es/en labels
live in data (`support_product_groups` and `support_product_group_terms`, seeded
by migration `0023_support_vocabulary_index.sql`), so adding a group is a data
change rather than a code change.

The support vocabulary is derived automatically from visible catalog data:
product names and descriptions, service names and descriptions, business names
and category/taxonomy fields. `support_vocabulary_terms` is a D1-backed
normalized candidate index storing each business's folded terms with phonetic,
prefix and tail keys; query-term correction uses a bounded per-token candidate
lookup (capped at 200) instead of scanning every vocabulary term, and falls back
to live catalog derivation when the index is empty or unavailable. Index rows
sync on product, service and business create/update/hide/delete writes through
the composed D1 repositories, the demo seed, and the token-guarded
`POST /admin/backfill-support-vocabulary` endpoint. The backfill processes a
bounded batch per invocation (default 25 businesses, max 50) and accepts `limit`
and `cursor` query parameters, returning `nextCursor` until the catalog is done,
so it stays below the Worker/D1 per-invocation request limit; each business sync
writes its terms with multi-row inserts inside one D1 batch instead of one request
per term. Hidden and deleted businesses are excluded from both the index and the
live fallback, and a newly registered visible business with a product such as
"Sushi" becomes searchable and typo-correctable on the next query without
dictionary edits.

Deterministic typo tolerance is implemented in
`packages/api/src/domain/support/answer/support-typo-tolerance.ts`. A bounded
vocabulary is built from visible product names, product-category keywords,
business names and the shared directory-classification lexicon (keywords and
es/en labels). The matcher combines bounded Damerau-Levenshtein edit distance
(including adjacent transpositions and conservative two-edit reorderings for
longer tokens), Spanish s/z, b/v and c/k/qu plus English ph/f and ck/k phonetic
folding, a shared-prefix guard, a trigram similarity floor and
length-dependent limits. Tokens shorter than four characters never fuzzy-match,
and four-character tokens match only equal-length four-character terms under a
stricter phonetic/prefix/edit guard, so "tako" matches "taco", "kafe" matches
"cafe", and short unrelated tokens such as "sala"/"salsa", "torta"/"tosta",
"ola"/"hola" and "pizza"/"piza" stay unmatched. `termVariants` applies
language-aware Spanish and English plural rules, so English forms such as
"cakes" and "hotcakes" keep their stems ("cake", "hotcake") instead of truncated
`cak`/`hotcak` forms. The visible-product search and the shared
`matchesProductQuery` matcher use it, so "hamburguezas" matches "Hamburguesa",
"hotkeks" matches "Hot cakes"/"hotcakes", and "postrez" selects the dessert
category. `matchesProductQuery` also compares the joined query form against
catalog tokens and n-grams, so joined and split product names match in both
directions ("hot cakes" matches "hotcakes" and vice versa). Exact, accent-folded,
singular/plural and joined-name matching otherwise keep their previous
behavior. Locale stopword, intent-pattern and chat-variant data lives in the
versioned `support-language-resources.ts` module. Business-name matching also
removes apostrophes inside a name, so "monchi's food" matches "Monchis Food".

A conditional model rewrite covers the remaining deterministic misses. It runs
at most once when the product search returns zero matches, or when a message
with product-like terms has no product/directory intent, no business-profile
match and no media evidence. It requires an available rewrite model and catalog
vocabulary; otherwise, or when the AI budget is exhausted, the assistant keeps
the original query. The budgeted Workers AI prompt asks for a
spelling-normalized query in the configured locale, forbids invented
businesses, products, prices, hours, promotions and plans, and requires strict
JSON `{"correctedQuery","productTerms","day","businessName","recommendation"}`.
A response is accepted only when it is bounded, every product term is a known
vocabulary term grounded in the original message tokens (including plural or
spelling variants and joined/split spans), a business name is a known visible
business already referenced by the message, the day matches the original day,
and every added token is a spelling correction of an original token. The
corrected product query is derived from the validated corrected query through
the normal product-query normalization, segmentation and label extraction,
keeping only tokens covered by the grounded product terms; raw hint terms are
never pushed into matching terms or labels. Prices, times, links, profanity,
digits absent from the original message and new facts reject the response.
Malformed, unsafe, ambiguous or invalid output falls back to the original
query. Moderation and scope run on the original message only; the rewrite is
never stored or shown as the user's message, and the corrected query only
re-runs the deterministic intent, product and directory pipeline once.

Price-qualified product queries are implemented deterministically. Price
adjectives (`barato`, `barata`, `baratos`, `baratas`, `económico`, `económica`,
`económicos`, `económicas`, `cheap`, `cheaper`, `cheapest`, `affordable`) are
treated as qualifiers, not product terms, and a missing leading letter is
tolerated when the shorter token is a suffix of the longer token and differs by
one character. Leading-letter variants are deduplicated, so the reported
"quiero cenar amburguesas, ¿cuáles son las hamburguesas más baratas?" resolves
to the `hamburguesa` product filter. When a query explicitly asks for cheap or
affordable options, product and directory replies order paid businesses first,
cheapest within the paid group, then non-paying businesses, cheapest within the
non-paying group; plan priority is the tie-breaker. The reply does not claim a
global price order. Each price-ranked entry shows the cheapest matching product
name and its price (`Producto: … | Precio: $… MXN`). Price queries request a
bounded 100-product catalog search so the cheapest product per business is
considered; non-price queries keep the default 20 and never render product or
price lines. Prices come only from matched product evidence.

The resulting evidence groups matching products by business with business name,
category, address, phone, product name, description, price and totals. Product
answers are deterministic: `renderProductReply` builds a short intro that names
the product plus one business-list item per business with address, phone and
hours. Product names and prices are not repeated in the card. Hours come from a
bounded directory read filtered by the product business ids in listing mode, so
they are not filtered by current open state. Product links are business links
only; the UI renders the business-list items as cards with the business details.
A product search failure or zero matches returns the deterministic no-results
sentence. The same product query still limits the plan-priority highlighted
block to paid businesses that sell the queried product or category through a
structured catalog entry or product/work media label; mentions found only in
raw OCR, caption or document text are excluded.

### Low-confidence suggestions (implemented)

Low-confidence outcomes return an optional bounded `suggestions` list in the
`support.chat` response (`SupportAnswer` and the shared Valibot contract). Each
suggestion is `{ kind, label, query }`, where `kind` is `corrected_query`,
`product` or `category`, `label` is the localized visible chip text and `query`
is the user message submitted when selected. The builder caps the list at four
deduplicated suggestions, labels at 80 characters and queries at 120
characters.

`buildSupportSuggestions` in
`packages/api/src/domain/support/answer/support-suggestions.ts` is pure and
deterministic, with no AI calls and no AI budget usage. It derives suggestions
from the visible support vocabulary used by typo tolerance, the data-driven
product category groups and optional matched candidates passed by the caller
(for example products from a matched visible business profile). Spanish and
English copy lives in `SUPPORT_SUGGESTION_STRINGS` (`¿Quisiste decir "…"?` /
`Did you mean "…"?`, `Buscar …` / `Search …`), and category suggestions use the
localized labels from the product group data. The builder reuses the existing
product query parser, vocabulary correction, fuzzy matcher, term variants and
locale resources instead of introducing a parallel matcher. Suggestions are
corrections of existing query tokens (including directory-classification
terms from the shared lexicon), known query terms from a missed multi-word
product query, nearest vocabulary terms under the existing conservative fuzzy
rules, category labels, or visible matched candidates; it never generates
businesses, products, prices or other facts.

Suggestions attach to product-search and directory product-filter misses
(including their deterministic no-results replies) and to AI answer validation
fallbacks, including profile product candidates. Successful product, directory
and model answers, blocked or off-topic turns, AI errors, exhausted budget and
no-open/no-directory paths do not include suggestions. Hidden and deleted
businesses stay excluded because suggestions consume the existing visible
vocabulary and profile sources; they never issue a direct catalog query. A
vocabulary load failure omits suggestions and preserves the low-confidence
reply. Suggestions are additive and optional in the contract, are not stored as
facts, and are not persisted in conversation history.

Each message in the shared chat surface renders a small muted localized date and
time label below its bubble on web, tablet and native (`es-MX`/`en-US`, medium
date and short time). User turns are stamped when sent, assistant turns when
the reply arrives, the initial greeting when the chat mounts, and restored
history uses the server-provided `createdAt` timestamp. While stored history is
restoring the shared conversation renders message skeletons, and a pending reply
renders the localized thinking message (`Pensando…`/`Thinking…`) with the
sparkles icon and the same label as its accessible name; the assistant route
uses full chat panel/screen and sidebar skeletons before the web shell resolves.

The shared chat surface renders up to four suggestions below the latest
assistant message bubble, aligned to its left edge, as wrapping pill chips that
reuse the existing composer chip language (rounded pill, `surface2` fill,
border, 12 px semibold text, minimum 30 px height, 8 px gap). Suggestions are
shown only for the latest assistant message and disappear once the next user
turn starts; tapping a chip sends its `query` directly through the normal chat
send flow, chips are disabled while a turn is pending, and long labels wrap
within the chat width. The accessible group label is localized as
`Sugerencias` / `Suggestions` in the shared i18n dictionary. The shared
components live in `packages/ui/src/support-chat/components/` and are rendered
by `SupportChatConversation` on web, tablet and native; restored history does
not show suggestions because they are not persisted. UI unit tests cover the
hook mapping, rendered labels, selection, latest-message visibility and pending
state, and web e2e coverage exercises the flow at mobile and desktop viewports.

### Learned-variant lexicon (implemented, flag-gated)

The optional feedback loop lives in
`packages/api/src/domain/support/lexicon/` and uses D1 only with no AI calls or
AI budget usage. `SupportChat` records low-confidence suggestion turns as
`unresolved` feedback and detects an accepted correction when the next turn of
the same conversation sends a previously offered suggestion `query`. The
derivation compares normalized source and suggestion tokens and keeps bounded
single-token pairs whose canonical term is currently in the visible catalog
vocabulary; variants already known as catalog terms, stopwords/generic terms
and pairs outside the visible vocabulary are ignored. Each observation stores
only normalized, bounded term pairs (`support_feedback_events`), never the raw
message, account id or IP address. Pending suggestion offers live in
`support_suggestion_offers`, are scoped to a conversation row with cascade
delete, and are cleared on the next user turn.

The scheduled `support-feedback-maintenance` job (15-minute cron) aggregates
unexpired events per `(variant, canonical)` pair and promotes a mapping only
when it reaches the provisional policy thresholds: minimum frequency `3`,
minimum acceptance confidence `0.6` (accepted corrections divided by unresolved
observations), no ambiguous tie for the same variant, and a canonical term still
present in the visible vocabulary. Qualified entries are stored in
`support_learned_variants` with frequency, accepted count, confidence and
timestamps; the lexicon is capped at `500` entries and trims the oldest rows.
Feedback events and pending offers expire after `24` hours, matching the
conversation retention window, and learned variants expire after `30` days
without a refresh; every maintenance run purges expired rows. On read, learned
variants are merged into the support vocabulary used by typo tolerance and
`D1ProductCatalogSearch` only when the canonical term is still visible (indexed
with `businesses.hidden_at IS NULL` or derived from the live visible catalog),
so hidden or deleted businesses are excluded at both write and read time.

The feature is controlled by the `supportLearnedVariants` Flagship flag with
`SUPPORT_LEARNED_VARIANTS_ENABLED` as the fail-closed environment fallback; both
default to `false`. The staging Flagship app enables the flag (`on`, no
targeting rules) for validation, while production remains off until thresholds
and the privacy notice review are approved. With the flag off, no feedback is
recorded, no lexicon is loaded during query correction and no variants are
learned, while expired-row cleanup still runs. Server-persisted conversations
are required to correlate a suggestion offer with the next turn; stateless
low-confidence turns still contribute unresolved events without an
accepted-correction correlation.

### Semantic catalog retrieval (implemented)

`packages/api/src/domain/support/catalog/` defines the optional semantic catalog
retrieval path. `SupportCatalogEntryDocuments` embeds visible businesses (name,
category and classification alternatives, service names and descriptions) and
each visible product (business name, category, product name and description)
using the shared 768-dimension `embeddinggemma-2` embedding port and the existing
budgeted embedding adapter. `support_catalog_embeddings` in D1 stores one
768-value vector per `business` and `product` entry with its document,
embedding model and content hash; hidden businesses cascade and deleted products
are excluded by the candidate query join.

> **Pending (2026-12-24):** the demo catalog product and service descriptions
> were expanded in staging. The stored `business` and `product` vectors
> Short-lived in-isolate caches keep one answer from repeating the same reads: the
> visible directory reader (`DIRECTORY_VISIBLE_CACHE_TTL_MS`, 30 s), the product
> vocabulary source (`VOCABULARY_CACHE_TTL_MS`, 30 s) and a query-embedding memo
> (`EMBEDDING_CACHE_TTL_MS`, 60 s) shared between the scope gate and media query
> retrieval; rejected loads are never cached and the budgeted wrappers only run on
> a cache miss. In-flight loads are shared between concurrent callers. The caches
> are per isolate and expire on their own, so owner writes stay visible within the
> window.

> in `support_catalog_embeddings` still correspond to the previous descriptions;
> refreshing them is deferred until the Workers AI daily neuron allocation
> renews.

`RetrieveSupportCatalog` uses a bounded candidate pool (default cap 200, ordered
deterministically) filtered by the active embedding model and optional entry
kind. It scores each candidate as `0.6 * max(0, cosine) + 0.4 * keyword
coverage` where coverage is the fraction of capped query terms present in the
stored document, drops scores below 0.3, caps results at 5 and breaks ties by
kind and target id. `support.chat` only uses matches as candidate or business-id
filters: product matches are resolved with `listVisibleByIds` from structured
D1 product rows and directory matches are filtered by business id, so names,
prices, hours and addresses still come from D1 and the deterministic renderers.
The path only runs when the lexical product or directory search has no match
(including dining questions without a product query); hidden businesses never
appear in retrieval or structured reads. Directory product misses require a
resolved classification or a real known product query: unresolved or unknown
directory product tokens (including conflicting classification typos) skip the
semantic product fallback and stay low-confidence/empty instead of surfacing
unrelated products, and the guard fails closed when catalog vocabulary is
unavailable except for existing dining phrasing. Product-intent retrieval keeps
its existing behavior.

Semantic catalog retrieval is optional and degrades safely: it is composed only
when the AI binding and budget are configured, query embedding failures degrade
to keyword-only scoring, candidate read failures return no matches, product
lookup failures are logged and the lexical path answers, and an exhausted AI
budget never crashes the chat. Content or embedding-model changes invalidate
stored vectors through the synced product, service and business repositories and
the embedding-model filter in retrieval. `POST /admin/backfill-support-catalog`
(token-guarded) re-embeds missing, changed or old-model entries in bounded
cursor-paginated batches of visible businesses (default 10, max 25), saves
partial progress on budget exhaustion and removes stale entries.

### Directory and open-now answers (implemented)

`support.chat` detects directory and hours intent from the user message. The
assistant then reads every visible business with its weekly hours through a
dedicated `BusinessDirectoryReader` port. The D1 adapter uses two bounded
queries (visible businesses, then hours for those ids) so the answer path never
issues one query per business; hidden businesses are excluded by the business
repository.

Open-now intent also includes Spanish dining wording (`desayunar`,
`desayuno`, `almorzar`, `almuerzo`, `comer`, `cenar`, `cena`). A phrase such as
"quiero cenar tacos" therefore selects the open-now directory path: the dining
words are removed from the product query, the visible-product search filters to
businesses that sell tacos, and the renderer lists only those open now.

Generic directory questions without a concrete subject (no product, category or
classification, and no named-business profile) return a deterministic
clarification question instead of listing every business. This applies to
open-now, day-specific, delivery, dining and search-verb phrasing, for example
"Busca negocios abiertos ahora", "¿qué negocios están abiertos ahora?", "¿qué
negocios abren los domingos?", "Busca negocios a domicilio" and "algo para
cenar": the reply is "¿Negocios de qué tipo? Dime qué buscas: comida,
plomería, ferretería o algo a domicilio." (English equivalent for `en`), with
`fallback: false`, no links, and before product-catalog, directory, semantic
catalog, media or model retrieval, which also avoids spending AI/embedding
neurons on underspecified questions. Generic listing wording such as "lista de
negocios", "directorio de negocios", "¿qué negocios existen?" or "¿qué negocios
hay?" follows the same clarification rule; listings with a concrete product or
classification filter (for example "dame la lista de negocios que vendan tacos"
or "dame la lista de plomeros") still return the filtered directory, and
concrete product, category, classification and profile questions keep their
existing filters.

When the previous assistant turn is the directory clarification and persisted
conversation history is available, a short clarification answer is combined
with the previous user turn instead of being treated as a standalone query.
Answers such as `de comida`, `comida`, `plomería`, `ferretería`,
`a domicilio`, `de comida a domicilio` or `de tacos` resolve through the
deterministic directory path: category answers map to category-level
classifications (`negocios de comida`, `negocios de ferretería`) and existing
classification/product filters, while delivery-only answers keep the delivery
filter without asking the clarification again. The resulting directory reply
lists open businesses with paid plans first and renders every entry, paid or
non-paying, as a `‣` business card with its redirect link instead of model
prose.

Assistant category chips use natural localized questions (`¿Qué negocios de
comida hay?`, `¿Qué negocios de ferretería hay?`, `¿Qué negocios de autopartes
hay?`, `¿Qué negocios de cómputo hay?`, `¿Qué dentistas hay?`, `¿Qué negocios
de belleza hay?`, `¿Qué negocios de salud hay?`, `¿Qué oficios y servicios
hay?`, `¿Qué servicios profesionales hay?`; English `What … are there?`
equivalents; plus `¿Qué negocios están abiertos ahora?` and `¿Qué negocios
ofrecen servicio a domicilio?`). The `Todos` chip is removed. The phrasing
matches the same category-level classifications and directory-listing filter,
but category overview questions return a single deterministic guide paragraph
instead of a business list or cards. The paragraph queries the visible product
and service names registered for the category (hidden businesses excluded),
formats up to three real examples with `y más` / `and more` when more exist, and
keeps the localized category invitation; for example, when hamburgers, tacos and
desserts are actually registered, food answers `Actualmente hay registrados
negocios que venden hamburguesas, tacos, postres y más. Si me dices qué se te
antoja, puedo darte información más específica.` Categories without registered
offering names fall back to a generic category sentence without inventing
examples (for example `Actualmente hay negocios de comida registrados. Si me
dices qué se te antoja, puedo darte información más específica.`), with no
links, and the existing no-business fallback when the category has no visible
entries. Specific list requests such as `dame la lista de negocios de comida`
keep the deterministic directory renderer with paid businesses first and every
entry rendered as a `‣` card with its redirect link.
Directory classification terms are generic product terms, so they do not leak
into product search filters (for example `Busca comida corrida` remains a
product query). Generic directory requests such as `Busca negocios` / `Find
businesses` follow the clarification rule, while open-now and delivery
questions keep their existing behavior.

Delivery wording (`a domicilio`, `delivery`, English `deliver` forms) marks a
delivery filter on the directory intent. `BuildDirectoryEvidence` keeps only
businesses with `delivery = true` and echoes the filter in the evidence, and the
filter combines with product, requested-day and open-now constraints. The
deterministic directory intro names open-now and delivery when those filters are
active, including product-filtered open-now answers (`Estos negocios venden
tacos, están abiertos ahora…` / `These businesses sell tacos, are open now…`),
while full directory listings and day-specific answers do not claim current open
state. Mexican Spanish filter variants such as `ahorita`/`orita` and delivery
verbs (`mandan`, `envían`, `entrega`, `delivery`) are stopwords so a combined
question like "que tacos estan abiertos ahorita y mandan a domicilio" keeps the
`taco` product query while applying the open-now and delivery filters.
Search/request verb conjugations (`busca`, `buscá`, `busco`, `busquen`,
`encuentra`, `necesita`, `quiere`, `requiere`, `solicita`) and common framing
verbs (`hagan`, `hacer`, `etc.`) are also stopwords, so malformed delivery
questions such as "Busca negocios a domicilio" or "Busca negocios que hagan
envíos a domicilio" never treat `busca` as a product; because those questions
are generic delivery directory requests without a concrete subject, they return
the clarification question above. "Busca negocios que vendan hamburguesas a
domicilio" still keeps the `hamburguesa` product filter with delivery, and
"Busca una bicicleta" still detects the product intent and searches for
`bicicleta`.

City and municipality filtering extracts a location phrase such as
`en rioverde`, `de rioverde`, `de rio verde`, `en el municipio de rioverde`,
`en la ciudad de rioverde`, `en ciudad fernandez` or the `cd` abbreviation,
removes it from the product and date parsing text, and matches the normalized
location against the comma-separated address segments (excluding the street).
Known-location aliases recognize `rioverde` and `rio verde` (canonicalized to
`rioverde`) even after `de` or before directory intent is known, so terse
questions such as "dame la lista de plomeros de rio verde" keep the location
filter. The same match filters directory entries, product-catalog results and
media evidence; the evidence echoes `location` and the original matched address
label, and the deterministic intro includes it (`en Rioverde` / `in Rioverde`).
Address matching folds accents and case, treats `cd` as `ciudad` and compares
the squashed form so `rio verde` matches `Rioverde`.

Directory classification queries map trade, professional and health nouns
(`plomeros`/`plomería`/`plumbers`, `electricistas`, `carpinteros`, `abogados`,
dentistas and similar taxonomy terms) to a business category and subcategory.
The classification activates directory intent, routes listing-style questions
(for example "dame la lista de plomeros de rioverde") to a full directory listing
instead of the product-search and semantic fallbacks, and filters
`BuildDirectoryEvidence` by the matched category/subcategory before evidence
limits. Classification filters combine with location, delivery and open-now
filters: listing mode includes closed businesses, while open-now wording keeps
the current-open filter. The deterministic intro names the classification with
locale labels (`Directorio de plomeros en Rioverde:` / `Directory of plumbers:`;
open-now uses `Estos plomeros están abiertos ahora:`). When a classification
resolves, its trade, profession and service keywords are removed from the
directory product query instead of being rendered as products, so "negocios de
plomería que abren mañana" keeps the plumber classification without turning
`plomería` into `venden plomerías`. Product-capable classification keywords
(for example `aire acondicionado` for HVAC) remain product terms, so "Necesito
un aire acondicionado" still filters and renders `aires acondicionados`.

Directory-classification resolution tolerates conservative typos in Spanish and
English (`ploremos`, `plomerps`, `plomros`, `electricidtas`, `carpineteros`,
`plumberz`, `carpentres`, and similar forms) using the same phonetic folding,
bounded Damerau-Levenshtein edit distance and shared lexicon as the support
vocabulary. A correction is accepted only when the token matches a unique
classification definition under the prefix/length guard, a single-edit or
same-letter reordering rule, and the replacement resolves to an exact keyword
(no category is inferred for unrelated product words such as `pintura` or
`pinturas`). Conflicting or unresolved classification typos are never guessed:
they leave the classification null, skip product-intent routing and semantic
product retrieval, and stay low-confidence/empty while surfacing deterministic
corrected-query suggestions when the visible vocabulary is available. Before
`resolveSupportIntent`, the corrected classification text replaces the typo so
the resolved category becomes `directoryClassification` rather than a product
query, preserving open-now, delivery and location filtering. For example
"dame la lista de ploremos que esten abiertos en rioverde" resolves to
trades/plumber, keeps the open-now filter and Rioverde location, and lists only
matching plumbing businesses.

Directory answers are rendered deterministically from the directory evidence.
The model is not called for open-now, listing or day-specific directory intent,
and the directory pack is not part of the model prompt. `renderDirectoryReply`
(`packages/api/src/domain/support/answer/support-directory-reply.ts`) returns
plain text with one business item per line, using labeled fields:
`‣ Name | Dirección: … | Teléfono: … | Horarios: …`. The category is not
rendered because the directory intent already scopes the answer to the requested
business/product. Missing addresses and phones are omitted. All directory reply
times use a 12-hour clock with AM/PM. Weekly schedules group consecutive days
that share the same ranges, list open days first, and mark the remaining days as
closed at the end (`Horarios: lun–vie 9:00 AM–3:00 PM; sáb 10:00 AM–2:00 PM;
cerrado dom`); multiple ranges on the same day use the conjunction for two
ranges and commas plus the final conjunction for three or more
(`9:00 AM–11:00 AM, 1:00 PM–3:00 PM y 5:00 PM–7:00 PM`; English uses the Oxford
comma); a day-specific answer puts the weekday once in the intro and
shows only that day's ranges per business (`Horarios: 9:00 AM–3:00 PM`); an
open-now answer uses `closesAt` (`Horarios: Abre hasta las 3:00 PM`) instead of
calculating time. A business with no hours at all in a full listing renders
`Horarios: no disponible`. The open-now intro is "Estos negocios están abiertos
ahora:" (and "Estos negocios venden …, están abiertos ahora …:" when a product
filter is active), the day intro is "Horarios del martes:", and the listing
intro is "Directorio de negocios:". Directory entries use the internal `‣ ` business
marker; `formatSupportReply` preserves it and the chat parser renders a
business-list block with the name and detail lines separated by 20px between
businesses, while the visible bullet stays `•`.

Directory listings are a third directory mode. Listing wording ("qué negocios
hay/existen", "lista o directorio de negocios", "todos los negocios", "cuáles son
los negocios", English "which businesses are there", "list of businesses") selects
every visible business, including closed and schedule-unknown ones, ordered by the
category taxonomy and then by name, bounded to 10 entries plus the total count.
Each listing bullet carries the business category, address, phone and weekly
hours. An empty directory returns "No encontré negocios en el directorio."
The intent deliberately excludes sell/search phrasing such as "qué negocios
venden tacos", which keeps the product-search path, and singular existence
phrasing such as "hay un negocio que se llama…", which keeps the business-profile
path.

A pure `openingStateAt` policy receives the injected server clock and the
business IANA timezone. It returns `open`, `closed`, or `unknown`:
`openMinute <= local minute < closeMinute` is open; an overnight range
(`closeMinute < openMinute`) stays open across midnight and closes on the next
day; a weekday without an hours row is closed; `openMinute === closeMinute` is
closed; no hours or an invalid/empty timezone is unknown. Unknown and closed
businesses are excluded from open-now evidence. `openMinute === closeMinute` is
not treated as 24 hours because no explicit all-day case exists.

Directory evidence is separate from media evidence. Each entry carries business
id, name, category, address, phone, weekly hours, current local time, timezone,
`openNow`, and `closesAt`. The renderer receives at most 10 open businesses,
ordered by the category taxonomy and then by name, plus the total open count and
discloses omitted entries ("Hay 3 negocios abiertos más."). When no visible
business is open, the deterministic fallback is "No encontré negocios abiertos
ahora." (or the English equivalent) and it never redirects to human support.
When an open-now directory question also names a product and no matching open
business remains, the fallback states "No encontré negocios abiertos ahora que
vendan …." (or `I couldn't find any businesses open right now selling ….`) so it
does not claim the product is unavailable from every business.
Because directory replies are generated from evidence, they need no
post-generation validation; the model never supplies URLs or identifiers. Every
rendered business produces one deterministic resolved link according to its
catalog availability.

Recommendation link targets are resolved per business from a bounded
`SupportBusinessLinkTargetSource` lookup (`D1SupportBusinessLinkTargets`) that
checks product and service existence and reads the business flyer id (flyers
are unique per business). A business with at least one visible product or
service receives a `business` link to its directory detail
(`/business?id=…` / `/business/<id>`); a business with no catalog but a flyer
receives a `flyer` link carrying `flyerId` (`/business?id=…&flyer=…` on web,
`/business/<id>?flyer=…` on mobile) that opens the flyer lightbox; a business
with neither falls back to `business`. Links deduplicate by business across
cited media, directory, profile, product and highlighted candidates, so one
business never renders both `Negocio` and `Flyer` cards and a catalog business
cited through a flyer or product still opens its directory. A lookup failure
keeps the previous per-entry link behavior without failing the answer.

Day-specific questions are also supported. The intent layer extracts a weekday
(Spanish or English, including plurals), a relative day (`hoy`, `mañana`,
`pasado mañana`, `today`, `tomorrow`) or a calendar date. Calendar dates accept
"24 de diciembre", "diciembre 24", month abbreviations, an optional explicit year
("24 de diciembre de 2026") and numeric day/month ("el 24/12", "el 24-12",
normalized "el 24 12"). A date without an explicit year resolves to its next
occurrence relative to the injected clock in `America/Mexico_City`;
impossible dates such as "31 de febrero" are ignored. The builder keeps only
businesses with hours that day and exposes that day's ranges. Relative days
resolve in `America/Mexico_City`; "en la mañana", "de la mañana", "por la mañana"
and "esta mañana" refer to today, not tomorrow. When the question also names a
product ("¿qué tacos abren los domingos?"), the visible-product search filters
the candidate business ids before the day filter. If the product search succeeds
with zero matches, the assistant falls back to every business with hours that
day, marks the evidence as a product-filter miss, and the renderer says no
product matched ("No encontré negocios que vendan \"taco\".") and lists the day
alternatives without claiming they sell it. A product search failure also falls
back to all day businesses, without the miss sentence. Product matches that
exist but have no hours that day keep the product-specific fallback. A day with
no matching hours returns "No encontré negocios con horario ese día." rather
than the current-open fallback.

A day-specific question may also specify an after-time filter (`después de las
10 am`, `después de las 10:30 am`, `de la mañana`/`de la tarde`/`de la noche`,
24-hour `después de las 22:00`, or English `after 10 am`). The phrase is removed
from the product query (`tacos despues de las am` no longer becomes a product),
the requested-day evidence keeps only schedules whose intervals reach past that
minute (overnight ranges reach the end of the day), and the evidence echoes the
minute. Day replies and no-results fallbacks include the local 12-hour time
(`Estos negocios venden tacos y tienen horario el viernes después de las 10:00
AM:`, `Horarios del viernes después de las 10:00 AM:` and `No encontré negocios
que vendan tacos con horario el viernes después de las 10:00 AM.`); English
uses `after 10:00 AM`. Relative-day resolution removes the clock phrase first,
so `mañana ... de la mañana` still resolves to tomorrow rather than today.

Common chat typos are normalized before scope, intent and retrieval: `q`, `k`
and `ke` become `que`; `bende`/`benden`/`bendes`/`bendo` become the `vende`
forms; `xq`, `pa` and `toy` expand to `porque`, `para` and `estoy`. Price
adjectives are treated as qualifiers, not product terms, and a missing leading
letter is tolerated for product tokens, so "amburguesas … baratas" resolves to
"hamburguesa". Moderation still runs on the original message. Business-name
matching folds accents, case
and punctuation, ignores stopwords and intent words, and compares tokens with a
bounded edit distance (plus Spanish s/z and b/v phonetic equivalence), requiring
a minimum score and preferring the base name over a longer branch. This lets
"q bende El zason de Ale" resolve to "El Sazón de Ale" without inventing a
business.

Directory answers do not require `media_insights`; an empty media index no
longer turns an open-now question into a no-evidence apology. Distance,
nearest-business and geocoding remain out of scope while city/municipality
address filtering is supported. Business-name invention in
free-form prose is still prompt-enforced rather than post-validated, the same
known limit as the media path.

## Data access mechanism

Two mechanisms, chosen by data type:

1. **Semantic search (Cloudflare Vectorize)** — for public, free-text-searchable
   content: plans (A) and the business directory (B: name, category,
   description, services, products). Embedded and seeded; re-indexed when the
   underlying data changes.
2. **Direct DB read (real time, filtered by owner)** — for private/structured
   owner data (D: own business detail, services, products, hours, photos,
   invoices, receipts, payments). Read on demand by `accountId`/`businessId`;
   never embedded or indexed.

Private data never enters the vector index. It is injected into the prompt only
when the authenticated owner requests it, and only their own.

### Multimodal media retrieval (implemented, free tier; superseded by SPEC-support-media-context.md)

Owners upload photos and flyers; the assistant should be able to find relevant
public media ("fotos de tacos", "el flyer de la promo") and, for the owner,
mention their own unpublished images. The design below is chosen to stay inside
the Cloudflare free tier and to keep private media out of the shared index.

#### Decision

- **Index public listing media only.** An image enters the media index when it is
  attached to a visible listing. Owner-private, hidden or unpublished media is
  read from D1 at answer time and never embedded; logos, covers and spot audio are not
  indexed.
- **Use `@cf/google/embeddinggemma-2` multimodal embeddings in a dedicated
  `media-catalog` Vectorize index at 512 dimensions.** It maps text and images
  into one space, so a text query retrieves image vectors directly; the image
  bytes stay in R2 and Vectorize stores only vectors + metadata. Do not mix it
  with the existing plan index, which uses `@cf/baai/bge-m3` at 1024 dimensions.
- **No bulk vision captioning.** Captioning every photo with a vision model is
  the most expensive free-tier path and loses detail. Photos are embedded from a
  downscaled image derivative; flyers additionally get an OCR pass because their
  text ("2x1", menu items, phone) is the searchable content.
- **OCR only for flyers, lazily.** Run `@cf/moondream/moondream3.1-9B-A2B`
  caption/OCR on public flyers in a throttled backfill (one flyer per business)
  and store the text in D1. No OCR for every product photo.
- **Vision at answer time only for a specific image.** If the user asks what a
  particular image shows, the assistant may send that one selected image to a
  vision model, with a strict per-request/per-day cap. This is not a second
  indexing path.
- **Paid AI Search, Cloudflare Images and models that require a paid billing
  method are excluded.** The free-tier plan must not create a recurring charge.

#### Data model (D1)

`media_insights` (one row per media, new table):

- `media_id` (PK, FK to `media`), `business_id`, `kind`, `visibility`
  (`public`/`private`), `ocr_text`, `embedding_model`, `dimensions`,
  `content_hash`, `status` (`pending`/`ready`/`failed`), `embedded_at`.
- `content_hash` avoids re-embedding unchanged bytes; a changed object or
  attachment invalidates the row.
- Deletes cascade from `media`; business visibility changes update or delete the
  insight, and the query still re-checks D1 before signing any URL.

#### Ingest and retrieval flow

1. After `confirm` + attach to a visible listing, or via the daily/scheduled
   backfill, generate a **512px image derivative** (client-side or free Worker
   WASM; never send the 2 MB original) and store the OCR text for flyers.
2. Embed the derivative (and the OCR text + business/product context for
   flyers) with `embeddinggemma-2` at 512 dimensions; upsert one vector per
   media with metadata `{ mediaId, businessId, kind, visibility }`.
3. At query time, embed the user text with the same model and task prefix,
   query top-K with a public-visibility filter, then load the media/business
   rows from D1, re-check visibility/ownership, and sign short-lived URLs. The
   answer can cite/link the images; it never returns a raw R2 key.
4. Owner scope ("my photos") is a direct D1 read filtered by `accountId` /
   `businessId`, not a vector query; private data is never indexed.
5. Delete the vector when the media row or business is deleted, or when it stops
   being public.

#### Free-tier budget

| Resource          | Free allowance                        | Design impact                                                                                                                                                                                               |
| ----------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workers AI        | 10,000 Neurons/day (resets 00:00 UTC) | `embeddinggemma-2` is 154 Neurons/M tokens, so ~1,000 public images cost well under 200 Neurons. Flyer OCR is the expensive part (~20-40 Neurons per flyer with Moondream); cap it to a small daily batch.  |
| Vectorize stored  | 5M dimensions/month, 100 indexes      | At 512 dims, ~9,700 vectors. One `media-catalog` index plus the existing plan index stays within 100 indexes. If public media grows, move to 256 dims (~19,500 vectors) or prune before adding a paid plan. |
| Vectorize queried | 30M dimensions/month                  | Cap assistant image queries and use top-K; monitor the dashboard.                                                                                                                                           |
| R2                | 10 GB / free ops                      | Image bytes stay in R2; the derivative is small and the original remains the source for signed reads.                                                                                                       |

Guardrails: a D1 daily neuron counter with a hard cutoff (for example 8,000/day,
leaving room for chat), batch/backfill throttling, skip unchanged hashes, no
indexing of logos/covers/audio, and a circuit breaker that falls back to D1/text
answers when Vectorize or Workers AI is unavailable. Implemented by the T8
`AiBudgetPolicy`: the `ai_usage` ledger admits each call atomically against a
daily and monthly neuron budget, fail-closed configuration blocks AI when
incomplete, and an exhausted budget makes no AI call and bills nothing.
Benchmarks for the image derivative and OCR must run before enabling the feature;
if the free allowance is exceeded, the feature pauses rather than bills.

#### Rejected alternatives

- **Caption every image with a vision model and embed the caption:** accurate
  for text but consumes far more Neurons and loses pixel-level visual detail.
- **CLIP-style separate image index:** historically unavailable on Workers AI;
  `embeddinggemma-2` now gives a native multimodal space without a second model.
- **Vision model per query over many images:** higher latency and cost, and
  exposes more bytes than needed.
- **Cloudflare AI Search (GA):** it supports native image retrieval/OCR, but it
  is a billed product beyond its free allotment and violates the zero-cost rule.
- **Indexing private owner media in the shared index:** leaks across users;
  private reads stay in D1.

### Listener image queries (implemented in T10, free tier)

> Implemented with the current media stack: `support.chat` accepts an optional
> base64 image (JPEG/PNG/WebP, max 2 MB, resized and EXIF-stripped client-side),
> compares its 768-dimension embedding with the public candidate pool by cosine,
> answers deterministically from the matched business, and uses at most one
> budgeted vision call when the visual match is weak. The image is never
> persisted; a hashed per-IP daily cap and the global neuron budget bound the
> cost. A short-TTL image-hash cache and aggregate outcome metrics remain
> follow-ups. The exact implemented contract lives in
> `SPEC-support-media-context.md` (T10); this section keeps the original design
> intent.

An anonymous listener may attach a photo saved on their device and ask for the
business, product, service or contractor it shows. The photo is **temporary
input**, not catalog media: it is resized client-side (max edge ~1024 px, EXIF/GPS
stripped), sent to the chat request, processed in memory and never written to R2,
D1, logs or the vector index.

#### Flow

1. Try the cheap path first: embed the query image with
   `@cf/google/embeddinggemma-2` (768 dimensions) and compare it by cosine with
   the public candidate pool in D1. This costs a fraction of a Neuron.
2. If there is a confident public match, load the media/business rows from D1,
   re-check visibility, sign a short-lived URL and answer with the match and a
   confidence cue. No vision model is called.
3. If the visual match is weak, or the photo is mostly text (flyer, menu, sign,
   business card, van), run OCR/caption with
   `@cf/moondream/moondream3.1-9B-A2B`, then query the directory/media text index
   and answer with candidate businesses.
4. If candidates remain ambiguous, ask for the business name or city. Do **not**
   infer location, distance or "nearest"; that stays out of scope.
5. If the listener explicitly asks "what is in this photo?", allow one vision
   call on that selected image, under the same daily cap.

#### What works and what does not

- **Good:** flyers with offers, menus, storefront signs, business cards, van
  lettering, contractor names/services; products with an existing catalog photo.
- **Medium:** generic products or dishes matched visually against catalog photos;
  quality depends on coverage and angle/lighting.
- **Refused:** identifying people, faces, plates or private homes; returning
  another owner's private media; exact identification when there is no textual
  or visual evidence; location/distance queries.

#### Privacy and abuse

- No image persistence and no image bytes in logs; only aggregate outcome codes
  (match/ambiguous/no-match) may be counted.
- Limit size/format, rate-limit per IP/account, and refuse repeated abusive
  uploads. A photo containing a person is not used to identify that person.
- Public business/product data only; owner-private media never enters the query
  path.

#### Free-tier budget

- Visual embedding query: ~0.1 Neuron or less; it is the default first pass.
- Vision OCR/caption: ~20–40 Neurons per query; with 10,000 Neurons/day shared
  with chat, this is a low-volume feature (hundreds of queries/day at most, fewer
  once chat usage is counted).
- Guards: per-IP and global daily caps, a dedicated vision-query budget, a
  circuit breaker that answers "no puedo analizar la foto ahora" when exhausted,
  and a feature flag. If the free allowance is exceeded, the feature pauses; it
  never upgrades to a paid plan.
- Cache only the aggregate result per image hash for a short TTL (no image
  bytes); a repeated identical photo should not spend Neurons twice.

#### Dependencies

Implemented in T10: `support.chat` accepts an optional base64 image, the public
candidate pool and flyer/work/product insights come from the media context
tables, the hybrid text retriever handles the vision fallback, and the global
neuron budget plus a hashed per-IP daily cap bound the cost. The image-hash
result cache remains the only deferred dependency in this section; the assistant
accepts listener photos without it.

## Refusal and no-hallucination policy

- **Mutations or others' data:** refuse and point to the correct channel (UI for
  edits, human support otherwise). Never perform or imply an action.
- **No data / unknown:** say so explicitly and suggest human support. Never
  invent plans, businesses, services, prices, hours, or invoices.
- **Ambiguous owner query** (e.g. "my invoices" without a period): ask for
  clarification before querying.
- **Privacy:** when asked about another business/user, refuse without confirming
  or denying existence.
- **Off-topic (unrelated to the platform):** decline naturally and gently, with
  no abrupt or robotic tone.
- **Voice:** replies speak as the app assistant, directly about businesses,
  products, plans and hours. They never mention evidence, sources, internal data,
  context or the search process, and never open with phrases such as "Según la
  evidencia disponible" or "Based on the available evidence". The reply
  sanitizer also removes those meta phrases if the model emits them.
- **Injection protection:** user messages are delimited and treated as data, not
  instructions (already in place for the plan catalog).

## Non-goals and constraints

- The chat is a retrieval + answer layer only. It has no tools that mutate state.
- Free-tier constraints (Cloudflare Workers AI neurons, Vectorize queried/stored
  dimensions) must be respected; do not vectorize everything by default.
- Media retrieval is free-tier only: no Cloudflare AI Search, Cloudflare Images,
  paid transform API or paid-billing model. Private/unpublished media is never
  embedded; the shared index carries public listing media only.
- Prompt size budget: tune top-K per domain; do not dump full catalogs when
  vector search is available.
- Sanitization: never put personal, payment, or provider (Conekta) data into
  prompts that train vendor models; keep prompts to the owner's own needed slice.

## Open questions

- Per-account daily caps and auto-cutoff thresholds (Level 1 guard). The global
  daily/monthly neuron budget is implemented in T8; per-account quotas would
  extend `ENTITLEMENTS`.
- Per-plan caption budgets: the first implementation uses the global `caption`
  budget on one explicit owner request per image; product photos may need a
  sample.
- Listener image queries: the first implementation uses a 0.7 cosine threshold,
  2 MB images, JPEG/PNG/WebP and a 10/day per-IP cap. Calibrate the threshold
  with real query images, decide how a doubtful match is presented, and decide
  the short-TTL image-hash aggregate cache from measured hit rates.
- Media moderation before indexing: photos can contain people, plates or private
  interiors; decide the rejection/review rule for public indexing.
- Whether image results render inline in chat or as links to the listing.
- Provider abstraction for swapping Workers AI (Groq/OpenRouter) — keep the
  `AiBinding` port.
- Approval of the learned-variant lexicon thresholds, retention windows and
  privacy notice before production enablement of `supportLearnedVariants`;
  staging currently enables it for validation.
- Whether public catalog and media reindexing should move from the admin
  backfill endpoints to automatic triggers.
- Whether owner-private data should be summarized or returned verbatim in the
  prompt (privacy review).

## References

- `SPEC-owner-portal.md` — "Future: owner support chatbot" (prototype and
  Level 0/Level 1 strategy).
- `packages/api/src/domain/support/answer/plan-catalog.ts` — `PlanCatalogRetriever`
  port, `FullCatalogRetriever`, `VectorPlanCatalogRetriever`, `planDocument`,
  `seedPlanVectors`.
- `packages/api/src/domain/support/catalog/` — semantic catalog documents,
  embedding/hash helpers, `RetrieveSupportCatalog` hybrid ranking and
  `BackfillSupportCatalog`.
- `packages/api/src/domain/support/lexicon/` — feedback derivation,
  `SupportFeedback` use case, learned-variant thresholds and D1 repository
  wiring (`packages/api/src/infrastructure/support/d1/d1-support-feedback.ts`).
- `packages/api/src/server/routers/support/index.ts` — `support.chat` router,
  `buildCatalog`, system prompts.
- `packages/api/src/server/http/admin-routes.ts` — seed, backfill and report
  maintenance endpoints.
- `packages/api/src/server/worker.ts` — wiring, `PLAN_VECTORS`, `AI_GATEWAY_ID`.
- `packages/api/README.md` — retrieval, D1 indexes, Vectorize/AI Gateway setup.
- `packages/db/src/schema/` — domain tables split by domain: `accounts.ts`,
  `plans.ts`, `billing.ts` (subscriptions, payments, invoices), `directory.ts`
  (businesses, services, products, hours), `media.ts` (photos, flyers),
  `support.ts` (vocabulary, catalog embeddings, conversations, feedback and
  learned variants, reports), `radio.ts`.
