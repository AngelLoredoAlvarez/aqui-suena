import { parseSupportMessageBlocks } from "@aqui-suena/ui/support-chat/components/support-message-blocks";
import { describe, expect, it } from "vitest";

describe("parseSupportMessageBlocks", () => {
  it("returns an empty list for empty text", () => {
    expect(parseSupportMessageBlocks("")).toEqual([]);
    expect(parseSupportMessageBlocks("   \n\n ")).toEqual([]);
  });

  it("parses a paragraph and joins wrapped lines", () => {
    expect(parseSupportMessageBlocks("Hola,\nesto es una respuesta.")).toEqual([
      { kind: "paragraph", text: "Hola, esto es una respuesta." },
    ]);
  });

  it("separates paragraphs with blank lines", () => {
    expect(parseSupportMessageBlocks("Uno.\n\nDos.")).toEqual([
      { kind: "paragraph", text: "Uno." },
      { kind: "paragraph", text: "Dos." },
    ]);
  });

  it("parses an unordered list", () => {
    expect(parseSupportMessageBlocks("Opciones:\n\n• Uno\n• Dos")).toEqual([
      { kind: "paragraph", text: "Opciones:" },
      { kind: "unordered-list", items: ["Uno", "Dos"] },
    ]);
  });

  it("parses a business list", () => {
    expect(
      parseSupportMessageBlocks(
        "Negocios:\n\n‣ Uno | Dirección: Calle 1 | Horarios: 9:00 AM–5:00 PM\n‣ Dos",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Negocios:" },
      {
        kind: "business-list",
        items: [
          { name: "Uno", details: ["Dirección: Calle 1", "Horarios: 9:00 AM–5:00 PM"] },
          { name: "Dos", details: [] },
        ],
      },
    ]);
  });

  it("parses a featured business list", () => {
    expect(
      parseSupportMessageBlocks(
        "Otras opciones destacadas:\n★ Napoli | Pizza | Dirección: Calle 1 | Destacado\n★ Tacos | Destacado",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Otras opciones destacadas:" },
      {
        kind: "business-list",
        items: [
          {
            name: "Napoli",
            summary: "Pizza",
            details: ["Dirección: Calle 1"],
            badge: "Destacado",
            featured: true,
          },
          { name: "Tacos", details: [], badge: "Destacado", featured: true },
        ],
      },
    ]);
  });

  it("keeps featured and regular business items in one list order", () => {
    expect(
      parseSupportMessageBlocks(
        "Estos negocios venden hamburguesas:\n★ Uno | Hamburguesas | Destacado\n‣ Dos | Dirección: Calle 1",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Estos negocios venden hamburguesas:" },
      {
        kind: "business-list",
        items: [
          {
            name: "Uno",
            summary: "Hamburguesas",
            details: [],
            badge: "Destacado",
            featured: true,
          },
          { name: "Dos", details: ["Dirección: Calle 1"] },
        ],
      },
    ]);
  });

  it("does not treat a detail field as the featured badge", () => {
    expect(
      parseSupportMessageBlocks(
        "Opciones:\n★ Tacos | Hamburguesas | Horarios: lun 9:00 AM–3:00 PM",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Opciones:" },
      {
        kind: "business-list",
        items: [
          {
            name: "Tacos",
            summary: "Hamburguesas",
            details: ["Horarios: lun 9:00 AM–3:00 PM"],
            featured: true,
          },
        ],
      },
    ]);
  });

  it("parses an ordered list", () => {
    expect(parseSupportMessageBlocks("1. Uno\n2. Dos")).toEqual([
      {
        kind: "ordered-list",
        items: [
          { marker: "1.", text: "Uno" },
          { marker: "2.", text: "Dos" },
        ],
      },
    ]);
  });

  it("splits a list that follows a paragraph without a blank line", () => {
    expect(parseSupportMessageBlocks("Opciones:\n• Uno\n• Dos")).toEqual([
      { kind: "paragraph", text: "Opciones:" },
      { kind: "unordered-list", items: ["Uno", "Dos"] },
    ]);
  });

  it("handles CRLF input and keeps block order", () => {
    expect(parseSupportMessageBlocks("Hola.\r\n\r\n• Uno\r\n\r\n1. Dos")).toEqual([
      { kind: "paragraph", text: "Hola." },
      { kind: "unordered-list", items: ["Uno"] },
      {
        kind: "ordered-list",
        items: [{ marker: "1.", text: "Dos" }],
      },
    ]);
  });
});
