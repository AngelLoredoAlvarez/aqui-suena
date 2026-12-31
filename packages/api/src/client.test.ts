import {
  fetchAdsCarousel,
  fetchSupportStatus,
  recordSupportLinkClick,
  resolveApiBaseUrl,
  setApiAccessToken,
} from "@aqui-suena/api/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The client entry must NEVER pull @trpc/server into its module graph:
// shared UI runs in browsers and React Native, where initTRPC.create()
// throws "non-server environment". If anyone adds a server import to the
// client entry later, this mock makes the suite fail.
vi.mock("@trpc/server", () => {
  throw new Error("@trpc/server must never load in the client entry");
});

const VALID_ITEM = {
  id: "ad-1",
  imageUrl: "https://r2/flyer.png",
  alt: "Flyer de Casa Rosa",
  name: "Casa Rosa",
  category: "Comida",
  delivery: true,
  plan: "commerce",
  isOpen: true,
};

function makeTrpcResponse(data: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => ({ result: { data } }),
  } as unknown as Response;
}

describe("domain client subpaths", () => {
  it("exposes the landing client pieces from narrow entries", async () => {
    const [core, ads, listener, supportStatus] = await Promise.all([
      import("@aqui-suena/api/client/core"),
      import("@aqui-suena/api/client/ads"),
      import("@aqui-suena/api/client/listener"),
      import("@aqui-suena/api/client/support-status"),
    ]);

    expect(typeof core.resolveApiBaseUrl).toBe("function");
    expect(typeof core.setApiAccessToken).toBe("function");
    expect(typeof ads.fetchAdsCarousel).toBe("function");
    expect(typeof ads.parseAdsCarousel).toBe("function");
    expect(typeof listener.getListenerStatus).toBe("function");
    expect(typeof supportStatus.fetchSupportStatus).toBe("function");
  });
});

describe("client entry (non-server safe)", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("loads and fetches status without the server module", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      makeTrpcResponse({
        station: { id: "aqui-suena-pop", name: "Aquí Suena Pop" },
        activeUrl: "http://localhost:3000/test-streams/aqui-suena-pop.m4a",
        listeners: 0,
      }),
    ) as typeof fetch;

    const { getListenerStatus } = await import("@aqui-suena/api/client");
    const status = await getListenerStatus("aqui-suena-pop", "https://api.example.com");

    expect(status.station.id).toBe("aqui-suena-pop");
    expect(status.listeners).toBe(0);
  });

  it("throws on an HTTP error", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse(null, false, 404)) as typeof fetch;

    const { getListenerStatus } = await import("@aqui-suena/api/client");

    await expect(getListenerStatus("aqui-suena-pop", "https://api.example.com")).rejects.toThrow(
      /HTTP 404/,
    );
  });
});

describe("api auth token", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    setApiAccessToken(null);
  });

  it("attaches the bearer token to query requests", async () => {
    setApiAccessToken("token-query");
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ enabled: true })) as typeof fetch;

    await fetchSupportStatus("https://api.example.com");

    expect(globalThis.fetch).toHaveBeenCalledWith("https://api.example.com/trpc/support.status", {
      headers: { authorization: "Bearer token-query" },
    });
  });

  it("attaches the bearer token to mutation requests and keeps content-type", async () => {
    setApiAccessToken("token-mutation");
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ recorded: true })) as typeof fetch;

    await recordSupportLinkClick(
      { businessId: "biz-1", channel: "organic" },
      "https://api.example.com",
    );

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://api.example.com/trpc/support.recordLinkClick",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer token-mutation",
        },
        body: JSON.stringify({ businessId: "biz-1", channel: "organic" }),
      },
    );
  });
});

describe("resolveApiBaseUrl", () => {
  const originalEnv = { ...process.env };
  const names = [
    "NEXT_PUBLIC_API_BASE_URL",
    "NEXT_PUBLIC_API_URL",
    "EXPO_PUBLIC_API_BASE_URL",
    "EXPO_PUBLIC_API_URL",
  ] as const;

  function clearApiEnv() {
    for (const name of names) delete process.env[name];
  }

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("prefers NEXT_PUBLIC_API_BASE_URL", () => {
    clearApiEnv();
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.com";
    process.env.NEXT_PUBLIC_API_URL = "https://legacy.example.com";

    expect(resolveApiBaseUrl()).toBe("https://api.example.com");
  });

  it("falls back to the legacy NEXT_PUBLIC_API_URL", () => {
    clearApiEnv();
    process.env.NEXT_PUBLIC_API_URL = "https://legacy.example.com";

    expect(resolveApiBaseUrl()).toBe("https://legacy.example.com");
  });

  it("falls back to EXPO_PUBLIC_API_BASE_URL for native bundles", () => {
    clearApiEnv();
    process.env.EXPO_PUBLIC_API_BASE_URL = "https://expo.example.com";

    expect(resolveApiBaseUrl()).toBe("https://expo.example.com");
  });

  it("falls back to the legacy EXPO_PUBLIC_API_URL", () => {
    clearApiEnv();
    process.env.EXPO_PUBLIC_API_URL = "https://expo-legacy.example.com";

    expect(resolveApiBaseUrl()).toBe("https://expo-legacy.example.com");
  });

  it("returns empty string when no client base is set", () => {
    clearApiEnv();

    expect(resolveApiBaseUrl()).toBe("");
  });
});

describe("fetchAdsCarousel", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns parsed items on success", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse([VALID_ITEM])) as typeof fetch;

    const result = await fetchAdsCarousel("https://api.example.com");

    expect(result).toEqual([VALID_ITEM]);
    expect(globalThis.fetch).toHaveBeenCalledWith("https://api.example.com/trpc/ads.carousel");
  });

  it("returns an empty array when the endpoint returns []", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse([])) as typeof fetch;

    const result = await fetchAdsCarousel("https://api.example.com");

    expect(result).toEqual([]);
  });

  it("throws on HTTP error", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse(null, false, 500)) as typeof fetch;

    await expect(fetchAdsCarousel("https://api.example.com")).rejects.toThrow(/HTTP 500/);
  });

  it("throws on invalid schema", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse([{ id: "x" }])) as typeof fetch;

    await expect(fetchAdsCarousel("https://api.example.com")).rejects.toThrow();
  });

  it("throws on network error", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("network down")) as typeof fetch;

    await expect(fetchAdsCarousel("https://api.example.com")).rejects.toThrow("network down");
  });
});

describe("fetchBusinessSearch", () => {
  const originalFetch = globalThis.fetch;

  const VALID_SEARCH_ITEM = {
    id: "casa",
    name: "Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    delivery: true,
    plan: "commerce",
    isOpen: true,
    phone: null,
    address: null,
    logoUrl: null,
    match: "name",
    product: null,
  };

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("parses the items and sends the validated query", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse([VALID_SEARCH_ITEM])) as typeof fetch;

    const { fetchBusinessSearch } = await import("@aqui-suena/api/client");
    const result = await fetchBusinessSearch({ q: "casa" }, "https://api.example.com");

    expect(result).toEqual([VALID_SEARCH_ITEM]);

    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
    const parsed = new URL(String(url));

    expect(parsed.pathname).toBe("/trpc/search.businesses");
    expect(JSON.parse(parsed.searchParams.get("input") ?? "{}")).toMatchObject({
      q: "casa",
      openNow: false,
      delivery: false,
      limit: 20,
    });
  });

  it("sends a category-only query and defaults the term", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse([VALID_SEARCH_ITEM])) as typeof fetch;

    const { fetchBusinessSearch } = await import("@aqui-suena/api/client");

    await fetchBusinessSearch({ category: "food" }, "https://api.example.com");

    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];

    const parsed = new URL(String(url));

    expect(JSON.parse(parsed.searchParams.get("input") ?? "{}")).toMatchObject({
      q: "",
      category: "food",
      openNow: false,
      delivery: false,
      limit: 20,
    });
  });

  it("throws on HTTP error", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse(null, false, 500)) as typeof fetch;

    const { fetchBusinessSearch } = await import("@aqui-suena/api/client");

    await expect(fetchBusinessSearch({ q: "casa" }, "https://api.example.com")).rejects.toThrow(
      /HTTP 500/,
    );
  });

  it("throws on an invalid response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse([{ id: "x" }])) as typeof fetch;

    const { fetchBusinessSearch } = await import("@aqui-suena/api/client");

    await expect(fetchBusinessSearch({ q: "casa" }, "https://api.example.com")).rejects.toThrow();
  });
});

describe("fetchMyBusinesses", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("requests the session-scoped business list and returns the items", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      makeTrpcResponse({
        items: [{ id: "biz-1", name: "Casa Rosa", category: "food", extra: "ignored" }],
        limit: 50,
        offset: 0,
        nextOffset: null,
      }),
    ) as typeof fetch;

    const { fetchMyBusinesses } = await import("@aqui-suena/api/client/owner");
    const result = await fetchMyBusinesses("https://api.example.com");

    expect(result).toEqual([{ id: "biz-1", name: "Casa Rosa", category: "food" }]);

    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
    const parsed = new URL(String(url));

    expect(parsed.pathname).toBe("/trpc/businesses.listMine");
    expect(JSON.parse(parsed.searchParams.get("input") ?? "{}")).toMatchObject({
      limit: 50,
      offset: 0,
    });
  });

  it("throws on an invalid response", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ items: [{ id: 1 }] })) as typeof fetch;

    const { fetchMyBusinesses } = await import("@aqui-suena/api/client/owner");

    await expect(fetchMyBusinesses("https://api.example.com")).rejects.toThrow();
  });
});

describe("business draft client", () => {
  const originalFetch = globalThis.fetch;

  const DRAFT = {
    classification: {
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    },
    details: {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [{ day: 1, open: "08:00", close: "14:00" }],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      ownsMedia: true,
      offersEmergency24h: true,
      offers24hService: false,
    },
    plan: {
      planId: "trades" as const,
      billingPeriod: "monthly" as const,
    },
    flyer: {
      ownsMedia: true,
    },
    catalog: {
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    },
    updatedAt: "2026-12-29T12:00:00.000Z",
  };

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns null when the account has no draft", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse(null)) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    expect(await fetchBusinessDraft("https://api.example.com")).toBeNull();
  });

  it("fetches and validates the session draft", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse(DRAFT)) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    expect(await fetchBusinessDraft("https://api.example.com")).toEqual(DRAFT);

    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
    const parsed = new URL(String(url));

    expect(parsed.pathname).toBe("/trpc/businessDrafts.get");
  });

  it("saves the draft through a mutation", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(makeTrpcResponse(DRAFT)) as typeof fetch;

    const { saveBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    const saved = await saveBusinessDraft(
      {
        classification: DRAFT.classification as never,
        details: DRAFT.details,
        plan: DRAFT.plan,
        flyer: DRAFT.flyer,
        catalog: DRAFT.catalog,
      },
      "https://api.example.com",
    );

    expect(saved).toEqual(DRAFT);

    const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
    const parsed = new URL(String(url));

    expect(parsed.pathname).toBe("/trpc/businessDrafts.save");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      classification: DRAFT.classification,
      details: DRAFT.details,
      plan: DRAFT.plan,
      flyer: DRAFT.flyer,
      catalog: DRAFT.catalog,
    });
  });

  it("rejects a draft with an invalid catalog section", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        makeTrpcResponse({ ...DRAFT, catalog: { products: "invalid" } }),
      ) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    await expect(fetchBusinessDraft("https://api.example.com")).rejects.toThrow();
  });

  it("rejects a draft with an invalid flyer section", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        makeTrpcResponse({ ...DRAFT, flyer: { ownsMedia: "yes" } }),
      ) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    await expect(fetchBusinessDraft("https://api.example.com")).rejects.toThrow();
  });

  it("rejects a draft with an invalid plan selection", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        makeTrpcResponse({ ...DRAFT, plan: { planId: "enterprise", billingPeriod: "annual" } }),
      ) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    await expect(fetchBusinessDraft("https://api.example.com")).rejects.toThrow();
  });

  it("rejects an invalid draft response", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ classification: {} })) as typeof fetch;

    const { fetchBusinessDraft } = await import("@aqui-suena/api/client/business-draft");

    await expect(fetchBusinessDraft("https://api.example.com")).rejects.toThrow();
  });
});

describe("fetchSupportStatus", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns the parsed status on success", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ enabled: false })) as typeof fetch;

    const result = await fetchSupportStatus("https://api.example.com");

    expect(result).toEqual({ enabled: false });
    expect(globalThis.fetch).toHaveBeenCalledWith("https://api.example.com/trpc/support.status");
  });

  it("throws on HTTP errors", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse(null, false, 503)) as typeof fetch;

    await expect(fetchSupportStatus("https://api.example.com")).rejects.toThrow("HTTP 503");
  });

  it("rejects a malformed status payload", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ enabled: "yes" })) as typeof fetch;

    await expect(fetchSupportStatus("https://api.example.com")).rejects.toThrow();
  });
});

const BUSINESS = {
  id: "biz-1",
  name: "Desayunos Casa Rosa",
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  phone: "4871078749",
  address: "Calle Hidalgo 214",
  delivery: true,
  isOpen: true,
};

const HOURS = [{ id: "h1", businessId: "biz-1", day: 1, openMinute: 480, closeMinute: 840 }];

const PRODUCT = {
  id: "prod-1",
  businessId: "biz-1",
  name: "Hot cakes",
  description: "Miel maple",
  price: 3000,
};

const PHOTO = {
  id: "photo-1",
  businessId: "biz-1",
  kind: "product",
  workEntryId: null,
  productId: "prod-1",
  url: "https://img.example.com/photo.png",
};

const WORK_ENTRY = {
  id: "work-1",
  businessId: "biz-1",
  title: "Reparación de fugas",
  description: "Detección y reparación",
};

const WORK_PHOTO = {
  id: "photo-work-1",
  businessId: "biz-1",
  kind: "work",
  workEntryId: "work-1",
  productId: null,
  url: "https://img.example.com/work.png",
};

const SERVICE = {
  id: "svc-1",
  businessId: "biz-1",
  name: "Reparación de fugas",
  description: "Detección y reparación",
  basePrice: 40000,
};

function page(items: unknown[]) {
  return { items, limit: 20, offset: 0, nextOffset: null };
}

function mockByPath(routes: Record<string, unknown>) {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const data = routes[url.pathname];

    if (data === undefined) {
      return makeTrpcResponse(null, false, 404);
    }

    return makeTrpcResponse(data);
  }) as typeof fetch;
}

describe("fetchBusinessDetail", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("loads the business, hours, products, services, photos and work entries", async () => {
    mockByPath({
      "/trpc/businesses.getById": BUSINESS,
      "/trpc/hours.listByBusiness": HOURS,
      "/trpc/products.listByBusiness": page([PRODUCT]),
      "/trpc/services.listByBusiness": page([SERVICE]),
      "/trpc/photos.listByBusiness": page([PHOTO]),
      "/trpc/workEntries.listByBusiness": page([WORK_ENTRY]),
    });

    const { fetchBusinessDetail } = await import("@aqui-suena/api/client");
    const result = await fetchBusinessDetail("biz-1", "https://api.example.com");

    expect(result.business.name).toBe("Desayunos Casa Rosa");
    expect(result.business.delivery).toBe(true);
    expect(result.business.isOpen).toBe(true);
    expect(result.hours).toEqual(HOURS);
    expect(result.products.items).toEqual([PRODUCT]);
    expect(result.services.items).toEqual([SERVICE]);
    expect(result.photos.items[0]?.url).toBe("https://img.example.com/photo.png");
    expect(result.workEntries.items).toEqual([WORK_ENTRY]);
  });

  it("rejects a malformed business payload", async () => {
    mockByPath({
      "/trpc/businesses.getById": { id: "biz-1" },
      "/trpc/hours.listByBusiness": [],
      "/trpc/products.listByBusiness": page([]),
      "/trpc/services.listByBusiness": page([]),
      "/trpc/photos.listByBusiness": page([]),
      "/trpc/workEntries.listByBusiness": page([]),
    });

    const { fetchBusinessDetail } = await import("@aqui-suena/api/client");

    await expect(fetchBusinessDetail("biz-1", "https://api.example.com")).rejects.toThrow();
  });
});

describe("fetchProductDetail", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("loads the product, its business and the business photos", async () => {
    mockByPath({
      "/trpc/products.getById": PRODUCT,
      "/trpc/businesses.getById": BUSINESS,
      "/trpc/photos.listByBusiness": page([PHOTO]),
    });

    const { fetchProductDetail } = await import("@aqui-suena/api/client");
    const result = await fetchProductDetail("prod-1", "https://api.example.com");

    expect(result.product.id).toBe("prod-1");
    expect(result.business.id).toBe("biz-1");
    expect(result.photos).toEqual([PHOTO]);
  });
});

describe("fetchServiceDetail", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("loads the service, its business, photos and work entries", async () => {
    mockByPath({
      "/trpc/services.getById": SERVICE,
      "/trpc/businesses.getById": BUSINESS,
      "/trpc/photos.listByBusiness": page([WORK_PHOTO]),
      "/trpc/workEntries.listByBusiness": page([WORK_ENTRY]),
    });

    const { fetchServiceDetail } = await import("@aqui-suena/api/client");
    const result = await fetchServiceDetail("svc-1", "https://api.example.com");

    expect(result.service.id).toBe("svc-1");
    expect(result.service.basePrice).toBe(40000);
    expect(result.business.id).toBe("biz-1");
    expect(result.photos).toEqual([WORK_PHOTO]);
    expect(result.workEntries).toEqual([WORK_ENTRY]);
  });
});

describe("sendSupportChat", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("posts the message and parses the links", async () => {
    const response = {
      reply: "Encuentra el negocio en la app.",
      fallback: false,
      links: [
        {
          kind: "business",
          businessId: "biz-1",
          mediaId: "med-1",
          label: "Casa Rosa",
          channel: "organic",
        },
      ],
    };

    mockByPath({ "/trpc/support.chat": response });

    const { sendSupportChat } = await import("@aqui-suena/api/client");
    const result = await sendSupportChat(
      { message: "¿qué ferreterías abren?", locale: "es" },
      "https://api.example.com",
    );

    expect(result).toEqual(response);

    const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];

    expect(new URL(String(url)).pathname).toBe("/trpc/support.chat");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      message: "¿qué ferreterías abren?",
      locale: "es",
    });
  });

  it("keeps the tRPC error message so callers can distinguish failures", async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 429,
      json: async () => ({
        error: { json: { message: "Conversation message limit reached" } },
      }),
    })) as unknown as typeof fetch;

    const { sendSupportChat } = await import("@aqui-suena/api/client");

    await expect(
      sendSupportChat({ message: "hola", locale: "es" }, "https://api.example.com"),
    ).rejects.toThrow("HTTP 429: Conversation message limit reached");
  });

  it("parses low-confidence suggestions", async () => {
    const response = {
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions: [
        { kind: "corrected_query", label: 'Did you mean "hotcakes"?', query: "hotcakes" },
      ],
    };

    mockByPath({ "/trpc/support.chat": response });

    const { sendSupportChat } = await import("@aqui-suena/api/client");

    const result = await sendSupportChat(
      { message: "hotkeks", locale: "en" },
      "https://api.example.com",
    );

    expect(result).toEqual(response);
  });
});

describe("fetchSupportHistory", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("posts the conversation history with the credential in the body", async () => {
    mockByPath({
      "/trpc/support.history": {
        messages: [
          {
            id: "m1",
            role: "assistant",
            content: "Encontré Taquería Casa Rosa.",
            links: [],
            createdAt: "2026-12-06T12:00:00.000Z",
          },
        ],
      },
    });

    const { fetchSupportHistory } = await import("@aqui-suena/api/client");

    const result = await fetchSupportHistory(
      { conversationId: "conv-1", conversationToken: "t".repeat(32), limit: 10 },
      "https://api.example.com",
    );

    expect(result.messages).toHaveLength(1);

    const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
    const request = new URL(String(url));

    expect(request.pathname).toBe("/trpc/support.history");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      conversationId: "conv-1",
      conversationToken: "t".repeat(32),
      limit: 10,
    });
    expect(request.search).toBe("");
  });
});

describe("recordSupportLinkClick", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("posts the click input", async () => {
    mockByPath({ "/trpc/support.recordLinkClick": { recorded: true } });

    const { recordSupportLinkClick } = await import("@aqui-suena/api/client");
    const result = await recordSupportLinkClick(
      { businessId: "biz-1", channel: "highlighted", mediaId: "med-1" },
      "https://api.example.com",
    );

    expect(result).toEqual({ recorded: true });

    const [, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];

    expect(JSON.parse(String(init?.body))).toEqual({
      businessId: "biz-1",
      channel: "highlighted",
      mediaId: "med-1",
    });
  });
});

describe("submitContentReport", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("posts the report input", async () => {
    mockByPath({ "/trpc/support.reportContent": { recorded: true, id: "report-1" } });

    const { submitContentReport } = await import("@aqui-suena/api/client");
    const result = await submitContentReport(
      {
        targetType: "business",
        targetId: "biz-1",
        reason: "illegal",
        details: "Cobra sin dar servicio",
      },
      "https://api.example.com",
    );

    expect(result).toEqual({ recorded: true, id: "report-1" });

    const [, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];

    expect(JSON.parse(String(init?.body))).toEqual({
      targetType: "business",
      targetId: "biz-1",
      reason: "illegal",
      details: "Cobra sin dar servicio",
    });
  });
});
