import {
  type SupportCatalogBusinessInput,
  supportCatalogEntryContentHash,
  supportCatalogEntryDocuments,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { describe, expect, it } from "vitest";

const business: SupportCatalogBusinessInput = {
  id: "biz-tacos",
  name: "Taquería Casa Rosa",
  category: "food",
  subcategory: "restaurant",
  categoryOther: null,
  subcategoryOther: null,
  products: [
    {
      id: "prod-taco",
      name: "Taco de pastor",
      description: "Con piña y cilantro",
    },
  ],
  services: [
    {
      id: "svc-evento",
      name: "Taquiza para eventos",
      description: "Incluye guisados y bebidas",
    },
  ],
};

describe("support catalog documents", () => {
  it("builds one business document and one document per product", () => {
    const documents = supportCatalogEntryDocuments(business);

    expect(documents.map((entry) => [entry.kind, entry.targetId])).toEqual([
      ["business", "biz-tacos"],
      ["product", "prod-taco"],
    ]);

    const businessEntry = documents[0];

    expect(businessEntry?.businessId).toBe("biz-tacos");
    expect(businessEntry?.title).toBe("Taquería Casa Rosa");
    expect(businessEntry?.document).toContain("business: Taquería Casa Rosa");
    expect(businessEntry?.document).toContain("category: food / restaurant");
    expect(businessEntry?.document).toContain("service: Taquiza para eventos");
    expect(businessEntry?.document).toContain("description: Incluye guisados y bebidas");

    const productEntry = documents[1];

    expect(productEntry?.businessId).toBe("biz-tacos");
    expect(productEntry?.title).toBe("Taco de pastor");
    expect(productEntry?.document).toContain("business: Taquería Casa Rosa");
    expect(productEntry?.document).toContain("category: food / restaurant");
    expect(productEntry?.document).toContain("product: Taco de pastor");
    expect(productEntry?.document).toContain("description: Con piña y cilantro");
  });

  it("includes classification alternatives and sorts entries deterministically", () => {
    const documents = supportCatalogEntryDocuments({
      ...business,
      subcategory: null,
      categoryOther: "Comida casera",
      products: [
        { id: "prod-b", name: "Torta", description: null },
        { id: "prod-a", name: "Agua fresca", description: "Del día" },
      ],
      services: [],
    });

    expect(documents.map((entry) => entry.targetId)).toEqual(["biz-tacos", "prod-a", "prod-b"]);
    expect(documents[0]?.document).toContain("category: food / Comida casera");
    expect(documents[0]?.document).not.toContain("service:");
  });

  it("changes the content hash when the document or embedding model changes", async () => {
    const documents = supportCatalogEntryDocuments(business);
    const product = documents[1];

    expect(product).toBeDefined();

    const base = {
      kind: product?.kind ?? "product",
      targetId: product?.targetId ?? "",
      businessId: product?.businessId ?? "",
      document: product?.document ?? "",
      embeddingModel: "@cf/google/embeddinggemma-2",
    };

    const first = await supportCatalogEntryContentHash(base);
    const same = await supportCatalogEntryContentHash({ ...base });

    const changedDocument = await supportCatalogEntryContentHash({
      ...base,
      document: `${base.document}\nprice: 2500`,
    });

    const changedModel = await supportCatalogEntryContentHash({
      ...base,
      embeddingModel: "@cf/other/model",
    });

    expect(first).toBe(same);
    expect(changedDocument).not.toBe(first);
    expect(changedModel).not.toBe(first);
  });
});
