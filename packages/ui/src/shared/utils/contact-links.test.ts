import { callUrl, mapsUrl, whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
import { describe, expect, it } from "vitest";

describe("contact links", () => {
  it("builds a WhatsApp link, prefixing ten-digit local numbers with 52", () => {
    expect(whatsappUrl("55 1234 5678")).toBe("https://wa.me/525512345678");
    expect(whatsappUrl("+1 (415) 555-0100")).toBe("https://wa.me/14155550100");
  });

  it("returns null for missing or digitless phones", () => {
    expect(whatsappUrl(null)).toBeNull();
    expect(whatsappUrl("sin número")).toBeNull();
  });

  it("builds a tel link without whitespace", () => {
    expect(callUrl("55 1234 5678")).toBe("tel:5512345678");
    expect(callUrl("   ")).toBeNull();
    expect(callUrl(null)).toBeNull();
  });

  it("builds an encoded maps search link", () => {
    expect(mapsUrl("Av. Reforma 10, CDMX")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Av.%20Reforma%2010%2C%20CDMX",
    );
    expect(mapsUrl("  ")).toBeNull();
    expect(mapsUrl(null)).toBeNull();
  });
});
