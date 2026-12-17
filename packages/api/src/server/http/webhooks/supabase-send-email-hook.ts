import type { EmailSender } from "@aqui-suena/api/domain/email/email";
import type {
  EmailLocale,
  EmailTemplateRenderer,
} from "@aqui-suena/api/domain/email/email-template";
import type { StandardWebhookHeaders } from "@aqui-suena/api/infrastructure/email/standard-webhooks";
import { verifyStandardWebhook } from "@aqui-suena/api/infrastructure/email/standard-webhooks";
import {
  isWebhookBodyTooLarge,
  MAX_WEBHOOK_BODY_BYTES,
} from "@aqui-suena/api/server/http/webhooks/body";
import type { Handler } from "hono";

export type SupabaseSendEmailHookDependencies = {
  readonly secret: string;
  readonly sender: EmailSender;
  readonly renderer: EmailTemplateRenderer;
  readonly now?: () => Date;
  readonly onError?: (message: string) => void;
};

export type SupabaseSendEmailHookBody =
  | Record<string, never>
  | {
      readonly error: {
        readonly http_code: number;
        readonly message: string;
      };
    };

export type SupabaseSendEmailHookResult = {
  readonly status: 200 | 400 | 401 | 413 | 500;
  readonly body: SupabaseSendEmailHookBody;
};

type SupportedEmailAction = "signup" | "recovery";

type ParsedPayload =
  | {
      readonly kind: "ok";
      readonly action: SupportedEmailAction;
      readonly to: string;
      readonly token: string;
      readonly locale: EmailLocale;
    }
  | { readonly kind: "invalid" }
  | { readonly kind: "unsupported"; readonly action: string };

function objectValue(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringField(value: Record<string, unknown>, key: string): string | null {
  const field = value[key];

  if (typeof field !== "string") {
    return null;
  }

  const trimmed = field.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function localeFromMetadata(metadata: Record<string, unknown> | null): EmailLocale {
  const raw = metadata?.locale;

  if (typeof raw !== "string") {
    return "es-MX";
  }

  const normalized = raw.trim().toLowerCase();

  return normalized === "en" || normalized === "en-us" ? "en" : "es-MX";
}

function parsePayload(rawBody: string): ParsedPayload {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { kind: "invalid" };
  }

  const root = objectValue(parsed);
  const user = root === null ? null : objectValue(root.user);
  const emailData = root === null ? null : objectValue(root.email_data);

  if (user === null || emailData === null) {
    return { kind: "invalid" };
  }

  const to = stringField(user, "email");
  const token = stringField(emailData, "token");
  const action = stringField(emailData, "email_action_type");

  if (to === null || token === null || action === null) {
    return { kind: "invalid" };
  }

  const normalizedAction = action.toLowerCase();

  if (normalizedAction !== "signup" && normalizedAction !== "recovery") {
    return { kind: "unsupported", action };
  }

  return {
    kind: "ok",
    action: normalizedAction,
    to,
    token,
    locale: localeFromMetadata(objectValue(user.user_metadata)),
  };
}

function hookError(status: 400 | 401 | 413 | 500, message: string): SupabaseSendEmailHookResult {
  return {
    status,
    body: { error: { http_code: status, message } },
  };
}

export async function handleSupabaseSendEmailHook(
  rawBody: string,
  headers: StandardWebhookHeaders,
  deps: SupabaseSendEmailHookDependencies,
): Promise<SupabaseSendEmailHookResult> {
  const valid = await verifyStandardWebhook({
    rawBody,
    headers,
    secret: deps.secret,
    now: deps.now,
  });

  if (!valid) {
    deps.onError?.("Supabase send email hook: invalid signature");
    return hookError(401, "Invalid signature");
  }

  const payload = parsePayload(rawBody);

  if (payload.kind === "invalid") {
    deps.onError?.("Supabase send email hook: invalid payload");
    return hookError(400, "Invalid payload");
  }

  if (payload.kind === "unsupported") {
    deps.onError?.(`Supabase send email hook: unsupported action ${payload.action}`);
    return hookError(400, "Unsupported email action");
  }

  try {
    const templateId =
      payload.action === "signup" ? ("verify-email-otp" as const) : ("recovery-otp" as const);

    const rendered = deps.renderer.render(templateId, payload.locale, {
      token: payload.token,
    });

    await deps.sender.send({
      to: payload.to,
      subject: rendered.subject,
      html: rendered.html,
    });

    return { status: 200, body: {} };
  } catch (error) {
    deps.onError?.(
      `Supabase send email hook failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    return hookError(500, "Email delivery failed");
  }
}

export function createSupabaseSendEmailHookHandler(
  deps: SupabaseSendEmailHookDependencies,
): Handler {
  return async (context) => {
    if (isWebhookBodyTooLarge(context.req.header("content-length"))) {
      return context.json(hookError(413, "Payload too large").body, 413);
    }

    const rawBody = await context.req.text();

    if (rawBody.length > MAX_WEBHOOK_BODY_BYTES) {
      return context.json(hookError(413, "Payload too large").body, 413);
    }

    const result = await handleSupabaseSendEmailHook(
      rawBody,
      {
        id: context.req.header("webhook-id"),
        timestamp: context.req.header("webhook-timestamp"),
        signature: context.req.header("webhook-signature"),
      },
      deps,
    );

    return context.json(result.body, result.status);
  };
}
