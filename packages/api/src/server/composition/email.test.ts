import type { AccountNotifier } from "@aqui-suena/api/domain/accounts/account-notifier";
import { TemplateAccountNotifier } from "@aqui-suena/api/domain/accounts/template-account-notifier";
import { TemplateCfdiNotifier } from "@aqui-suena/api/domain/billing/invoices/ports/template-cfdi-notifier";
import { TemplateSubscriptionNotifier } from "@aqui-suena/api/domain/billing/subscriptions/ports/template-subscription-notifier";
import {
  createAccountNotifier,
  createCfdiNotifier,
  createEmailRenderer,
  createSubscriptionNotifier,
  emailBillingUrl,
} from "@aqui-suena/api/server/composition/email";
import { describe, expect, it } from "vitest";

const settings = {
  apiKey: "re_test_key",
  from: "onboarding@resend.dev",
  appUrl: "https://aqui-suena-staging.17labs.workers.dev",
};

describe("createSubscriptionNotifier", () => {
  it("returns undefined when no Resend API key is configured", () => {
    expect(createSubscriptionNotifier({ ...settings, apiKey: undefined })).toBeUndefined();
  });

  it("returns undefined when the API key is empty", () => {
    expect(createSubscriptionNotifier({ ...settings, apiKey: "" })).toBeUndefined();
  });

  it("builds a subscription notifier over Resend when a key is configured", () => {
    expect(createSubscriptionNotifier(settings)).toBeInstanceOf(TemplateSubscriptionNotifier);
  });
});

describe("createAccountNotifier", () => {
  it("returns undefined when no Resend API key is configured", () => {
    expect(createAccountNotifier({ ...settings, apiKey: undefined })).toBeUndefined();
  });

  it("builds an account notifier over Resend when a key is configured", () => {
    const notifier: AccountNotifier | undefined = createAccountNotifier(settings);

    expect(notifier).toBeInstanceOf(TemplateAccountNotifier);
  });

  it("points owner portal email links to /owner", () => {
    const rendered = createEmailRenderer(settings).render("welcome", "es-MX", {
      businessName: "Casa Rosa",
      recommendedPlan: "Comercios & Catálogo",
    });

    expect(rendered.html).toContain("https://aqui-suena-staging.17labs.workers.dev/owner");
    expect(rendered.html).not.toContain("/panel");
  });
});

describe("createCfdiNotifier", () => {
  it("returns undefined when no Resend API key is configured", () => {
    expect(createCfdiNotifier({ ...settings, apiKey: undefined })).toBeUndefined();
  });

  it("builds a CFDI notifier over Resend when a key is configured", () => {
    expect(createCfdiNotifier(settings)).toBeInstanceOf(TemplateCfdiNotifier);
  });
});

describe("emailBillingUrl", () => {
  it("builds the billing link from the configured app origin", () => {
    expect(emailBillingUrl("https://aqui-suena-staging.17labs.workers.dev")).toBe(
      "https://aqui-suena-staging.17labs.workers.dev/cuenta/suscripcion",
    );
  });

  it("falls back to a local origin instead of an unowned domain", () => {
    expect(emailBillingUrl(undefined)).toBe("http://localhost:3000/cuenta/suscripcion");
  });
});
