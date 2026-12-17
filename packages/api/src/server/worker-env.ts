export interface WorkerEnv {
  ALLOWED_ORIGINS?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_JWKS_URL?: string;
  /** Supabase Auth Send Email Hook signing secret (`v1,whsec_...`). */
  SUPABASE_SEND_EMAIL_HOOK_SECRET?: string;
  aqui_suena_db: D1Database;
  AI: Ai;
  /** Flagship binding; absent when the Worker has no Flagship app attached. */
  FLAGS?: Flagship;
  /** Fail-closed fallback when the Flagship binding is absent or fails. */
  MEDIA_CONTEXT_ENABLED?: string;
  /** Optional learned-variant lexicon flag fallback; disabled unless explicitly enabled. */
  SUPPORT_LEARNED_VARIANTS_ENABLED?: string;
  /**
   * AI budget switch. Missing or anything other than "true" disables every AI
   * call (fail-closed), independent of the product feature flags.
   */
  AI_ENABLED?: string;
  /** Hard daily neuron budget; required when `AI_ENABLED` is true. */
  AI_DAILY_NEURON_BUDGET?: string;
  /** Hard monthly neuron budget; required when `AI_ENABLED` is true. */
  AI_MONTHLY_NEURON_BUDGET?: string;
  /** `block` (default) stops at the daily budget; `allow` bills paid overage. */
  AI_OVERAGE_MODE?: string;
  /** Set when the [[vectorize]] binding is enabled in wrangler.toml. */
  PLAN_VECTORS?: VectorizeIndex;
  /** Optional AI Gateway id; when set, Workers AI calls route through it. */
  AI_GATEWAY_ID?: string;
  OPENAI_API_KEY?: string;
  /** Required to call POST /admin/seed-vectors. */
  ADMIN_TOKEN?: string;
  /** Cloudflare [[ratelimits]] binding; caps requests per client IP. */
  RATE_LIMITER?: RateLimit;
  /**
   * Base URL that serves the owned harness files (`/test-streams/*.m4a`).
   * Required by POST /admin/seed-stations so a dev localhost URL is never
   * written to a deployed database.
   */
  STREAM_BASE_URL?: string;
  /**
   * R2 (S3-compatible) credentials for media storage. When all three are
   * absent media is reported as unconfigured; a partial set is a configuration
   * error (logged, still unconfigured). The Worker never uses a fake.
   */
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  R2_ENDPOINT?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  /** Origin every transactional-email link points at. */
  EMAIL_APP_URL?: string;
  /** Support address in the email footer; defaults to the sender. */
  EMAIL_SUPPORT_ADDRESS?: string;
  /** Facturama sandbox/production credentials and emitter fiscal settings. */
  FACTURAMA_USER?: string;
  FACTURAMA_PASSWORD?: string;
  FACTURAMA_BASE_URL?: string;
  FACTURAMA_MODE?: string;
  FACTURAMA_EXPEDITION_PLACE?: string;
  FACTURAMA_IVA_RATE?: string;
  FACTURAMA_PRODUCT_CODE?: string;
  FACTURAMA_UNIT_CODE?: string;
  FACTURAMA_SERIES?: string;
  FACTURAMA_ISSUER_RFC?: string;
  FACTURAMA_ISSUER_NAME?: string;
  FACTURAMA_ISSUER_FISCAL_REGIME?: string;
  CONEKTA_PRIVATE_KEY?: string;
  CONEKTA_PUBLIC_KEY?: string;
  CONEKTA_WEBHOOK_PUBLIC_KEY?: string;
  CONEKTA_BASE_URL?: string;
  CONEKTA_LIVEMODE?: string;
}
