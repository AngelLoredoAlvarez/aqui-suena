import { createApp } from "@aqui-suena/api/server/http/app";
import { describe, expect, it } from "vitest";

describe("POST /webhooks/supabase/send-email", () => {
  it("answers 503 when the hook is not configured", async () => {
    const app = createApp({ allowedOrigins: [], logRequests: false });

    const response = await app.request("https://api.test/webhooks/supabase/send-email", {
      method: "POST",
    });

    expect(response.status).toBe(503);
  });

  it("delegates to the configured handler", async () => {
    const app = createApp({
      allowedOrigins: [],
      logRequests: false,
      supabaseSendEmailHook: async (context) => context.json({}, 200),
    });

    const response = await app.request("https://api.test/webhooks/supabase/send-email", {
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({});
  });
});
