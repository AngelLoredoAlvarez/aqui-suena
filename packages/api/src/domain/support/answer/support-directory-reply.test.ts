import { renderDirectoryReply } from "@aqui-suena/api/domain/support/answer/support-directory-reply";
import type { SupportDirectoryEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import { describe, expect, it } from "vitest";

function hour(
  day: number,
  openMinute: number,
  closeMinute: number,
): SupportDirectoryEntry["hours"][number] {
  return {
    id: `hour-${day}-${openMinute}`,
    businessId: "biz-open",
    day,
    openMinute,
    closeMinute,
  };
}

function entry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-open",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [hour(1, 540, 900)],
    currentLocalTime: "2026-12-05 12:00",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    ...overrides,
  };
}

describe("renderDirectoryReply", () => {
  it("renders open businesses with one bullet and labeled fields", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry()], totalOpen: 1 },
    });

    expect(reply).toBe(
      "Estos negocios están abiertos ahora:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | Horarios: Abre hasta las 3:00 PM",
    );
  });

  it("renders open businesses in English", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1 },
    });

    expect(reply).toBe(
      "These businesses are open now:\n\n" +
        "‣ Tacos El Profe | Address: Calle Reforma 10 | Phone: +525512345678 | Hours: Open until 3:00 PM",
    );
  });

  it("puts the requested day in the intro and only its range per business", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toBe(
      "Horarios del domingo:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | Horarios: 9:00 AM–3:00 PM",
    );
  });

  it("groups consecutive days with the same schedule in a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [
              hour(1, 540, 900),
              hour(2, 540, 900),
              hour(3, 540, 900),
              hour(4, 540, 900),
              hour(5, 540, 900),
              hour(6, 600, 840),
            ],
          }),
        ],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toBe(
      "Directorio de negocios:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | " +
        "Horarios: lun–vie 9:00 AM–3:00 PM; sáb 10:00 AM–2:00 PM; cerrado dom",
    );
  });

  it("groups consecutive days without hours as closed in a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(2, 540, 900)] })],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Horarios: mar 9:00 AM–3:00 PM; cerrado dom–lun, mié–sáb");
  });

  it("localizes closed days in English", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [
          entry({
            hours: [1, 2, 3, 4, 5, 6].map((day) => hour(day, 540, 1080)),
          }),
        ],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Hours: Mon–Sat 9:00 AM–6:00 PM; closed Sun");
  });

  it("joins multiple ranges of the same day", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 780), hour(0, 960, 1200)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–1:00 PM y 4:00 PM–8:00 PM");
  });

  it("joins three ranges with commas and a final y", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 540, 660), hour(0, 780, 900), hour(0, 1020, 1140)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–11:00 AM, 1:00 PM–3:00 PM y 5:00 PM–7:00 PM");
  });

  it("joins four ranges with commas and a final y", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 480, 600), hour(0, 720, 840), hour(0, 960, 1080), hour(0, 1200, 1320)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain(
      "Horarios: 8:00 AM–10:00 AM, 12:00 PM–2:00 PM, 4:00 PM–6:00 PM y 8:00 PM–10:00 PM",
    );
  });

  it("uses the Oxford comma for three English ranges", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 540, 660), hour(0, 780, 900), hour(0, 1020, 1140)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Hours: 9:00 AM–11:00 AM, 1:00 PM–3:00 PM, and 5:00 PM–7:00 PM");
  });

  it("formats noon and midnight in 12-hour time", () => {
    const midday = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 0, 720)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(midday).toContain("Horarios: 12:00 AM–12:00 PM");

    const midnightClose = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry({ closesAt: "00:00" })], totalOpen: 1 },
    });

    expect(midnightClose).toContain("Abre hasta las 12:00 AM");
  });

  it("keeps only the requested day when the entry carries the full week", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [1, 2, 3, 4, 5, 6].map((day) => hour(day, 540, 1080)),
          }),
        ],
        totalOpen: 1,
        requestedDay: 2,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–6:00 PM");
    expect(reply).not.toContain(" y 9:00 AM–6:00 PM y ");
  });

  it("renders a product filter miss with the requested day", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 0,
        productFilterMiss: true,
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(reply).toContain(
      'No encontré negocios que vendan "tacos". Estos negocios tienen horario el domingo:',
    );
  });

  it("renders a product filter miss without a day as open alternatives", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1, productFilterMiss: true },
      productQuery: { terms: ["pizza"], categories: [] },
    });

    expect(reply).toContain(
      'I couldn\'t find businesses selling "pizza". These businesses are open now:',
    );
  });

  it("renders a product filter miss for a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ openNow: false })],
        totalOpen: 1,
        listing: true,
        productFilterMiss: true,
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(reply).toContain(
      'No encontré negocios que vendan "tacos". Este es el directorio de negocios:',
    );
  });

  it("discloses businesses omitted by the evidence limit", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 4,
        listing: true,
      },
    });

    expect(reply.endsWith("\n\nHay 3 negocios más en el directorio.")).toBe(true);
  });

  it("uses the singular overflow note", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 2,
        listing: true,
      },
    });

    expect(reply.endsWith("\n\nHay 1 negocio más en el directorio.")).toBe(true);
  });

  it("uses the open-now overflow note", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 3 },
    });

    expect(reply.endsWith("\n\nThere are 2 more open businesses.")).toBe(true);
  });

  it("omits a missing address and phone", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            businessAddress: null,
            businessPhone: null,
            businessCategory: "trades",
          }),
        ],
        totalOpen: 1,
      },
    });

    expect(reply).toBe(
      "Estos negocios están abiertos ahora:\n\n‣ Tacos El Profe | Horarios: Abre hasta las 3:00 PM",
    );
  });

  it("renders a placeholder when a listed business has no hours", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [] })],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Horarios: no disponible");
  });

  it("keeps the rendered text unchanged after the reply formatter", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry(),
          entry({
            businessId: "biz-loncheria",
            businessName: "Lonchería Sofía",
            businessAddress: "Calle Morelos #45",
          }),
        ],
        totalOpen: 4,
        listing: true,
      },
    });

    expect(formatSupportReply(reply)).toBe(reply);
  });
});
