# SPEC: Authentication forms (login, signup, verification, password recovery)

Status: shared presentation and validation UI implemented on web and mobile. Web email/password login, signup and six-digit email verification are wired to Supabase through the shared session provider, with localized OTP email delivery through the Supabase Auth Send Email Hook; password recovery, social login and native session wiring remain provider seams.

Design source: `docs/designs/screens/{movil,tablet,web}/s04-menu-acceso-y-recuperacion-de-contrasena.md`.

## Scope

- Shared module `packages/ui/src/auth` with the responsive shell, tabs, social buttons, divider, labeled text fields, password field, submit button, alert, six-digit OTP input, success panel and legal notice.
- Login screen with idle, submitting, invalid-credentials and attempt-limit states.
- Register screen with email, password, confirmation, social entry points and legal notice.
- Verify-email screen with six digit slots, resend countdown, invalid-code and expired-code alerts.
- Password recovery: request form, sent-confirmation panel, reset form and password-updated panel.
- Web and mobile routes with the global shared header and the persistent player dock.

## Routes

| Purpose          | Web                 | Mobile              |
| ---------------- | ------------------- | ------------------- |
| Sign in          | `/login`            | `/login`            |
| Create account   | `/register`         | `/register`         |
| Verify email     | `/verify-email`     | `/verify-email`     |
| Forgot password  | `/forgot-password`  | `/forgot-password`  |
| Recovery sent    | `/recovery-sent`    | `/recovery-sent`    |
| Reset password   | `/reset-password`   | `/reset-password`   |
| Password updated | `/password-updated` | `/password-updated` |

The email address travels in the `email` query parameter between the register, verify, recovery-sent and reset steps. The header comes from the app chrome (`AppChrome` on web, `MobileAppHeader` on native); every route renders `PlayerDockLayout` with `PersistentPlayer`.

## Rules

- Validation is pure and tested: required email, email shape, minimum password length of 8, confirmation match and exactly six digits for the code. Errors appear after submit or blur and never block typing.
- Every field label and action label uses the shared fitted-text behavior, with a clamped minimum, so it shrinks instead of wrapping or overflowing at narrow widths and large system font scales.
- The Google and Facebook buttons center their badge plus label as one group, matching the `jc=center` row in the design. The label keeps 15 px because its fitted width is measured from the button, not from the label itself.
- Responsive composition: full-width phone layout and a centered card whose width follows the design per flow and breakpoint: login 460 px on tablet and 480 px on web; register 600 px on tablet and 480 px on web; verification and recovery 600 px on tablet and 560 px on web. The tablet register pairs email and password in one row. Cards size to their content, stay above the player dock and scroll when the viewport cannot fit them. Social buttons stack by default and use a two-column layout only in the designed error states.
- The auth shell constrains the player dock to the same 1440 px centered canvas as the shared header (390 px below the tablet breakpoint), so it keeps 24 px side margins on wide screens and 12 px below that. The same shell leaves 12 px below the player on wide screens and 16 px on tablet/mobile, plus the bottom safe-area inset on native.
- The card is vertically centered in the space between the header and the player dock, so the visible space above and below the card is the same at every breakpoint. When the content is taller than that space, the card starts at the top padding and the form scrolls; the top and bottom padding stay equal.
- The auth scroll area uses the shared scrollbar: on web it appears while hovering or scrolling and hides 900 ms after the interaction stops; on native it uses the native scrollbar handler with the same auto-hide behavior. The platform thumb stays at the right edge of the scroll area.
- Text blocks use Tamagui relative line heights (multipliers), never absolute numeric values; the numeric form multiplies the font size and inflates blocks such as the legal notice.
- The legal notice renders through the fitted-text engine as one line with a 12 px maximum and a 9 px minimum, so it fits a 390 px phone without wrapping or truncating the terms and privacy links across system font metrics.
- All user-facing copy ships in the es-MX and en dictionaries; the parity test guards both.
- The menu entry points navigate to the auth routes: "Tengo un negocio" opens `/register` and "Iniciar sesión" opens `/login` from the landing overlay, the shared header dialog and the phone menu screen.
- The auth forms do not fake an authenticated session. Submit handlers and social buttons are optional callbacks. Shared auth primitives stay provider-agnostic through the `AuthSessionClient` port and `AuthSessionProvider`/`useAuthSession` in `packages/ui/src/auth`.
- Web email/password login is wired through a browser Supabase client using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The provider restores the persisted session on mount, listens for auth state and token refresh changes, exposes loading/error state to the existing `LoginScreen` (`invalid-credentials` and `too-many-attempts`), and navigates to the landing page after a successful sign-in. Missing configuration leaves the app bootable with an unauthenticated session.
- Web signup calls Supabase `signUp` with email and password through `AuthSessionClient` and sends the active app locale (`es` or `en`) in `options.data.locale` user metadata so Auth hook emails can use the selected language. `RegisterScreen` exposes loading and mapped signup errors (`email-in-use`, `invalid-email`, `weak-password`, `too-many-attempts`, `unknown`). A signup that requires email confirmation navigates to `/verify-email?email=...`; a signup that returns an authenticated session registers its token and navigates to the landing page.
- Web email verification calls Supabase `verifyOtp` with `type: "email"` and the six-digit code, maps verification failures to the `invalid-code` and `expired` states of `VerifyEmailScreen`, registers the returned session and access token, and navigates to the landing page. Resending calls Supabase `resend` with `type: "signup"`, disables the resend action while in flight and restarts the existing countdown after a resend. The shared hook exposes signup, verification and resend loading/error state for reuse by native clients.
- Supabase Auth Send Email Hook: the API exposes `POST /webhooks/supabase/send-email`, verifies the Standard Webhooks signature (`webhook-id`, `webhook-timestamp` and `webhook-signature` over the raw body) against `SUPABASE_SEND_EMAIL_HOOK_SECRET`, accepts `signup` actions with a six-digit token, renders the branded `verify-email-otp` template in the user's locale (`es-MX` or `en`, defaulting to `es-MX`) and delivers through the existing Resend sender. Successful delivery returns `{}`; invalid signatures, payloads and unsupported actions return the hook error envelope `{error:{http_code,message}}`; delivery failures return a generic 500 without exposing transport details.
- Supabase project configuration for the six-digit code flow: email confirmation must be enabled with six-digit OTPs and a 600-second expiry. Enable the Send Email Hook in Authentication Hooks pointing to `<API origin>/webhooks/supabase/send-email` and store the dashboard signing secret (`v1,whsec_...`) as `SUPABASE_SEND_EMAIL_HOOK_SECRET` in Infisical and the API Worker. Once the hook is enabled, the API template supersedes the Supabase SMTP template for signup OTP delivery.
- The active access token is registered with the client-safe API client through `setApiAccessToken`, which attaches `Authorization: Bearer <token>` to tRPC queries and mutations while preserving unauthenticated calls without extra headers.
- Password recovery, social providers and the native Supabase storage adapter remain pending provider integrations; the local UI sequence callbacks stay in place until they are wired. The owner-portal create-account contract (birthdate, versioned terms acceptance and 18+ check) is not part of this web signup slice and remains pending.
- Terms and privacy links are rendered by the shared legal notice. Their destinations remain placeholders until those screens ship.
- Password visibility toggles between obscured and plain text on web and native, with localized accessible labels.
- Form inputs declare explicit numeric corner radii on native; the password field pins `rounded={0}` inside its rounded container (the wrapper owns the border), so Tamagui's native `Input` default never sends a string corner radius to `AndroidTextInput` and login and registration render on Android.

## Verification

Shared UI tests cover the primitives, validation rules, OTP behavior, countdown, resend restart/in-flight guard and every screen state; a native-input guard test renders login and registration with a Tamagui input double that rejects non-numeric corner radii, covering the Android `AndroidTextInput` crash. Web route helpers, auth destination helpers and mobile route adapters have unit tests; the mobile route tests assert that each route renders inside the player dock shell and navigates to the expected path. Shared session-provider tests cover initial session loading, auth-state updates, token registration/clearing, sign-in, signup, OTP verification and resend success/error states, locale forwarding, session application on verification, sign-out and missing-client fallback. Web Supabase adapter tests cover configuration trimming, session snapshots, sign-in/signup/verification/resend error mapping, signup locale metadata, returned sessions and auth method delegation; API client tests cover bearer headers on queries and mutations. API tests cover Standard Webhooks signature verification, the Send Email Hook endpoint contract, localized OTP template rendering, locale fallback, invalid signature/payload/action handling, delivery failure sanitization and Worker wiring.
