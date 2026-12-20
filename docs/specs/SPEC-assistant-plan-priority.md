# SPEC: Assistant plan priority for business evidence

> **Status: accepted (2026-12-03); Option F implemented in T7.** The assistant
> answers with the most exact evidence first and, for named-business answers,
> appends the labeled highlighted block. Broad product recommendation answers
> order paid matches first inside the main list (2026-12-08). Assistant
> citation/impression/click counters are live. The assistant UI and click
> tracking shipped in T5/T6; the owner-facing report remains a follow-up. This
> document does not change T6 retrieval scoring.

## Goal

Define whether and how the support assistant should favor paying businesses
(Comercios & Catálogo, $149/month; Oficios & Servicios, $99/month) over
Comunidad when it answers with business or media evidence. The policy must
preserve the assistant's evidence-only contract: it may reorder or select
evidence, but it must not invent facts or replace the best answer with an
irrelevant paid one without a visible trade-off.

## Decision

Option F is selected: the assistant always answers with the most exact evidence
first, then appends a labeled block of paid alternatives that genuinely sell the
same product or category. The exact answer is never replaced.

Confirmed parameters:

- **Block**: up to two Comercios & Catálogo and one Oficios & Servicios;
  Comunidad never appears in the highlighted block. Comunidad can still be the
  main answer when it has the best evidence.
- **Order**: Comercios before Oficios; inside the same plan, by relevance.
- **Matching**: only a business whose own evidence supports the same product or
  category, above the relevance threshold, excluding the business already cited.
  For a specific product question, the block is limited to paid businesses whose
  visible product catalog or structured media product/work evidence matches the
  product terms; free-text OCR/caption mentions alone never qualify. Generic
  category questions keep the category rule. If there is no relevant paid
  alternative, or the answer cites no evidence business at all (for example, a
  plan-only answer), the block is omitted.
- **Label**: `Destacado`. It discloses the promotion without revealing the plan.
- **Main answer**: evidence-only. For broad product recommendations, matching
  paid businesses are ordered first and non-paying matches follow in the same
  deterministic list. The block never claims the paid business is better,
  cheaper or closer unless its own evidence says so.
- **Metrics**: `assistant_impression`, `assistant_citation`, `assistant_click`
  and `assistant_query_category`, aggregated without user messages or personal
  data. Comunidad sees organic assistant impressions and citations; Oficios adds
  highlighted-block impressions and clicks; Comercios adds product/category detail
  and date-range exports.
- **Scope**: T7 answer and API template; the assistant UI renders the block as
  featured cards. T6 stays
  relevance-only and exposes the current plan metadata required by the block.

Implementation note (2026-12-06): `support-product-query` extracts accent-folded
product terms and `D1ProductCatalogSearch` reads visible products from the
`products` table. For a product-specific question, the highlighted selector
filters candidates to business ids returned by that catalog search plus media
evidence whose structured product/work label matches every product term; raw
OCR, caption or document text alone does not qualify. Product-category groups,
such as "postres", match any dessert alternative in the catalog or structured
media evidence while specific products keep all-term matching. Generic category
questions and named-business profile answers keep the category behavior.

Implementation note (2026-12-19): product-filtered highlighted selection
requires a structured relation to the queried product or service: the business
id comes from the visible product-catalog search, or its media evidence exposes
a structured `productName`/`workTitle` that matches the query. Free-text
`document`, `ocrText` and `caption` matches no longer make a business eligible,
so a paid flyer that only mentions the query as a local amenity (for example a
restaurant advertising "aire acondicionado") cannot appear as `Destacado` in a
product reply. Category gating for the filtered selection is computed from the
product matches and eligible media entries instead of every media candidate.
Structured catalog and media labels use the same primary-phrase matcher as
product search, so a complement mention cannot satisfy the queried product head:
"manzanas" matches "Manzanas" but not "Pay de manzana", while "pay de manzana"
matches the pie.

Implementation note (2026-12-08): broad product recommendation answers render a
single deterministic list. Matching paid businesses (highlighted media entries
and product-catalog matches) come first, ordered by plan priority; non-paying
product matches follow. The separate `Otras opciones destacadas` block is
reserved for named-business/profile and model-authored answers. Named-business
profile answers append a deterministic business card with address, phone and
hours before the highlighted block. Catalog product matches resolve their plan
from the active subscription through `AccountPlanResolver`; `accounts.plan_id`
is not used for ordering. For named-business profile questions, the product
terms for the highlighted filter are extracted after removing the business
name, so alternatives are limited to the queried food (for example, a
hamburger question cannot surface a taco or dessert business). A second media
retrieval uses those remaining product terms so named-business answers can
surface paid alternatives that the original name-centric retrieval missed.

Implementation note (2026-12-09): selection, ordering and the
`Destacado`/`Featured` label stay deterministic. The one-line summary of each
highlighted business may be generated by the answer model from that entry's
evidence in one call for the block. Each generated description is validated
against its own business evidence, cannot add prices, phones, times or plan
names absent from that evidence, and falls back per business to the raw
evidence summary when the model output is malformed or invalid. The extra call
uses the same AI budget and never changes block membership.

Implementation note (2026-12-09, directory recommendations): a directory
question that also names a product (for example, a day plus a food) filters the
directory to product-catalog matches and media evidence that matches the
product, including split/joined product names such as "hot cakes"/"hotcakes".
The filtered list is ordered paid first by the active subscription plan, then
non-paying. When no product seller exists, the answer is a product-specific
no-results message instead of listing unrelated open businesses. The product
display label keeps the natural plural ("hotcakes") instead of the canonical
match stem.

Implementation note (2026-12-19, category chip prompts): category chip
questions such as `¿Qué negocios de comida hay?` and their localized category
equivalents resolve as category-level directory classifications but return a
single deterministic guide paragraph with no links or cards, inviting the user
to specify what they need. The paragraph lists up to three real visible
product or service names registered for that category and only appends `y más`
when more exist; categories without registered offering names use a generic
category sentence without inventing examples. The `Todos` chip is removed, and
generic `Busca negocios` / `Find businesses` requests return the directory
clarification. Specific list requests still use the deterministic directory
renderer with paid-first ordering and clickable cards for every listed business.

Implementation note (2026-12-19, directory clarification follow-ups): when a
short answer to the deterministic directory clarification (for example `de
comida` after `¿qué negocios están abiertos ahora?`) is resolved from persisted
conversation history, the answer uses the deterministic directory renderer.
Category-level classifications (`food`, `hardware`) and delivery/product filters
keep the directory evidence ordering paid first by active plan, then
non-paying, and all entries render as `‣` business cards whose deterministic
links open the business detail. Model prose and the trailing `Otras opciones
destacadas` block are not used for this path.

Implementation note (2026-12-09, price ranking): an explicit cheap or affordable
query is a stronger relevance signal than plan priority. Product and directory
replies order paid businesses first, cheapest within the paid group, then
non-paying businesses, cheapest within the non-paying group; the existing
paid-plan order is the tie-breaker. The reply does not claim a global price
order. Price-ranked entries show the cheapest matching product name and price.
The highlighted paid block is unchanged; in product replies it follows the
price-ordered main list so it never replaces the cheapest answer. Non-price
queries keep the paid-first ordering and do not render product or price lines.

## Current state

- Plans and prices: Comunidad $0, Oficios & Servicios $99, Comercios & Catálogo
  $149. `ENTITLEMENTS` in `packages/api/src/domain/plans/entitlements.ts` is the
  single source of truth. It already exposes `priority` (Comunidad 0, Oficios 10,
  Comercios 20) and `carouselAppearances` (1, 2, 3).
- The landing ads carousel already uses that priority:
  `packages/api/src/domain/ads/ranking.ts` sorts sponsors by plan priority and
  allocates appearances per plan. Paid prominence is already explicit on that
  surface.
- Media volume also differs by plan: Comunidad has 1 marketing photo; Oficios has
  3 photos plus work entries; Comercios has 30 photos plus 50 products. Paid plans
  already have more indexed media and therefore more chances to match.
- T6 retrieval is relevance-only. `RetrieveMediaInsights` filters in SQL to
  public, ready insights with an embedding from visible businesses, then scores
  `0.6 * max(0, cosine) + 0.4 * keyword coverage`, drops matches below 0.3 and
  returns at most 5. It never reads a plan.
- The canonical media document contains a `plan: <planId>` line, but it is text
  for matching, not a ranking signal, and it can become stale after a plan
  change. Ranking must use the current `accounts.plan_id`, not that text.
- `support.chat` today answers only from the plan catalog. Media retrieval and
  the evidence pack are T7 work.

## Problem

The business wants paying clients to appear first. A naive hard priority
(`$149 > $99 > Comunidad`, always) conflicts with the assistant's evidence-only
contract: it can put a weaker paid match above a community match that actually
contains the answer, or push the only correct evidence out of the top five.

The assistant's value is that it answers from evidence. If users learn that the
order is bought, they stop trusting the answer. The product needs an explicit,
testable policy that balances paid visibility with answer quality and
transparency.

## What "priority" can mean

The decision is not only "who is first". Four different behaviors are possible:

1. **Order**: when an answer cites several businesses, paid ones are listed
   first.
2. **Selection**: a paid result is guaranteed a slot in the evidence pack, even
   if a community result has a slightly higher relevance.
3. **Recommendation**: the assistant recommends a paid business over a more
   relevant community one.
4. **Disclosure**: the answer or the UI says the placement is sponsored.

The product must choose which of these it wants. The options below combine them
differently.

## Failure example

A community business has a flyer with "Pizza 2x1 $99". A commerce business has a
flyer with "Tacos". The user asks "¿dónde hay pizza 2x1?".

With a hard priority, the commerce taco flyer outranks the community pizza flyer.
The assistant either answers with the taco business (wrong evidence for the
question) or says it does not have pizza data, even though the community flyer
had the exact answer. This is the cost of "always first".

## Options

### A. Hard tier priority

Sort by plan tier first (`Comercios > Oficios > Comunidad`) and by relevance
inside each tier. Paid candidates always appear above community candidates as
long as they pass the relevance threshold.

- Pros: literal business rule; deterministic; trivial to explain.
- Cons: a weak paid match beats a strong community match; the only correct
  evidence can be pushed out; answer quality and trust suffer; disclosure is
  required to avoid hidden advertising.
- Technical: plan metadata in the retrieval match and a two-key sort. Low cost.
- Risk: high.

### B. Bounded boost

Add a small, capped plan bonus to the relevance score, only for candidates that
already pass the relevance threshold:

```text
relevance = 0.6 * max(0, cosine) + 0.4 * keyword coverage
planBoost = priority / 400          # Comercios 0.05, Oficios 0.025, Comunidad 0
final = relevance + planBoost       # only when relevance >= 0.3
```

Sort by `final`, then relevance, then plan priority, then `mediaId`.

- Pros: preserves the best community answer when it is clearly better; paid
  clients win close calls; simple and deterministic; the boost is bounded.
- Cons: does not guarantee a paid slot; the boost needs tuning; disclosure is
  still needed when it changes order.
- Technical: plan metadata in the retrieval match and one addition to the score.
  Low cost.
- Risk: low to medium.

### C. Tie-breaker only

Sort by relevance, then plan tier, then `mediaId`. The plan never changes a
non-tie score.

- Pros: almost no quality impact; trivial; easy to defend.
- Cons: cosine scores are floats, so exact ties are rare; this probably does not
  deliver the business goal.
- Technical: plan metadata and one sort key. Low cost.
- Risk: low, but likely ineffective.

### D. Guaranteed representation quota

Select the evidence pack with constraints: for example, at least one paid result
above the threshold, at most three results from one plan, and the remaining slots
filled by relevance (with or without the bounded boost).

- Pros: guarantees paid visibility; can also guarantee community representation;
  explicit and testable.
- Cons: can include a less relevant paid result; quota parameters are product
  decisions; more complex than a score adjustment; disclosure is still needed.
- Technical: plan metadata plus a selection algorithm. Medium cost.
- Risk: medium.

### E. Separate sponsored block

Keep the organic evidence ranking pure and add a separate, labeled sponsored
block for paid businesses. The model treats it as sponsored content, never as
organic evidence, and the UI labels it.

- Pros: best transparency; preserves organic relevance; clear separation.
- Cons: requires API and UI work; the assistant must distinguish sponsored from
  organic content; larger scope than T7's first version.
- Technical: new contract and UI. High cost.
- Risk: low for trust, high for scope.

### F. Exact answer plus highlighted alternatives (recommended)

Always answer with the best evidence first, then append a separate, labeled block
of paid businesses that genuinely sell the same product or category. The exact
answer is never replaced. The block is ordered by plan (`Comercios` before
`Oficios`), limited to one or two businesses, and shown only when a relevant paid
alternative passes the relevance threshold and is not the business already cited.

Example:

```text
En Pizza Roma hay 2x1 los viernes según su flyer.

Otras opciones destacadas
★ Pizzería Napoli | también vende pizza | Dirección: Av. Juárez #300 | Horarios: lun–sáb 1:00 PM–10:00 PM | Destacado
```

The `★` marker separates this block from ordinary bullets and from the `‣`
business cards. The UI renders each item as a featured card with the summary,
address and hours, a `Destacado`/`Featured` pill and an accent left border; the
highlighted links are not repeated below the message, and clicking a featured
card opens the business detail even when its highlighted entry is backed by a
product photo. The summary and details stay on one line because the formatter
does not split inline markers inside a featured line.

- Pros: keeps the exact answer; gives paid businesses a guaranteed, prominent and
  measurable placement; plan order is visible but the plan itself is not
  disclosed; no need for a new full UI; the owner gets proof of value.
- Cons: the paid business is an alternative, not the main answer; requires
  product/category matching to avoid irrelevant ads; requires a label and
  metrics; the block can be ignored by the user.
- Technical: plan metadata in the retrieval match, a second retrieval limited to
  paid candidates, an answer template block and stats events. Medium cost, all
  inside T7.
- Risk: low for trust, medium for relevance if the matching is weak.

The block is not a claim that the paid business is better. The assistant may say
"también vende pizza" only when its own evidence supports it. If there is no
relevant paid alternative, the block is omitted. If the exact answer is already a
paid business, it is already first and the block may show other paid alternatives
or nothing.

## Decision matrix

| Criterion           | A Hard  | B Boost | C Tie | D Quota | E Sponsored | F Exact + block |
| ------------------- | ------- | ------- | ----- | ------- | ----------- | --------------- |
| Answer relevance    | Low     | High    | High  | Medium  | High        | High            |
| Paid visibility     | Highest | Medium  | Low   | High    | High        | High            |
| Community fairness  | Low     | Medium  | High  | Medium  | High        | High            |
| Transparency        | Low     | Medium  | High  | Medium  | High        | High            |
| Determinism/testing | High    | High    | High  | High    | Medium      | High            |
| Implementation cost | Low     | Low     | Low   | Medium  | High        | Medium          |
| Product complexity  | Low     | Low     | Low   | Medium  | High        | Medium          |

## Recommendation

**Option F is the accepted policy.** It gives paid businesses a guaranteed,
visible and measurable presence without replacing the most exact answer or
hiding the commercial nature of the block.

1. Keep T6 as it is: relevance-only retrieval. Do not bury a commercial rule in
   the relevance score.
2. Implement the policy in T7, where the evidence pack is selected and the answer
   is composed. T6 should only expose the current plan metadata required by the
   policy.
3. Answer with the best evidence first. After it, append the highlighted block of
   paid alternatives that genuinely match the same product or category, ordered
   by plan (`Comercios` before `Oficios`), limited to two Comercios and one
   Oficios, and labeled `Destacado`.
4. If there is no relevant paid alternative above the threshold, omit the block.
   Never fill it with an irrelevant business.
5. Inside the same plan, order by relevance. Do not apply a score boost to the
   main answer.
6. If the product later wants stronger paid visibility, add **Option D
   (guaranteed representation)** inside the highlighted block, not in the main
   answer.
7. Disclose the block with the `Destacado` label. A paid placement presented as
   organic is hidden advertising and damages the assistant's credibility.
8. Use `ENTITLEMENTS.priority` as the single source of truth. Do not read the
   `plan:` text from the canonical document for ranking; a plan upgrade or
   downgrade must take effect without re-ingestion.

Option A is implementable, but it conflicts with "the most exact answer" and
should be chosen only if the product accepts lower answer quality and the
disclosure cost. Option E is the most transparent long-term design, but it is a
larger product and UI effort; Option F delivers most of its value inside T7.

## Implementation sketch

### T6 metadata (small change, new PR)

Add `planId` and `planPriority` to `MediaInsightRetrievalMatch`. The D1 candidate
query joins `businesses` and carries the business `accountId`; the answer path
resolves each candidate account's plan from its active subscription through
`AccountPlanResolver` and maps `priority` from `ENTITLEMENTS`. The denormalized
`accounts.plan_id` is not the source of truth for priority. A missing or unknown
plan is treated as Comunidad (priority 0), never as a paid plan.

### T7 policy and answer block

Create a pure policy module, for example
`domain/support/answer/plan-priority.ts`, with functions for Option F:

```text
selectHighlightedAlternatives(matches, { topK, maxPerPlan, minScore }) -> matches
highlightedBlock(matches, locale) -> string | null
```

The main answer keeps the T6 ranking and the evidence-only prompt. The
highlighted block runs after the answer is grounded: it selects paid candidates
that match the same product or category, orders them by plan priority and
relevance, and appends a labeled block. The prompt never sees the block as
organic evidence; the block is a deterministic template, not a model claim.

### Metrics and owner value

The highlighted block is only valuable if the owner can see its performance.
Extend the already planned stats matrix instead of creating a separate dashboard:

- `assistant_impression`: the business appeared in a main answer or in the
  highlighted block.
- `assistant_citation`: the business was used as evidence for the main answer.
- `assistant_click`: the user tapped `Ver negocio`, `Llamar` or `Cómo llegar` in
  the highlighted block.
- `assistant_query_category`: aggregate query category, with no user message or
  personal data stored.

Proposed tiering, aligned with `SPEC-memberships.md`:

- **Comunidad**: organic assistant impressions and citations for its own
  business, plus the existing carousel/directory stats.
- **Oficios & Servicios**: adds highlighted-block impressions and clicks.
- **Comercios & Catálogo**: adds assistant product/category detail and date-range
  exports.

The owner report shows, for example: "appeared in N assistant answers, X views,
Y clicks, Z calls". The community plan sees enough to understand the value; the
paid plans see the highlighted block and the detailed performance. This is the
conversion argument, not just a badge.

The existing stats plan lives in `docs/specs/SPEC-memberships.md` (tier matrix)
and `docs/specs/SPEC-business-directory.md` (counting rules); the assistant
metrics are a new source dimension on the same events and report, not a new
dashboard. No user content or PII is stored; only aggregate business events.

### Testing and measurement

- Unit tests for the highlighted selection, the threshold gate, the plan order,
  the per-plan cap, the label and a missing plan.
- Golden cases: community exact answer plus a paid weak alternative (block only
  if the alternative matches the product); paid exact answer; both exact; no
  relevant paid alternative; hidden or private media; plan upgrade and downgrade;
  an account with several businesses.
- Integration with real SQLite and commerce, trades and community insights.
- Metrics tests: one impression per shown business, one citation per evidence
  use, one click per CTA, and no event when the block is omitted.
- A/B test against the relevance-only baseline before enabling the block in
  production. Measure click-through, owner-reported value, answer accuracy on the
  golden set and complaint rate.
- Compare the chosen policy against the relevance-only baseline before enabling
  it in production.

## Implementation decisions still open

1. What is the success metric: highlighted-block click-through, owner-reported
   value, answer accuracy on the golden set, or upgrade conversion?
2. Do the assistant metrics ship with the first T7 release, or in a follow-up
   stats release? The recommendation is to define them now and ship them with the
   block.
3. When the main answer already cites a paid business, should the block show
   other paid alternatives or stay hidden unless they add a genuinely different
   option? The recommendation is to show them only when relevant.
4. Is the category fallback acceptable when no exact product match exists, or
   must the block require the same product? The recommendation is exact product
   first, category only when the business's own evidence supports the need.
5. Does the policy apply only to media evidence, or also to structured facts
   (hours, services, products) when T7 loads them? The block is media-first; the
   structured facts remain part of the main answer.

## References

- `packages/api/src/domain/plans/entitlements.ts` — plan limits, priority and
  carousel appearances.
- `packages/api/src/domain/plans/catalog.ts` — plan prices and names.
- `packages/api/src/domain/ads/ranking.ts` — existing paid priority on the ads
  carousel.
- `packages/api/src/domain/support/media/use-cases/retrieve-media-insights.ts` — T6
  relevance ranking.
- `packages/api/src/infrastructure/support/d1/d1-media-insight-candidates.ts` — T6
  visibility filters and candidate query.
- `packages/api/src/server/routers/support/index.ts` — current `support.chat`.
- `docs/specs/SPEC-support-media-context.md` — retrieval and T7 evidence pack.
- `docs/specs/SPEC-memberships.md` — stats availability by tier and plan policy.
- `docs/specs/SPEC-business-directory.md` — carousel/detail counting rules.
- `docs/specs/SPEC-owner-portal.md` — owner portal status and stats surface.
- `odd/tasks/support-media-context.md` — T7 task and feature log.
