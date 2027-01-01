import {
  BUSINESS_MEDIA_MAX_BYTES,
  BUSINESS_MEDIA_MAX_EDGE,
} from "@aqui-suena/ui/business-registration/media-constraints";
import { describe, expect, it } from "vitest";

describe("business media constraints", () => {
  it("caps the processed image at 1920 pixels per edge", () => {
    expect(BUSINESS_MEDIA_MAX_EDGE).toBe(1920);
  });

  it("caps the processed image at two megabytes", () => {
    expect(BUSINESS_MEDIA_MAX_BYTES).toBe(2 * 1024 * 1024);
  });
});
