import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import { describe, expect, it } from "vitest";

describe("formatSupportReply", () => {
  it("normalizes unordered markers to a bullet", () => {
    expect(formatSupportReply("- Uno\n* Dos\n+ Tres")).toBe("• Uno\n• Dos\n• Tres");
    expect(formatSupportReply("• Uno")).toBe("• Uno");
  });

  it("keeps ordered markers and normalizes parenthesis markers", () => {
    expect(formatSupportReply("1. Uno\n2) Dos\n10) Diez")).toBe("1. Uno\n2. Dos\n10. Diez");
  });

  it("splits inline unordered items into separate lines", () => {
    expect(formatSupportReply("Opciones: - Uno - Dos")).toBe("Opciones:\n\n• Uno\n• Dos");
  });

  it("splits inline ordered items into separate lines", () => {
    expect(formatSupportReply("Elige: 1) Uno 2) Dos")).toBe("Elige:\n\n1. Uno\n2. Dos");
  });

  it("preserves business list markers and fields", () => {
    expect(formatSupportReply("Opciones:\n‣ Uno | Dirección: Calle 1\n‣ Dos")).toBe(
      "Opciones:\n\n‣ Uno | Dirección: Calle 1\n‣ Dos",
    );
  });

  it("preserves featured business markers and fields", () => {
    expect(
      formatSupportReply(
        "Otras opciones destacadas:\n★ Napoli | Pizza | Dirección: Calle 1 | Destacado",
      ),
    ).toBe("Otras opciones destacadas:\n\n★ Napoli | Pizza | Dirección: Calle 1 | Destacado");
  });

  it("does not split inline markers inside a featured line", () => {
    expect(formatSupportReply("★ Napoli | Pizza - promo | Destacado")).toBe(
      "★ Napoli | Pizza - promo | Destacado",
    );
  });

  it("splits inline business items into separate lines", () => {
    expect(formatSupportReply("Opciones: ‣ Uno ‣ Dos")).toBe("Opciones:\n\n‣ Uno\n‣ Dos");
  });

  it("strips markdown markers while keeping the text", () => {
    expect(formatSupportReply("## Título\n**Importante** y *claro* con `código`\n> cita")).toBe(
      "Título\n\nImportante y claro con código\ncita",
    );
  });

  it("separates a heading from the following paragraph", () => {
    expect(formatSupportReply("# Encabezado\nTexto")).toBe("Encabezado\n\nTexto");
  });

  it("collapses blank lines and removes blanks between list items", () => {
    expect(formatSupportReply("Uno\n\n\n\nDos")).toBe("Uno\n\nDos");
    expect(formatSupportReply("• Uno\n\n• Dos")).toBe("• Uno\n• Dos");
  });

  it("keeps one blank line between a paragraph and a list", () => {
    expect(formatSupportReply("Opciones:\n• Uno\n• Dos")).toBe("Opciones:\n\n• Uno\n• Dos");
    expect(formatSupportReply("1. Uno\n2. Dos\nFin")).toBe("1. Uno\n2. Dos\n\nFin");
  });

  it("normalizes line endings and trailing spaces", () => {
    expect(formatSupportReply("Uno  \r\nDos\r\n")).toBe("Uno\nDos");
  });

  it("does not split prose with decimals, dates or a single hyphen", () => {
    expect(formatSupportReply("Cuesta 2.50 y abre el 24/12.")).toBe("Cuesta 2.50 y abre el 24/12.");
    expect(formatSupportReply("Es una opción bien - conocida")).toBe(
      "Es una opción bien - conocida",
    );
  });

  it("formats the highlighted block title and bullets", () => {
    expect(
      formatSupportReply(
        "\n\nOtras opciones destacadas:\n- Casa Rosa · Tacos · Destacado\n- Napoli · Pizza · Destacado",
      ),
    ).toBe(
      "Otras opciones destacadas:\n\n• Casa Rosa · Tacos · Destacado\n• Napoli · Pizza · Destacado",
    );
  });

  it("is idempotent", () => {
    const once = formatSupportReply("**Opciones:**\n- Uno\n- Dos\n\n\n1) A\n2) B");

    expect(formatSupportReply(once)).toBe(once);
  });
});
