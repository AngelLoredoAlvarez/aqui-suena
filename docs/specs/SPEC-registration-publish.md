# Spec: registration-publish — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-31), uncommitted.** Adds the publish acceptance screen, the payment step for paid plans and the community published confirmation on web, tablet and mobile. The existing `billing.checkout.create` and `billing.payments.get` API procedures back the payment screen; persisting draft media to R2, `businesses.create` submission and the full owner billing views remain pending.

## Objective

Let an authenticated owner finish the registration flow from the new `Publicar` tab: review the legal terms, accept the age/ownership and terms/privacy declarations, continue to payment for paid plans (card, cash or SPEI) and reach the corresponding success confirmation. Success means the publish and payment screens follow the approved layouts and state rules for every view variant, the wiring from Flyer/Catalog reaches the acceptance screen, paid plans create checkouts through the existing billing API, and all new logic is covered by tests without changing the approved visual language.

## Scope

- Shared `BusinessPublishScreen` for the "Antes de publicar" acceptance step with the legal terms card, privacy summary link, age/ownership declaration and terms/privacy declaration, validation errors and the plan-dependent action (`Aceptar y publicar` for Community, `Aceptar y continuar al pago` for paid plans).
- Shared `BusinessPaymentScreen` for paid plans with plan summary, billing period, card/cash/SPEI method selector, card form validation and sanitization, method-specific notes and actions, submitting state and localized submit error.
- Shared `BusinessPaymentResultScreen` covering payment success, cash reference, SPEI CLABE, pending, card verification redirect, expired reference, declined card and refunded states, with copy, refresh ("Ya pagué, verificar"), retry, method change and view-business actions.
- Shared `BusinessPublishedScreen` for the Community published confirmation.
- Shared hook `useBusinessRegistrationPayment` and API client `@aqui-suena/api/client/billing` with a shared checkout contract, idempotency keys per method/plan/period, Conekta card tokenization helper (`tokenizeConektaCard`) and payment polling through `billing.payments.get`.
- Web and mobile routes `/owner/register/publish`, `/owner/register/payment` and `/owner/register/published`; guards redirect incomplete drafts and community plans away from payment; the `Publicar` tab unlocks after the last required step (Catalog for paid plans, Flyer for Community; Spot remains optional) and targets the publish route.
- Flyer submit for Community navigates to publish; Catalog publish actions (products, professional services, trade services/works) navigate to publish.
- es/en copy for every new label, state and validation error; responsive layouts and accessible controls consistent with the existing registration screens.
- Documentation and verification updates.

Out of scope: creating the business in D1 through `businesses.create`, persisting flyer/product/work photos and spot audio to R2, webhook-driven subscription verification UI, the full `/owner/billing` dashboard and plan downgrade screens, and applying migrations remotely.

## Requirements

- **S1 — Publish acceptance screen.** `BusinessPublishScreen` renders the "Antes de publicar" heading, Términos y Condiciones card with body copy and privacy summary action, the age/ownership declaration checkbox, the terms/privacy declaration card and the primary action. Both declarations are unchecked by default and required; submitting with either missing shows its localized error and does not emit `onSubmit`. The action label is `Aceptar y publicar` for Community and `Aceptar y continuar al pago` for Trades/Commerce. Legal link callbacks are optional so the route can wire them later.
- **S2 — Publish navigation and tab.** `businessRegistrationRoutes.publish` is `/owner/register/publish`; the existing `Publicar` tab is enabled and targets it once classification, details, plan and the last required step are complete (`flyer.ownsMedia` for Community; completed Catalog for paid plans; Spot stays optional). `businessRegistrationPublishRouteGuard` redirects incomplete drafts through the existing resume/catalog guard paths. Back maps publish to the matching catalog root (or Flyer without a classification), payment to publish, and published to Flyer.
- **S3 — Payment screen.** `BusinessPaymentScreen` renders the "Pagar plan" heading, plan summary with localized plan name, formatted amount and period, billing note ("Se cobra hoy y cada … Sin periodo de prueba."), accessible Tarjeta/Efectivo/SPEI chips, card form (number, name, expiry, CVV) with the secure-fields notice, method notes, localized validation errors, disabled/loading submit state and the method-specific action label (`Pagar [monto] MXN`, `Generar referencia`, `Generar CLABE SPEI`). Card number/expiry/CVV inputs sanitize and format as the user types; card validation checks required fields, digit length/Luhn, MM/YY expiry and 3–4 digit CVV.
- **S4 — Payment orchestration.** `useBusinessRegistrationPayment` tokenizes card input through the injected tokenizer, calls `billing.checkout.create` with plan, billing interval, method, customer name/phone and an idempotency key reused per method/plan/period and regenerated when the method changes or after reset. It exposes `payment`, `submitting`, `refreshing`, `error` (`submit` | `refresh`), `submit`, `refresh` and `reset`; `billing.payments.get` refreshes the current payment. The shared contract validates checkout input and payment responses.
- **S5 — Payment result and published screens.** `BusinessPaymentResultScreen` maps payment status/method to success, cash reference, SPEI reference, card verification redirect, pending, declined, expired or refunded states. Reference states show the reference/CLABE, amount, expiration, copy action when available and acknowledgment to pending; pending/reference states allow refresh, reference view and method change; declined/expired/refunded states allow retry or method switch; success shows plan/amount/method/folio, receipt email when present and the view-business action. `BusinessPublishedScreen` renders the Community confirmation with the view-business action.
- **S6 — Routes.** Web and mobile expose `/owner/register/publish`, `/owner/register/payment` and `/owner/register/published`. Publish renders after `businessRegistrationPublishRouteGuard` passes and submits to payment for paid plans or published for Community. Payment renders after `businessRegistrationPaymentRouteGuard` passes (community redirects to publish; incomplete paid drafts redirect through the catalog guard), wires the shared hook, tokenizes cards with the public Conekta key from the platform env and wires result actions (refresh, retry, method change, copy on web, next-action URL on web/native, view business). Published renders after `businessRegistrationPublishedRouteGuard` passes (paid plans redirect to payment) and returns to `/owner`.
- **S7 — Entry wiring.** Flyer submit navigates to publish for Community and to the matching catalog root for paid plans. Products, professional services and trade services/works publish actions navigate to the publish route. The Spot tab remains optional and does not block publish.
- **S8 — Copy and accessibility.** All new copy ships in es/en with parity; labels and headings use fitted components; controls expose button/link/checkbox roles, pressed/disabled states and alerts; responsive layouts match the existing shared screens.
- **S9 — Documentation and verification.** Update `SPEC-owner-portal.md`, `SPEC-memberships.md`, `README.md` and `CONSTRAINTS.md` with measurements; keep focused/full suites, coverage thresholds, typecheck, Biome, architecture, singletons, migration drift and web build green.

## Tech Stack

TypeScript strict, Valibot contracts, tRPC + Hono Worker API, existing Conekta payment backend, React + Tamagui shared UI, Next.js App Router web, Expo Router native, Vitest + Testing Library.

## Commands

```
UI tests:         pnpm --filter @aqui-suena/ui test
UI coverage:      pnpm --filter @aqui-suena/ui test:coverage
Web tests:        pnpm --filter web test
Web coverage:     pnpm --filter web test:coverage
Mobile tests:     pnpm --filter mobile test
Mobile coverage:  pnpm --filter mobile test:coverage
API tests:        pnpm --filter @aqui-suena/api test
Typecheck:        pnpm -r typecheck
Lint:             pnpm exec biome check .
Architecture:     pnpm arch
Singletons:       pnpm check:singletons
Web build:        STATIC_EXPORT=1 pnpm --filter web build
```

## Project Structure

```
packages/api/src/domain/billing/payments/contract.ts                     shared checkout/payment validation contract
packages/api/src/client/billing.ts                                       billing checkout/payment client
packages/ui/src/business-registration/publish.ts                         publish acceptance model
packages/ui/src/business-registration/payment.ts                         payment/card model and state helpers
packages/ui/src/business-registration/conekta-tokenizer.ts               client-side Conekta card tokenizer helper
packages/ui/src/business-registration/publish-navigation.ts              publish/payment/published route guards
packages/ui/src/business-registration/business-publish-screen.tsx        publish acceptance screen
packages/ui/src/business-registration/business-payment-screen.tsx        payment method/card form screen
packages/ui/src/business-registration/business-payment-result-screen.tsx payment result states
packages/ui/src/business-registration/business-published-screen.tsx      community published confirmation
packages/ui/src/business-registration/use-business-registration-payment.ts payment orchestration hook
apps/web/app/owner/register/publish/page.tsx                             web publish route
apps/web/app/owner/register/payment/page.tsx                             web payment route
apps/web/app/owner/register/published/page.tsx                           web published route
apps/mobile/app/owner/register/publish.tsx                               mobile publish route
apps/mobile/app/owner/register/payment.tsx                               mobile payment route
apps/mobile/app/owner/register/published.tsx                             mobile published route
docs/specs/SPEC-registration-publish.md                                  this spec
```

## Code Style

Keep models and guards pure and independent from screens; routes own draft guards, platform tokenization and navigation; screens emit typed submissions and render dictionary copy.

```ts
const errors = validateBusinessPublishAcceptance({ ageConfirmed, termsAccepted });
const requiresPayment = businessPublishRequiresPayment(planId);
const mode = businessPaymentResultMode(payment);
```

## Testing Strategy

- UI pure tests: acceptance validation, payment/card sanitization/validation/Luhn/expiry/idempotency/result modes, Conekta tokenizer success/error branches, route guards and tab/back navigation.
- UI grouped jsdom tests: publish screen copy/validation/privacy action, payment screen methods/validation/submission/error/loading, result screen reference/copy/pending/redirect/expired/declined/refunded/success states, published screen, hook tokenization/idempotency/error/refresh/reset flows.
- API: shared contract and client checkout/payment parsing, invalid input before fetch and malformed responses; existing billing router tests remain green with the shared checkout schema.
- Web/mobile route tests: guarded redirects, publish submit destinations, payment hook/form/result wiring, card tokenizer public key handoff, external verification URL, view-business navigation and loading/empty branches.
- Full checks: full suites and coverage thresholds, typecheck, Biome, architecture, singletons, migration drift and measured static build.

## Boundaries

- Always: validate checkout input with Valibot; derive prices/plan names from the shared plan catalog; keep card data out of our API (tokenize directly with Conekta); require both publish declarations before submitting; keep copy in es/en; reuse existing shared screens, buttons, fields, chips, alerts and layouts; capture RED tests before implementation where the behavior is new.
- Ask first: changing plan prices or billing rules, adding real business submission/media persistence in this slice, changing the approved payment layout (including adding a recurring-charge checkbox not present in the design), or switching payment providers.
- Never: store card numbers/CVV in API state or logs, fake payment success, lower coverage thresholds, add stubs/TODOs/suppressions, or apply migrations remotely without instruction.

## Success Criteria

- The `Publicar` tab unlocks after the last required registration step and opens the acceptance screen; both declarations are required and Community continues to the published confirmation while paid plans continue to payment.
- Paid plans can select card/cash/SPEI, validate and tokenize card data, create a checkout through the existing billing API with idempotent retries, and see the matching reference/pending/success/declined/expired outcome with refresh and retry actions.
- Guards, deterministic back paths and route wiring prevent skipping prerequisites; existing tests remain green and coverage thresholds pass.
- Focused and full suites, typecheck, Biome, architecture, singletons, migration drift and measured static build pass.

## Open Questions

- Actual business submission (`businesses.create` from the draft), R2 persistence for flyer/product/work media and the `/owner/billing` dashboard remain separate slices.
- The approved design does not render the recurring-charge authorization checkbox required by `SPEC-memberships.md`; the payment summary discloses the recurring amount and period, and the formal authorization control waits for a design update or explicit approval.
