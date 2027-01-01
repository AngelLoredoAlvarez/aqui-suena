import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/workers-ai/ai-gateway-options";
import { describe, expect, it } from "vitest";

describe("aiGatewayOptions", () => {
  it("returns undefined when no gateway id is configured", () => {
    expect(aiGatewayOptions(undefined)).toBeUndefined();
  });

  it("wraps a configured gateway id", () => {
    expect(aiGatewayOptions("gw-staging")).toEqual({ gateway: { id: "gw-staging" } });
  });

  it("keeps an explicitly empty gateway id", () => {
    expect(aiGatewayOptions("")).toEqual({ gateway: { id: "" } });
  });
});
