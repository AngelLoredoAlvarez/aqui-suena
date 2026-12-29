import {
  EMAIL_LOCALES,
  EMAIL_TEMPLATE_IDS,
  type EmailTemplateVars,
} from "@aqui-suena/api/domain/email/email-template";
import { createEmailTemplateRenderer } from "@aqui-suena/api/infrastructure/email/email-template-renderer";
import { describe, expect, it } from "vitest";

const baseVars: EmailTemplateVars = {
  planName: "Oficios & Servicios",
  graceEnd: "15 de marzo de 2026",
  renewalDate: "15 de marzo de 2026",
  activeUntil: "31 de marzo de 2026",
  paidAt: "1 de marzo de 2026",
  issuedAt: "2 de marzo de 2026",
  amount: "$49.00 MXN",
  period: "Mensual",
  expiresIn: "24 horas",
  paymentId: "pay_8F2K91XQ",
  invoiceId: "A-000123",
  businessName: "Panadería La Espiga",
  recommendedPlan: "Comercios & Catálogo",
  verifyUrl: "https://aquisuena.mx/verificar?token=abc123",
  token: "123456",
  downloadUrl: "https://aquisuena.mx/cuenta/facturas/A-000123",
  method: "Efectivo",
  reference: "1234567890",
  expiresAt: "26 de noviembre de 2026",
  actionUrl: "https://aquisuena.mx/cuenta/suscripcion",
};

const renderer = createEmailTemplateRenderer({
  appUrl: "https://aquisuena.mx",
  supportEmail: "soporte@aquisuena.mx",
  billingPath: "/cuenta/suscripcion",
  ownerPortalPath: "/owner",
});

describe("createEmailTemplateRenderer", () => {
  it.each([...EMAIL_TEMPLATE_IDS])("renders %s in every locale", (id) => {
    for (const locale of EMAIL_LOCALES) {
      const email = renderer.render(id, locale, baseVars);

      expect(email.subject.length).toBeGreaterThan(0);
      expect(email.html).toContain(`<html lang="${locale}">`);
    }
  });

  it("renders the downgrade subject in the requested locale", () => {
    expect(renderer.render("downgrade", "es-MX", baseVars).subject).toBe(
      "Tu plan ha sido degradado",
    );
    expect(renderer.render("downgrade", "en", baseVars).subject).toBe(
      "Your plan has been downgraded",
    );
  });

  it("interpolates template variables into the body", () => {
    const email = renderer.render("downgrade", "es-MX", baseVars);

    expect(email.html).toContain("Oficios &amp; Servicios");
  });

  it("derives account links from the configured app url", () => {
    const email = renderer.render("downgrade", "es-MX", baseVars);

    expect(email.html).toContain("https://aquisuena.mx/cuenta/suscripcion");
  });

  it("renders the localized OTP email with the code", () => {
    const es = renderer.render("verify-email-otp", "es-MX", { token: "123456" });
    const en = renderer.render("verify-email-otp", "en", { token: "123456" });

    expect(es.subject).toBe("Verifica tu correo electrónico");
    expect(es.html).toContain("123456");
    expect(es.html).toContain("10 minutos");
    expect(en.subject).toBe("Verify your email address");
    expect(en.html).toContain("123456");
    expect(en.html).toContain("10 minutes");
  });

  it("renders the localized password recovery OTP email with the code", () => {
    const es = renderer.render("recovery-otp", "es-MX", { token: "123456" });
    const en = renderer.render("recovery-otp", "en", { token: "123456" });

    expect(es.subject).toBe("Restablece tu contraseña — Aquí Suena");
    expect(es.html).toContain("123456");
    expect(es.html).toContain("10 minutos");
    expect(es.html).toContain("solo funciona una vez");
    expect(en.subject).toBe("Reset your password — Aquí Suena");
    expect(en.html).toContain("123456");
    expect(en.html).toContain("10 minutes");
    expect(en.html).toContain("works only once");
  });

  it("renders the localized onboarding reminder with the owner portal CTA", () => {
    const es = renderer.render("onboarding-reminder", "es-MX", baseVars);
    const en = renderer.render("onboarding-reminder", "en", baseVars);

    expect(es.subject).toBe("Tu negocio aún no está en Aquí Suena");
    expect(es.html).toContain("https://aquisuena.mx/owner");
    expect(es.html).toContain("Registrar mi negocio");
    expect(es.html).toContain("plan Comunidad es gratis");
    expect(en.subject).toBe("Your business isn't on Aquí Suena yet");
    expect(en.html).toContain("https://aquisuena.mx/owner");
    expect(en.html).toContain("Register my business");
    expect(en.html).toContain("Comunidad plan is free");
  });

  it("renders summary rows for receipt templates", () => {
    const email = renderer.render("receipt", "es-MX", baseVars);

    expect(email.html).toContain("$49.00 MXN");
    expect(email.html).toContain("pay_8F2K91XQ");
  });

  it("escapes html in user-provided values", () => {
    const email = renderer.render("welcome", "es-MX", {
      ...baseVars,
      businessName: "A <b>B</b>",
    });

    expect(email.html).toContain("A &lt;b&gt;B&lt;/b&gt;");
    expect(email.html).not.toContain("<b>B</b>");
  });

  it("throws when a required variable is missing", () => {
    expect(() => renderer.render("downgrade", "es-MX", {})).toThrow(
      /missing email template variable/i,
    );
  });
});
