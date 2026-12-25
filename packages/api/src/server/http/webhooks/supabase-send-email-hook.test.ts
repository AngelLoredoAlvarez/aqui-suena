import { createHmac, randomBytes } from "node:crypto";
import type { EmailMessage, EmailSender } from "@aqui-suena/api/domain/email/email";
import { createEmailTemplateRenderer } from "@aqui-suena/api/infrastructure/email/email-template-renderer";
import {
  createSupabaseSendEmailHookHandler,
  handleSupabaseSendEmailHook,
  type SupabaseSendEmailHookDependencies,
} from "@aqui-suena/api/server/http/webhooks/supabase-send-email-hook";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-16T12:00:00Z");
const SECRET_BYTES = randomBytes(32);
const SECRET = `v1,whsec_${SECRET_BYTES.toString("base64")}`;
const WEBHOOK_ID = "msg_123";
const TIMESTAMP = String(Math.floor(NOW.getTime() / 1000));

const renderer = createEmailTemplateRenderer({
  appUrl: "https://aqui-suena-staging.17labs.workers.dev",
  supportEmail: "soporte@aquisuena.mx",
  billingPath: "/cuenta/suscripcion",
  ownerPortalPath: "/panel",
});

function payload(
  overrides: { locale?: string; action?: string; token?: string; email?: string } = {},
): string {
  return JSON.stringify({
    metadata: {
      uuid: "evt-1",
      time: NOW.toISOString(),
      name: "send-email",
    },
    user: {
      id: "user-1",
      email: overrides.email ?? "hola@example.com",
      user_metadata: overrides.locale === undefined ? {} : { locale: overrides.locale },
    },
    email_data: {
      token: overrides.token ?? "123456",
      token_hash: "token-hash",
      redirect_to: "",
      email_action_type: overrides.action ?? "signup",
      site_url: "https://aqui-suena-staging.17labs.workers.dev",
      token_new: "",
      token_hash_new: "",
      old_email: "",
      old_phone: "",
      provider: "",
      factor_type: "",
    },
  });
}

function sign(body: string): string {
  return `v1,${createHmac("sha256", SECRET_BYTES)
    .update(`${WEBHOOK_ID}.${TIMESTAMP}.${body}`)
    .digest("base64")}`;
}

function setup(body: string, overrides: Partial<SupabaseSendEmailHookDependencies> = {}) {
  const sent: EmailMessage[] = [];
  const errors: string[] = [];

  const sender: EmailSender = {
    async send(message) {
      sent.push(message);
    },
  };

  const deps: SupabaseSendEmailHookDependencies = {
    secret: SECRET,
    sender,
    renderer,
    now: () => NOW,
    onError: (message) => errors.push(message),
    ...overrides,
  };

  const headers = {
    id: WEBHOOK_ID,
    timestamp: TIMESTAMP,
    signature: sign(body),
  };

  return { sent, errors, deps, headers };
}

describe("handleSupabaseSendEmailHook", () => {
  it("sends the localized branded signup OTP email", async () => {
    const body = payload({ locale: "en", token: "654321" });
    const { sent, deps, headers } = setup(body);

    const result = await handleSupabaseSendEmailHook(body, headers, deps);

    expect(result).toEqual({ status: 200, body: {} });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("hola@example.com");
    expect(sent[0]?.subject).toBe("Verify your email address");
    expect(sent[0]?.html).toContain("654321");
    expect(sent[0]?.html).toContain("10 minutes");
    expect(sent[0]?.html).toContain("Aquí Suena");
    expect(sent[0]?.html).not.toContain("{{ .Token }}");
  });

  it("sends Spanish by default when the user locale is missing or unknown", async () => {
    for (const locale of [undefined, "fr", "es"]) {
      const body = payload({ locale, token: "123456" });
      const { sent, deps, headers } = setup(body);

      const result = await handleSupabaseSendEmailHook(body, headers, deps);

      expect(result.status).toBe(200);
      expect(sent[0]?.subject).toBe("Verifica tu correo electrónico");
      expect(sent[0]?.html).toContain("10 minutos");
      expect(sent[0]?.html).toContain("123456");
    }
  });

  it("rejects an invalid signature without sending", async () => {
    const body = payload();
    const { sent, deps, headers } = setup(body, {});
    headers.signature = "v1,invalid";

    const result = await handleSupabaseSendEmailHook(body, headers, deps);

    expect(result).toEqual({
      status: 401,
      body: { error: { http_code: 401, message: "Invalid signature" } },
    });
    expect(sent).toHaveLength(0);
  });

  it.each(["not json", JSON.stringify({}), payload({ email: "" }), payload({ token: "" })])(
    "rejects invalid payload %j",
    async (body) => {
      const { sent, deps, headers } = setup(body);

      const result = await handleSupabaseSendEmailHook(body, headers, deps);

      expect(result).toEqual({
        status: 400,
        body: { error: { http_code: 400, message: "Invalid payload" } },
      });
      expect(sent).toHaveLength(0);
    },
  );

  it("sends the localized branded password recovery OTP email", async () => {
    const body = payload({ action: "recovery", locale: "en", token: "654321" });
    const { sent, deps, headers } = setup(body);

    const result = await handleSupabaseSendEmailHook(body, headers, deps);

    expect(result).toEqual({ status: 200, body: {} });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("hola@example.com");
    expect(sent[0]?.subject).toBe("Reset your password — Aquí Suena");
    expect(sent[0]?.html).toContain("654321");
    expect(sent[0]?.html).toContain("10 minutes");
    expect(sent[0]?.html).toContain("works only once");
    expect(sent[0]?.html).toContain("Aquí Suena");
    expect(sent[0]?.html).not.toContain("{{ .Token }}");
  });

  it("sends recovery email in Spanish by default when the user locale is missing or unknown", async () => {
    for (const locale of [undefined, "fr", "es"]) {
      const body = payload({ action: "recovery", locale, token: "123456" });
      const { sent, deps, headers } = setup(body);

      const result = await handleSupabaseSendEmailHook(body, headers, deps);

      expect(result.status).toBe(200);
      expect(sent[0]?.subject).toBe("Restablece tu contraseña — Aquí Suena");
      expect(sent[0]?.html).toContain("10 minutos");
      expect(sent[0]?.html).toContain("solo funciona una vez");
      expect(sent[0]?.html).toContain("123456");
    }
  });

  it("rejects unsupported email actions without sending", async () => {
    const body = payload({ action: "invite" });
    const { sent, deps, headers } = setup(body);

    const result = await handleSupabaseSendEmailHook(body, headers, deps);

    expect(result).toEqual({
      status: 400,
      body: { error: { http_code: 400, message: "Unsupported email action" } },
    });
    expect(sent).toHaveLength(0);
  });

  it("returns a generic failure and logs when delivery fails", async () => {
    for (const action of ["signup", "recovery"]) {
      const body = payload({ action });

      const { errors, deps, headers } = setup(body, {
        sender: {
          async send() {
            throw new Error("Resend API error 500: internal details");
          },
        },
      });

      const result = await handleSupabaseSendEmailHook(body, headers, deps);

      expect(result).toEqual({
        status: 500,
        body: { error: { http_code: 500, message: "Email delivery failed" } },
      });
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain("Resend API error 500");
    }
  });
});

describe("createSupabaseSendEmailHookHandler", () => {
  it("returns the hook error envelope for an oversized body", async () => {
    const { deps } = setup(payload());
    const app = new Hono();
    app.post("/hook", createSupabaseSendEmailHookHandler(deps));

    const response = await app.request("https://api.test/hook", {
      method: "POST",
      headers: { "content-length": "1000001" },
    });

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: { http_code: 413, message: "Payload too large" },
    });
  });

  it("forwards signed requests and returns an empty JSON body", async () => {
    for (const action of ["signup", "recovery"]) {
      const body = payload({ action, locale: "en" });
      const { sent, deps } = setup(body);
      const app = new Hono();
      app.post("/hook", createSupabaseSendEmailHookHandler(deps));

      const response = await app.request("https://api.test/hook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "webhook-id": WEBHOOK_ID,
          "webhook-timestamp": TIMESTAMP,
          "webhook-signature": sign(body),
        },
        body,
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({});
      expect(sent).toHaveLength(1);
    }
  });
});
