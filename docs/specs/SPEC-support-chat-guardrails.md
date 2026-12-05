# SPEC: Support chat guardrails, language and conversation links

## Status

Planned on 2026-12-04. Partially implemented on 2026-12-04: T1–T4 (es-MX
language and app-name policy, scope gate, text moderation and text/image
moderation) are merged. T5–T8 (conversation links, UI, reports/CSAM and staging
closure) remain. The existing `support.chat` already answers from the plan
catalog and the media-grounded evidence described in
`SPEC-support-media-context.md`; this spec adds the conversational policy
(scope, language, moderation) and deterministic conversation links.

## Goal

Make the support assistant feel like a product-specific guide instead of a
generic chatbot:

- keep it on the application's topics;
- answer in the configured locale, with Mexican Spanish when Spanish is selected;
- refuse abusive or sexual input before any retrieval or model call;
- surface deterministic links/cards to the business, product and flyer screens
  that already exist in the product design.

## Non-goals

- No mutations: the assistant remains read-only.
- No open-domain assistant, general knowledge, coding help, homework, politics,
  medical/legal/financial advice or extended chit-chat.
- No model-authored URLs, IDs or deep links.
- No persistence of listener query images.
- No storage of suspected CSAM; legal handling is separate.
- No changes to radio playback or station selection.

## Current state

- `support.chat` is defined in `packages/api/src/server/routers/support/index.ts`
  and delegates text to `AnswerSupportQuestion`; it returns `{ reply, fallback }`.
- `AnswerSupportQuestion` retrieves plans and media, builds the evidence pack,
  calls the budgeted answer model, validates prices/phones/times/business IDs and
  appends the `Destacado` block when a cited business has a paid alternative.
- `support-prompt.ts` uses generic Spanish rules and section labels
  "Catálogo de planes" and "Fuentes de evidencia"; the model often echoes
  "según la evidencia" and numbered sources.
- `support-fallbacks.ts` uses neutral Spanish, but there is no scope refusal, no
  language guard and no moderation refusal.
- `support.chat` accepts an optional listener image and delegates to
  `AnswerImageQuery`; the image is transient and never stored.
- `media.confirm` validates declared type, size, magic bytes and the plan, but
  there is no content moderation.
- `SupportLocale` is `"es" | "en"`; `es` has no regional variant rule.
- The chat and business/product UI designs already exist under `docs/designs`,
  but the implementation is missing:
  - Web chat `WebAsistente` in
    `docs/designs/screens/web/s02-busqueda-y-asistente.md` §2.10.
  - Mobile chat `ChatAsistente` in
    `docs/designs/screens/movil/s02-busqueda-y-asistente.md` §2.10.
  - Web business/product `WebNegocio` and `WebProducto` in
    `docs/designs/screens/web/s03-detalle-del-negocio-y-de-producto.md` §3.1
    and §3.2; contractor detail in §3.4.
  - Mobile business/product `Business`, `BusinessPremium`, `ProductoComida`,
    `ProductoComputo`, `ProductoServicio`, `ProductoAutopartes` and
    `NegocioOficio` in
    `docs/designs/screens/movil/s03-detalle-del-negocio-y-de-producto.md`.
  - Report content `WReportar`/`MReportar` in the §10.2 sections of the web and
    mobile legal/report design files.
- `PlayerLanding` renders the assistant button through `LandingHeader`, but the
  `onOpenAssistant` callback is not wired; the sidebar does not pass `onPress`
  to `BusinessCard`; the sidebar `reportContent` link is inert.
- `BuildSupportEvidence` exposes business, media, kind, product name, work title
  and a signed image URL, but not product/flyer IDs or navigation links.

## Decisions

### D1. Scope gate: keep the assistant on the application's topics

The gate runs before plan/media retrieval and before the answer model. It has
three layers:

1. **Deterministic rules (zero neurons).** Reject obvious off-topic or abusive
   patterns: code fences, long URLs, "ignore the instructions", role-play,
   homework, politics, medical/legal/financial advice, and multi-paragraph
   chit-chat.
2. **Embedding gate (~1 neuron).** Compare the message with a curated set of
   allowed-intent and off-topic examples. A clear off-topic margin refuses; an
   ambiguous margin **passes** (a false positive that blocks a legitimate
   business question is worse than a false negative that the prompt can still
   refuse).
3. **Prompt and existing validation.** The answer prompt keeps the evidence-only
   rules and the post-validation of prices, phones, hours and business IDs.

Allowed topics: businesses, products, services, hours, addresses, phones, flyers
and public photos, plans and prices, subscription/account/support, and radio.
Off-topic topics: general knowledge, coding, homework, politics,
medical/legal/financial advice, extended chit-chat, role-play, content
generation and prompt injection.

The refusal is deterministic, in the configured locale, and offers a useful next
step. It never calls retrieval or the model.

### D2. Language: configured locale, Mexican Spanish for `es`

- The assistant replies in the **configured locale**, even if the user writes in
  another language.
- `es` means **Mexican Spanish (es-MX)**, with tuteo. It must not use voseo or
  Spain forms: no "vos", "podés", "querés", "tenés", "sos", "andá", "mirá",
  "decime", "contame"; no "vosotros", "ordenador", "móvil" for phone,
  "conducir" for driving, or "coger" for taking.
- A pure post-processor replaces the most common voseo forms as a safety net
  ("podés" → "puedes", "querés" → "quieres", "tenés" → "tienes", "sos" →
  "eres", "andá" → "ve", "mirá" → "mira", "decime" → "dime", and similar).
- The static chat greeting in the design is UI copy, not model output. It may
  keep the application name; the model itself must not repeat it in routine
  answers.

### D3. Application name: only when the user asks

- Routine answers do not mention the application name. The assistant speaks as
  part of the product: "Puedes verlo en la app", "No encontré ese dato".
- If the user explicitly asks for the application name or what the application
  is, the answer may name it once.
- The backend detects the explicit-ask intent with a small phrase list; outside
  that case, the post-processor replaces the name with "la app".
- Fallbacks and refusals never include the name.

### D4. Input moderation: block abusive, sexual and harmful prompts

Moderation runs before the scope gate, retrieval and the answer model. A flagged
input gets a deterministic refusal and consumes no AI budget.

- **Provider:** OpenAI `omni-moderation-latest` is the primary choice. It is free
  to use, accepts text and images (images up to 20 MB) and returns the standard
  categories: `sexual`, `sexual/minors` (text only), `hate`,
  `harassment`, `self-harm`, `violence/graphic`, `illicit`, `illicit/violent`.
- **Spanish profanity:** a local es-MX lexicon supplements the provider for
  insults and strong profanity the provider may miss. Normalize accents, match
  whole words and keep the list server-side.
- **Blocked categories:** sexual, sexual/minors, hate, hate/threatening,
  harassment, harassment/threatening, self-harm and its subcategories,
  violence/graphic and illicit/violent. Mild or contextual mentions that the
  product wants to allow can be tuned with score thresholds after an evaluation
  set.
- **Response:** a short refusal in the configured locale, without the
  application name, offering to search for a business or plan.
- **Reincidence:** count flagged attempts by IP and account. After three flagged
  attempts in a day, block chat for that IP/account for 24 hours or until manual
  review.
- **Provider failure:** for text, the local lexicon and the prompt still apply;
  for images, fail closed and do not process the image.
- **Privacy:** user text and images leave Cloudflare for OpenAI. Update the
  privacy policy and document the provider. If that is not acceptable, the
  alternative is Cloudflare Guardrails for text (Workers AI usage, ~500 ms) plus
  an image provider such as Google Vision; the free-tier tradeoff is worse.

### D5. Image moderation and CSAM

Two paths share the same moderation port:

1. **Owner uploads** (flyers, product photos, avatars): moderate in
   `media.confirm`, after reading the R2 object and validating its magic bytes,
   before creating the `media` row. If flagged, delete the R2 object, do not
   create the row, answer with a generic policy error, and count the attempt by
   account.
2. **Listener images** (`support.chat` with `image`): moderate before the
   per-IP quota, the embedding and the vision call. If flagged, return a
   deterministic refusal, do not call AI and count the attempt under a separate
   abuse counter.

**CSAM:** do not send suspected CSAM to `omni-moderation`; OpenAI explicitly
forbids it. Enable the free Cloudflare CSAM Scanning Tool as a legal backstop
for images served through the platform, keep the no-storage rule for listener
images and define the legal/reporting flow. The free tool only detects known
CSAM in cached content; it is not a general adult-content classifier. As of
2026-12-04 no custom domain or Cloudflare zone is attached to the deployment;
the tool cannot be enabled on `*.pages.dev`, so this remains a launch blocker
until the production domain is attached to a zone.

**Report content:** the designs already define `WReportar`/`MReportar` with the
reasons "Ilegal, engañoso o fraudulento", "Usa imagen, música o voz sin
permiso", "Contenido sexual o violento", "Suplanta a otro negocio o persona" and
"Otro motivo". Add a public, rate-limited report endpoint that stores the
target, reason and an IP hash; it must not store the reported content. Add a
review queue and block repeat offenders.

> **T4 implementation note (2026-12-04).** `ImageModeration` is implemented with
> the OpenAI `omni-moderation-latest` adapter. Owner uploads are checked in
> `media.confirm` after magic-byte validation and before the `media` row; a
> rejected object is deleted from R2 and counted per account. Listener images are
> checked before the per-IP quota, embedding and vision; a provider failure
> rejects the image. `OPENAI_API_KEY` is absent from staging, so the flag-gated
> enforcement and the CSAM tool are reported as staging blockers. The CSAM
> Scanning Tool remains a manual dashboard step (Caching → Configuration → CSAM
> Scanning Tool); the documented procedure lives in `packages/api/README.md`.

### D6. Conversation links: deterministic cards, not model URLs

The model must not write URLs or IDs. The backend builds links from the evidence
that the answer actually used:

- business cited or highlighted → business detail;
- product cited → product detail;
- flyer cited → flyer viewer;
- no signed R2 URLs in the chat; the detail screens fetch their own media.

Proposed response shape:

```ts
type SupportLink = {
  kind: "business" | "product" | "flyer";
  businessId: string;
  productId?: string;
  flyerId?: string;
  mediaId?: string;
  label: string;
};

type SupportChatResult = {
  reply: string;
  fallback: boolean;
  links: SupportLink[];
};
```

Links are limited to the cited evidence and the highlighted alternatives, never
every candidate. The UI renders them as the design's cards. The model can say
"Puedes ver la ficha en la app" but never includes the URL. If a text-only client
needs a link, the backend appends a deterministic line after the model reply.

### D7. Free-tier choices

| Need                   | Choice                                                 | Free tier                                             | Notes                                    |
| ---------------------- | ------------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------- |
| Scope gate             | Deterministic rules + Workers AI embeddings            | 10,000 neurons/day already included                   | ~1 neuron per message; no new vendor     |
| Text/image moderation  | OpenAI `omni-moderation-latest`                        | Free; text and images up to 20 MB                     | External provider; privacy review        |
| Spanish profanity      | Local es-MX lexicon                                    | Free                                                  | No network; tune with examples           |
| CSAM backstop          | Cloudflare CSAM Scanning Tool                          | Free                                                  | Known CSAM in cached content only        |
| Text safety (optional) | Cloudflare Guardrails (Llama Guard 3 + Prompt Guard 2) | Workers AI usage; ~500 ms                             | Text only; not a scope gate; optional P1 |
| Image alternative      | Google Vision SafeSearch                               | 1,000 units/month free, then US$1.50/1k               | If OpenAI privacy is a blocker           |
| Image alternative      | AWS Rekognition                                        | 1,000 images/month for 12 months, then US$0.001/image | Less generous and time-limited           |

### D8. Privacy and operations

- Moderation sends text and listener/owner images to OpenAI. The approved
  privacy notice copy (es-MX) is:

  > **Imágenes del asistente**
  > Para moderar el contenido, el texto y las imágenes que envías al asistente
  > se procesan con OpenAI. Las imágenes que envías al chat no se almacenan en
  > nuestros servidores.

  The local §10.1 design references (web, tablet and mobile) carry the same
  copy; `docs/designs` is gitignored, so this spec is the tracked source.
- Do not log message text, image bytes or moderation request bodies. Store only
  the decision category, a timestamp and a salted IP/account hash for abuse
  counters.
- The global AI budget still applies to every Workers AI call; the external
  moderation call has its own rate limits and should be monitored.
- The `supportAssistant` kill switch still disables the entire assistant, and
  `mediaContext` still gates media retrieval and listener images.

## Requirements

- **S1 — Scope.** Off-topic messages are refused before retrieval and before the
  answer model; allowed-topic messages keep the current behavior. Ambiguous
  messages are allowed.
- **S2 — Language and name.** Responses use the configured locale; `es` is
  es-MX with tuteo, no voseo or Spain forms; the application name appears only
  when the user explicitly asks for it.
- **S3 — Text moderation.** Profanity, sexual, hateful, harassing or
  self-harm/violence-graphic input is refused before any AI call; the refusal is
  deterministic, localized and counted for reincidence.
- **S4 — Image moderation.** Flagged owner uploads are rejected and removed from
  R2; flagged listener images are refused before quota, embedding or vision;
  provider failures fail closed for images; CSAM is never sent to the moderation
  provider.
- **S5 — Links.** `support.chat` returns structured links only for cited or
  highlighted evidence; the model never authors URLs; the UI renders the design
  cards and navigates to the business, product or flyer view.
- **S6 — UI.** The existing `WebAsistente`, `ChatAsistente`, `WebNegocio`,
  `Business`, `WebProducto`, `ProductoComida`, `WReportar` and `MReportar`
  designs are implemented and wired: assistant button, business cards from the
  chat and the sidebar, report button and link clicks.
- **S7 — Report and CSAM.** The report content screens submit a report with one
  of the designed reasons; the CSAM Scanning Tool is enabled; reports are
  reviewable and repeat offenders can be blocked.
- **S8 — Verification.** Focused tests, typecheck, biome, arch and the full suite
  pass; the staging validation covers off-topic, es-MX/voseo, profanity, sexual
  text, adult images, owner upload rejection, links and report submissions.

## Proposed contracts

```ts
export type SupportScope = "on_topic" | "off_topic";

export interface SupportScopeGate {
  classify(message: string): Promise<SupportScope>;
}

export type ModerationCategory =
  | "sexual"
  | "sexual_minors"
  | "hate"
  | "harassment"
  | "self_harm"
  | "violence_graphic"
  | "illicit";

export type ModerationDecision =
  | { allowed: true }
  | { allowed: false; categories: ModerationCategory[] };

export interface TextModeration {
  check(text: string): Promise<ModerationDecision>;
}

export interface ImageModeration {
  check(image: { bytes: Uint8Array; mime: string }): Promise<ModerationDecision>;
}
```

New fallbacks:

```ts
SUPPORT_FALLBACKS.outOfScope; // es-MX and en
SUPPORT_FALLBACKS.blocked; // profanity/sexual/harmful input
IMAGE_QUERY_REPLIES.blocked; // listener image refused
```

Proposed report endpoint (public, rate-limited):

```ts
support.reportContent({
  targetType: "business" | "media" | "spot",
  targetId: string,
  reason: "illegal" | "unauthorized" | "sexual_violence" | "impersonation" | "other",
  details?: string,
});
```

**T7 implementation note (2026-12-05).** The public endpoint stores the target,
the resolved business, the reason, optional details and a SHA-256 hash of the
client IP; it never stores the reported content. Reports are reviewed through the
admin endpoints documented in `packages/api/README.md`; resolving a report as
`actioned` can hide the offending business. The report screens are wired on web
and mobile from the business detail action and the landing report link. The
Cloudflare CSAM Scanning Tool remains a manual step and cannot be enabled on the
current `*.pages.dev` deployment because no custom domain is attached to a zone.

## UX and design mapping

| Surface                 | Design source                                                                                                               | Required behavior                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Web chat                | `docs/designs/screens/web/s02-busqueda-y-asistente.md` §2.10 `WebAsistente`                                                 | Conversation, suggestion chips, image attach, business cards, disclaimer |
| Mobile chat             | `docs/designs/screens/movil/s02-busqueda-y-asistente.md` §2.10 `ChatAsistente`                                              | Same behavior on a full screen                                           |
| Web business            | `docs/designs/screens/web/s03-detalle-del-negocio-y-de-producto.md` §3.1 `WebNegocio`                                       | Business detail, products, hours, contact, report button                 |
| Web product             | §3.2 `WebProducto`                                                                                                          | Product photo, price, description, WhatsApp                              |
| Mobile business/product | `docs/designs/screens/movil/s03-detalle-del-negocio-y-de-producto.md` `Business`, `BusinessPremium`, `ProductoComida`, etc. | Same behavior                                                            |
| Report                  | §10.2 `WReportar` / `MReportar`                                                                                             | Reason selection and submit                                              |

Implementation notes:

- The web app can be a static export (`STATIC_EXPORT=1`). Use
  `/business?id=<businessId>` rather than a dynamic segment that the export
  cannot pre-generate. The mobile app uses Expo Router with
  `business/[id]` and the existing `aqui-suena` scheme.
- The chat cards use internal IDs; the client maps them to the platform route.
  No external URLs, no open redirects.
- The business detail fetches its data from the existing public endpoints:
  `businesses.getById`, `hours.listByBusiness`, `products.listByBusiness`,
  `photos.listByBusiness`. A `flyers.getByBusiness` query may be added if the
  existing flyer list cannot filter by business.
- The assistant button in the header must receive `onOpenAssistant`; the
  `BusinessCard` components must receive `onPress` from the sidebar; the
  sidebar `reportContent` link must open `WReportar`/`MReportar`.
- The design's static greeting and disclaimer are UI copy; the model's answers
  must follow the language and name rules above.

## Implementation order

1. Language and application-name rules, prompt labels and fallbacks.
2. Scope gate.
3. Text moderation and the es-MX profanity lexicon.
4. Image moderation at `media.confirm` and the listener path.
5. Links in the API and the evidence IDs.
6. Chat, business and product screens from the existing designs.
7. Report content, CSAM tool and review flow.
8. Docs, tests and staging validation.

The task plan lives in `odd/tasks/support-chat-guardrails.md`.

## Open questions

- **Resolved (2026-12-04):** OpenAI Moderation is accepted for text, listener
  images and owner uploads; the privacy notice was updated accordingly.
  Guardrails and Google Vision remain documented alternatives if the provider
  choice changes.
- Keep or remove the application name from the static chat greeting? It is UI
  copy, not model output.
- Enable full Guardrails for text, or only Prompt Guard 2 for injection? The
  current recommendation is optional P1 only.
- Who reviews reports, and what is the retention period for report metadata?

## References

- `docs/specs/SPEC-support-chatbot.md`
- `docs/specs/SPEC-support-media-context.md`
- `docs/specs/SPEC-assistant-plan-priority.md`
- `docs/designs/screens/web/s02-busqueda-y-asistente.md`
- `docs/designs/screens/movil/s02-busqueda-y-asistente.md`
- `docs/designs/screens/web/s03-detalle-del-negocio-y-de-producto.md`
- `docs/designs/screens/movil/s03-detalle-del-negocio-y-de-producto.md`
- `docs/designs/screens/web/s10-legal-privacidad-reportes-y-eliminar-cuenta.md`
- `docs/designs/screens/movil/s10-legal-privacidad-reportes-y-eliminar-cuenta.md`
- OpenAI Moderation: `https://platform.openai.com/docs/guides/moderation`
- Cloudflare Guardrails: `https://developers.cloudflare.com/ai-gateway/features/guardrails/`
- Cloudflare CSAM Scanning Tool: `https://developers.cloudflare.com/cache/reference/csam-scanning/`
- Google Vision pricing: `https://cloud.google.com/vision/pricing`
- AWS Rekognition pricing: `https://aws.amazon.com/rekognition/pricing/`
